import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { GANTT_CATALOG } from '../../apps/gantt/catalog.js';
import { registerGanttReadTools } from '../../apps/gantt/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
  body?: Record<string, unknown>;
}

interface Spec {
  id: string;
  format: string;
  params?: { baselineRef?: { id: number } };
}

const GANTT = '/structure-gantt/public/1.0';
const FOREST = 'GET /structure/2.0/forest/latest';
const VALUE = 'POST /structure/2.0/value';
const DAY = 86_400_000;
const T0 = Date.UTC(2026, 11, 1, 9);

const apiError = (status: number) => Object.assign(new Error(`HTTP ${status}`), { status });

/** Answers `METHOD url` routes; a function route is called with the request options. */
function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

/** Structure's value answer for the rows and attributes asked, from values keyed `id` or `id@baseline`. */
const valueAnswer = (values: Record<number, Record<string, unknown>>, inaccessible: number[] = [], echoParams = true) => (options: RequestOptions) => {
  const [asked] = (options.body as { requests: { rows: number[]; attributes: Spec[] }[] }).requests;
  const rows = asked.rows.filter((rowId) => !inaccessible.includes(rowId));
  const data = asked.attributes.map((attribute) => ({
    attribute: echoParams ? attribute : { id: attribute.id, format: attribute.format },
    values: rows.map((rowId) => values[rowId]?.[`${attribute.id}${attribute.params?.baselineRef ? '@baseline' : ''}`]),
  }));
  return { responses: [{ rows, data, inaccessibleRows: asked.rows.filter((rowId) => inaccessible.includes(rowId)) }] };
};

const sent = (method: string, url: string) =>
  mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.method === method && options.url === url);

function setup() {
  const recorder = createRecordingRegistrar();
  registerGanttReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const CHART = { id: 7, structureId: 42, name: 'Q1 rollout', startDate: '2026-12-01', configId: 3, configName: 'Default', createdAt: '2026-11-01T10:00:00Z', creator: 'anna' };
const FORMULA = '101:0:10001,102:1:10002,103:1:10003';
const SCHEDULE = {
  101: { key: 'ROLL-1', summary: 'Rollout', 'gantt.type': 'Group', 'gantt.start': T0, 'gantt.finish': T0 + 10 * DAY, 'gantt.duration': 80 * 3_600_000, 'gantt.criticalPath': true },
  102: {
    key: 'ROLL-2', summary: 'Migrate data', 'gantt.type': 'Task', 'gantt.start': T0, 'gantt.finish': T0 + 4 * DAY, 'gantt.duration': 32 * 3_600_000,
    'gantt.progress': 0.5, 'gantt.criticalPath': true, 'gantt.totalSlack': 0, 'gantt.schedulingMode': 'Auto', 'gantt.resource': 'Anna Berg',
  },
  103: {
    key: 'ROLL-3', summary: 'Go live', 'gantt.type': 'Milestone', 'gantt.milestoneDate': T0 + 10 * DAY, 'gantt.criticalPath': false,
    'gantt.totalSlack': 16 * 3_600_000, 'gantt.schedulingError': 'Dependency loop with ROLL-1',
  },
};

describe('Gantt Charts for Structure tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(GANTT_CATALOG.tools).sort());
    expect(Object.values(GANTT_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(GANTT_CATALOG.toolsets.gantt_schedules.default).toBe(false);
  });

  describe('gantt_getCharts', () => {
    it('lists the chart of a structure, named plainly', async () => {
      routeRequests({ [`GET ${GANTT}/gantt/`]: [CHART] });

      const { data } = await setup().callJson('gantt_getCharts', { structureId: 42 });

      expect(sent('GET', `${GANTT}/gantt/`)[0].query).toEqual({ structureId: 42 });
      expect(data.charts).toEqual([{
        ganttId: 7, structureId: 42, name: 'Q1 rollout', startDate: '2026-12-01', configName: 'Default', configId: 3, created: '2026-11-01T10:00:00Z', creator: 'anna',
      }]);
    });

    it('gets one chart by id, and every chart when nothing is named', async () => {
      routeRequests({ [`GET ${GANTT}/gantt/{ganttId}`]: CHART, [`GET ${GANTT}/gantt/`]: [CHART, { ...CHART, id: 8, structureId: 43 }] });

      expect((await setup().callJson('gantt_getCharts', { ganttId: 7 })).data.charts).toHaveLength(1);
      expect(sent('GET', `${GANTT}/gantt/{ganttId}`)[0].path).toEqual({ ganttId: 7 });
      expect((await setup().callJson('gantt_getCharts', {})).data.charts.map((chart: { ganttId: number }) => chart.ganttId)).toEqual([7, 8]);
      expect(sent('GET', `${GANTT}/gantt/`)[0].query).toEqual({});
    });

    it('explains Gantt\'s 403 for an invalid license', async () => {
      routeRequests({ [`GET ${GANTT}/gantt/`]: apiError(403) });

      const result = await setup().callJson('gantt_getCharts', {});

      expect(result.success).toBe(false);
      expect(JSON.stringify(result)).toContain('when its license isn\'t valid');
    });
  });

  describe('gantt_getSchedule', () => {
    const routes = (extra: Record<string, unknown> = {}) => ({
      [`GET ${GANTT}/gantt/`]: [CHART],
      [FOREST]: { formula: FORMULA, version: { signature: 1, version: 9 } },
      [VALUE]: valueAnswer(SCHEDULE),
      ...extra,
    });

    it('reads each row\'s schedule from Gantt\'s attributes through Structure, dates as ISO and durations in hours', async () => {
      routeRequests(routes());

      const { data } = await setup().callJson('gantt_getSchedule', { structureId: 42 });

      const [asked] = sent('POST', '/structure/2.0/value')[0].body?.requests as { forestSpec: unknown; rows: number[]; attributes: Spec[] }[];
      expect(asked.forestSpec).toEqual({ structureId: 42 });
      expect(asked.rows).toEqual([101, 102, 103]);
      expect(asked.attributes).toEqual(expect.arrayContaining([{ id: 'gantt.start', format: 'time' }, { id: 'gantt.criticalPath', format: 'boolean' }]));
      expect(data).toMatchObject({ ganttId: 7, structureId: 42, chart: 'Q1 rollout', totalRows: 3, offset: 0 });
      expect(data.rows[1]).toEqual({
        rowId: 102, depth: 1, key: 'ROLL-2', summary: 'Migrate data', barType: 'Task',
        start: new Date(T0).toISOString(), finish: new Date(T0 + 4 * DAY).toISOString(), durationHours: 32, progress: 0.5,
        critical: true, totalSlackHours: 0, schedulingMode: 'Auto', resource: 'Anna Berg',
      });
      expect(data.rows[2]).toMatchObject({ milestoneDate: new Date(T0 + 10 * DAY).toISOString(), totalSlackHours: 16, schedulingError: 'Dependency loop with ROLL-1' });
      expect(data.rows[2]).not.toHaveProperty('critical');
    });

    it('finds the structure from a chart id and pages, asking only for the page\'s rows', async () => {
      routeRequests(routes({ [`GET ${GANTT}/gantt/{ganttId}`]: CHART }));

      const { data } = await setup().callJson('gantt_getSchedule', { ganttId: 7, offset: 1, limit: 1 });

      expect(sent('GET', `${GANTT}/gantt/{ganttId}`)[0].path).toEqual({ ganttId: 7 });
      expect(sent('GET', '/structure/2.0/forest/latest')[0].query).toEqual({ s: JSON.stringify({ structureId: 42 }) });
      expect((sent('POST', '/structure/2.0/value')[0].body?.requests as { rows: number[] }[])[0].rows).toEqual([102]);
      expect(data).toMatchObject({ totalRows: 3, offset: 1, nextOffset: 2 });
      expect(data.rows.map((row: { rowId: number }) => row.rowId)).toEqual([102]);
    });

    it.each([
      ['critical', [101, 102]],
      ['errors', [103]],
      ['milestones', [103]],
    ])('keeps only %s rows', async (only, rowIds) => {
      routeRequests(routes());

      const { data } = await setup().callJson('gantt_getSchedule', { structureId: 42, only });

      expect(data.rows.map((row: { rowId: number }) => row.rowId)).toEqual(rowIds);
      expect(data).toMatchObject({ only, totalRows: rowIds.length });
    });

    it('marks rows you may not read', async () => {
      routeRequests(routes({ [VALUE]: valueAnswer(SCHEDULE, [103]) }));

      const { data } = await setup().callJson('gantt_getSchedule', { structureId: 42 });

      expect(data.rows[2]).toEqual({ rowId: 103, depth: 1, inaccessible: true });
    });

    it('says when a structure has no chart', async () => {
      routeRequests({ [`GET ${GANTT}/gantt/`]: [] });

      const result = await setup().callJson('gantt_getSchedule', { structureId: 42 });

      expect(result.error).toContain('Structure 42 has no Gantt chart');
    });

    it.each([[{}], [{ structureId: 42, ganttId: 7 }]])('needs exactly one of structureId and ganttId: %j', async (args) => {
      expect(await setup().callJson('gantt_getSchedule', args)).toEqual({ success: false, error: 'Give structureId or ganttId, not both.' });
      expect(mockedRequest).not.toHaveBeenCalled();
    });
  });

  it('lists a chart\'s baselines', async () => {
    routeRequests({
      [`GET ${GANTT}/gantt/`]: [CHART],
      [`GET ${GANTT}/gantt/{ganttId}/baseline`]: [{ id: 5, ganttId: 7, name: 'Plan of record', createdAt: '2026-11-10T08:00:00Z', creator: 'anna', type: 'SNAPSHOT', params: {} }],
    });

    const { data } = await setup().callJson('gantt_getBaselines', { structureId: 42 });

    expect(sent('GET', `${GANTT}/gantt/{ganttId}/baseline`)[0].path).toEqual({ ganttId: 7 });
    expect(data).toEqual({
      ganttId: 7, structureId: 42,
      baselines: [{ baselineId: 5, ganttId: 7, name: 'Plan of record', type: 'SNAPSHOT', created: '2026-11-10T08:00:00Z', creator: 'anna' }],
    });
  });

  describe('gantt_compareToBaseline', () => {
    const values = {
      101: { key: 'ROLL-1', 'gantt.start': T0, 'gantt.finish': T0 + 10 * DAY, 'gantt.start@baseline': T0, 'gantt.finish@baseline': T0 + 8 * DAY },
      102: { key: 'ROLL-2', 'gantt.start': T0 + DAY, 'gantt.finish': T0 + 4 * DAY, 'gantt.start@baseline': T0 + 1.5 * DAY, 'gantt.finish@baseline': T0 + 4 * DAY },
      103: { key: 'ROLL-3', 'gantt.start': T0 + 9 * DAY, 'gantt.finish': T0 + 10 * DAY },
    };
    const routes = {
      [`GET ${GANTT}/baseline/{baselineId}`]: { id: 5, ganttId: 7, name: 'Plan of record', createdAt: '2026-11-10T08:00:00Z' },
      [`GET ${GANTT}/gantt/{ganttId}`]: CHART,
      [FOREST]: { formula: FORMULA },
      [VALUE]: valueAnswer(values),
    };

    it('reads the baseline\'s dates with baselineRef and says how many days each row moved', async () => {
      routeRequests(routes);

      const { data } = await setup().callJson('gantt_compareToBaseline', { baselineId: 5 });

      const [asked] = sent('POST', '/structure/2.0/value')[0].body?.requests as { attributes: Spec[] }[];
      expect(asked.attributes).toEqual(expect.arrayContaining([{ id: 'gantt.finish', format: 'time', params: { baselineRef: { id: 5 } } }]));
      expect(data.baseline).toEqual({ baselineId: 5, name: 'Plan of record', created: '2026-11-10T08:00:00Z' });
      expect(data.rows[0]).toMatchObject({ key: 'ROLL-1', startMovedDays: 0, finishMovedDays: 2 });
      expect(data.rows[1]).toMatchObject({ startMovedDays: -0.5, finishMovedDays: 0 });
      expect(data.rows[2]).toMatchObject({ key: 'ROLL-3', notInBaseline: true });
    });

    it('tells the baseline columns from the current ones by their order when Structure leaves the params out', async () => {
      routeRequests({ ...routes, [VALUE]: valueAnswer(values, [], false) });

      const { data } = await setup().callJson('gantt_compareToBaseline', { baselineId: 5 });

      expect(data.rows[0]).toMatchObject({
        start: new Date(T0).toISOString(), finish: new Date(T0 + 10 * DAY).toISOString(), baselineFinish: new Date(T0 + 8 * DAY).toISOString(), finishMovedDays: 2,
      });
    });

    it('keeps only the rows that moved', async () => {
      routeRequests(routes);

      const { data } = await setup().callJson('gantt_compareToBaseline', { baselineId: 5, onlyMoved: true });

      expect(data.rows.map((row: { key: string }) => row.key)).toEqual(['ROLL-1', 'ROLL-2']);
      expect(data.totalRows).toBe(2);
    });
  });

  describe('gantt_getLevelingStatus', () => {
    it('gives the latest leveling run', async () => {
      routeRequests({
        [`GET ${GANTT}/gantt/{ganttId}`]: CHART,
        [`GET ${GANTT}/gantt/{ganttId}/leveling/`]: {
          ganttId: 7, nodeId: 'node-1', version: 4, user: 'anna', progress: 100, startDay: '2026-12-01',
          resources: [{ key: 'anna', type: 'USER' }], options: {},
        },
      });

      const { data } = await setup().callJson('gantt_getLevelingStatus', { ganttId: 7 });

      expect(data).toEqual({ ganttId: 7, startedBy: 'anna', progress: 100, startDay: '2026-12-01', resources: [{ key: 'anna', type: 'USER' }] });
    });

    it('reads Gantt\'s 404 as no leveling run', async () => {
      routeRequests({ [`GET ${GANTT}/gantt/{ganttId}`]: CHART, [`GET ${GANTT}/gantt/{ganttId}/leveling/`]: apiError(404) });

      const { data } = await setup().callJson('gantt_getLevelingStatus', { ganttId: 7 });

      expect(data).toEqual({ ganttId: 7, leveling: null, note: 'No resource leveling run is recorded for this chart.' });
    });

    it('explains a chart that is not there', async () => {
      routeRequests({ [`GET ${GANTT}/gantt/{ganttId}`]: apiError(404) });

      const result = await setup().callJson('gantt_getLevelingStatus', { ganttId: 99 });

      expect(result.error).toContain('Gantt chart 99 was not found (404)');
    });
  });
});
