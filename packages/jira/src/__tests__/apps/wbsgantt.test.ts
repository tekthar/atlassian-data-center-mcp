import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { WBS_GANTT_CATALOG } from '../../apps/wbsgantt/catalog.js';
import { registerWbsGanttReadTools } from '../../apps/wbsgantt/read-tools.js';
import { MAX_NODE_REQUESTS } from '../../apps/wbsgantt/schedule-tree.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  query?: Record<string, unknown>;
}

const BASE = '/wbsgantt/1.0';
type Route = unknown | ((options: RequestOptions) => unknown);

/** Answers `METHOD url` routes; a function route is called with the request. */
function routeRequests(routes: Record<string, Route>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    const answer = typeof route === 'function' ? route(options) : route;
    if (answer instanceof Error) throw answer;
    return answer;
  });
}

const sent = (url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.url === url);
const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

function setup() {
  const recorder = createRecordingRegistrar();
  registerWbsGanttReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const issue = (id: string, key: string, extra: Record<string, unknown> = {}) => ({
  id, key, name: `${key} work`, type: 30, leaf: true, startDate: '2026-12-01', endDate: '2026-12-05',
  baselineStartDate: '2026-12-01', baselineEndDate: '2026-12-03', percentDone: 40, resolved: false, milestone: false,
  status: { id: '3', name: 'In Progress' }, statusCategoryKey: 'indeterminate', responsible: { id: 'anna', name: 'Anna Berg', avatar: 'x' },
  priority: { id: '3', name: 'Medium' }, schedulingMode: 'Normal', predecessors: [], customFields: { x: 1 }, creatable: true, ...extra,
});

const TREE = {
  tasks: [{
    id: 'p1', key: 'PROJ', name: 'Project', type: 10, leaf: false, amountOfTickets: 3, amountOfResolvedTickets: 1,
    tasks: [
      { id: 'e1', key: 'PROJ-1', name: 'Release 2', type: 32, leaf: false, startDate: '2026-12-01', endDate: '2026-12-12', percentDone: 30 },
      issue('i3', 'PROJ-3', { predecessors: [{ from: 'i2', to: 'i3', type: 2, lag: 1 }], alert: 'delay' }),
      issue('i4', 'PROJ-4', { milestone: true, resolved: true, startDate: '2026-12-12', endDate: '2026-12-12' }),
    ],
  }],
};
const CHILDREN = { tasks: [issue('i2', 'PROJ-2')] };

const routeTree = () => routeRequests({
  [`GET ${BASE}/task`]: (options: RequestOptions) => (options.query?.node === 'root' ? structuredClone(TREE) : options.query?.node === 'e1' ? structuredClone(CHILDREN) : { tasks: [] }),
});

describe('WBS Gantt-Chart tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(WBS_GANTT_CATALOG.tools).sort());
    expect(Object.values(WBS_GANTT_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(WBS_GANTT_CATALOG.toolsets.wbsgantt_schedules.default).toBe(false);
  });

  it('reads a project\'s chart from its top, fetches the rows it left unexpanded, and names predecessors by key', async () => {
    routeTree();

    const { data } = await setup().callJson('wbsgantt_getSchedule', { projectKey: 'proj' });

    expect(sent(`${BASE}/task`).map((options) => options.query)).toEqual([
      { filter: 'PROJ_PROJ', node: 'root', cp: 'PROJ' }, { filter: 'PROJ_PROJ', node: 'e1', cp: 'PROJ' },
    ]);
    expect(data.chart).toEqual({ projectKey: 'PROJ' });
    expect(data.rows.map((row: { key: string; level: number; parent?: string }) => [row.key, row.level, row.parent])).toEqual([
      ['PROJ', 0, undefined], ['PROJ-1', 1, 'PROJ'], ['PROJ-2', 2, 'PROJ-1'], ['PROJ-3', 1, 'PROJ'], ['PROJ-4', 1, 'PROJ'],
    ]);
    expect(data.rows[0]).toMatchObject({ kind: 'project', issues: { total: 3, resolved: 1 } });
    expect(data.rows[1]).toMatchObject({ kind: 'epic', start: '2026-12-01', end: '2026-12-12', progress: 30 });
    expect(data.rows[3]).toEqual({
      key: 'PROJ-3', name: 'PROJ-3 work', kind: 'issue', level: 1, parent: 'PROJ', start: '2026-12-01', end: '2026-12-05',
      baselineStart: '2026-12-01', baselineEnd: '2026-12-03', progress: 40, status: 'In Progress', assignee: 'Anna Berg',
      priority: 'Medium', schedulingMode: 'Normal', alert: 'delay', predecessors: [{ task: 'PROJ-2', type: 'finish-to-start', lag: 1 }],
    });
    expect(data.total).toBe(5);
    expect(data).not.toHaveProperty('truncated');
  });

  it.each([
    [{ filterId: 10200 }, '10200', { filterId: 10200 }],
    [{ boardId: 7 }, 'BOARD_7', { boardId: 7 }],
    [{ myIssues: true }, '-1', { myIssues: true }],
  ])('names the chart %j by WBS Gantt\'s filter %s', async (choice, filter, chart) => {
    routeRequests({ [`GET ${BASE}/task`]: { tasks: [] } });

    const { data } = await setup().callJson('wbsgantt_getSchedule', choice);

    expect(sent(`${BASE}/task`)[0].query).toEqual({ filter, node: 'root' });
    expect(data).toMatchObject({ chart, total: 0, rows: [] });
  });

  it.each([
    [{}, 'Name the chart: projectKey, filterId, boardId or myIssues: true.'],
    [{ projectKey: 'PROJ', boardId: 7 }, 'Name one chart only: projectKey, filterId, boardId or myIssues: true.'],
  ])('refuses %j', async (choice, error) => {
    expect(await setup().callJson('wbsgantt_getSchedule', choice)).toEqual({ success: false, error });
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it.each([
    ['alerts', ['PROJ-3']],
    ['milestones', ['PROJ-4']],
    ['unresolved', ['PROJ-1', 'PROJ-2', 'PROJ-3']],
  ])('keeps only the %s', async (only, keys) => {
    routeTree();

    const { data } = await setup().callJson('wbsgantt_getSchedule', { projectKey: 'PROJ', only });

    expect(data.rows.map((row: { key: string }) => row.key)).toEqual(keys);
  });

  it('cuts the rows at maxRows and says so, passing on WBS Gantt\'s message', async () => {
    routeRequests({ [`GET ${BASE}/task`]: { ...structuredClone(TREE), message: 'Only the first 1000 issues are shown.' } });

    const { data } = await setup().callJson('wbsgantt_getSchedule', { boardId: 7, maxRows: 2 });

    expect(data.rows).toHaveLength(2);
    expect(data).toMatchObject({ truncated: true, message: 'Only the first 1000 issues are shown.' });
  });

  it('stops fetching unexpanded rows after its request budget', async () => {
    const many = { tasks: Array.from({ length: MAX_NODE_REQUESTS + 5 }, (_, index) => ({ id: `n${index}`, key: `PROJ-${index}`, type: 30, leaf: false })) };
    routeRequests({ [`GET ${BASE}/task`]: (options: RequestOptions) => (options.query?.node === 'root' ? structuredClone(many) : { tasks: [] }) });

    const { data } = await setup().callJson('wbsgantt_getSchedule', { myIssues: true, maxRows: 2000 });

    expect(sent(`${BASE}/task`)).toHaveLength(1 + MAX_NODE_REQUESTS);
    expect(data.truncated).toBe(true);
  });

  it('gives an issue\'s predecessors and successors with their dates', async () => {
    routeTree();

    const { data } = await setup().callJson('wbsgantt_getDependencies', { projectKey: 'PROJ', issueKey: 'proj-2' });

    expect(data).toEqual({
      chart: { projectKey: 'PROJ' }, issueKey: 'PROJ-2', start: '2026-12-01', end: '2026-12-05', predecessors: [],
      successors: [{ task: 'PROJ-3', name: 'PROJ-3 work', start: '2026-12-01', end: '2026-12-05', type: 'finish-to-start', lag: 1 }],
    });
  });

  it('says when the issue isn\'t in the chart', async () => {
    routeTree();

    const result = await setup().callJson('wbsgantt_getDependencies', { projectKey: 'PROJ', issueKey: 'PROJ-99' });

    expect(result.success).toBe(false);
    expect(JSON.stringify(result)).toContain('PROJ-99 isn\'t in this chart');
  });

  it('reads a project\'s calendar: weekend, weekday hours and dates off', async () => {
    routeRequests({
      [`GET ${BASE}/calendar`]: {
        success: true,
        children: {
          metaData: { projectCalendar: 'PROJ' },
          children: [{
            id: 'PROJ', weekendsAreWorkdays: false, weekendFirstDay: 6, weekendSecondDay: 0, calendarClass: 'x',
            days: [
              { id: 'w1', type: 'WEEKDAY', weekday: 1, workingDay: true, availability: '09:00-18:00' },
              { id: 'd1', type: 'DAY', date: '2026-12-25', workingDay: false },
            ],
          }],
        },
      },
    });

    const { data } = await setup().callJson('wbsgantt_getCalendar', { projectKey: 'proj' });

    expect(sent(`${BASE}/calendar`)[0].query).toEqual({ calendarProject: 'PROJ' });
    expect(data).toEqual({
      projectKey: 'PROJ', calendarOf: 'PROJ',
      calendars: [{ weekend: ['Saturday', 'Sunday'], weekdays: [{ day: 'Monday', working: true, hours: '09:00-18:00' }], dates: [{ date: '2026-12-25', working: false }] }],
    });
  });

  it('reads the default calendar when no project is named', async () => {
    routeRequests({ [`GET ${BASE}/calendar`]: { success: true, children: { metaData: { projectCalendar: '.' }, children: [] } } });

    await setup().callJson('wbsgantt_getCalendar', {});

    expect(sent(`${BASE}/calendar`)[0].query).toEqual({ calendarProject: '.' });
  });

  it('names the link types the chart reads as hierarchy and dependencies', async () => {
    routeRequests({
      [`GET ${BASE}/relationConfig`]: {
        success: true,
        data: {
          hierarchy: { issueLinkTypeId: 10100, reverse: false }, endToStartDependency: { issueLinkTypeId: 10200, reverse: true },
          startToStartDependency: { issueLinkTypeId: null }, endToEndDependency: null, startToEndDependency: null,
        },
      },
      'GET /api/2/issueLinkType': { issueLinkTypes: [{ id: '10100', name: 'Hierarchy', outward: 'is parent of', inward: 'is child of' }, { id: '10200', name: 'Gantt End to Start', outward: 'has to be done before', inward: 'has to be done after' }] },
    });

    const { data } = await setup().callJson('wbsgantt_getLinkSettings', { boardId: 7 });

    expect(sent(`${BASE}/relationConfig`)[0].query).toEqual({ ganttFilter: 'BOARD_7' });
    expect(data).toEqual({
      chart: { boardId: 7 },
      links: [
        { relation: 'hierarchy', linkType: 'Hierarchy', linkTypeId: 10100, outward: 'is parent of', inward: 'is child of' },
        { relation: 'finish-to-start', linkType: 'Gantt End to Start', linkTypeId: 10200, reverse: true, outward: 'has to be done before', inward: 'has to be done after' },
      ],
    });
  });

  it('passes on WBS Gantt\'s reason when it can\'t read the chart\'s settings', async () => {
    routeRequests({ [`GET ${BASE}/relationConfig`]: { success: false, messages: [{ message: 'The display limit is not set.' }] } });

    const result = await setup().callJson('wbsgantt_getLinkSettings', { projectKey: 'PROJ' });

    expect(JSON.stringify(result)).toContain('The display limit is not set.');
  });

  it('explains a 404 in terms of the app', async () => {
    routeRequests({ [`GET ${BASE}/task`]: apiError(404) });

    const result = await setup().callJson('wbsgantt_getSchedule', { projectKey: 'PROJ' });

    expect(JSON.stringify(result)).toContain('WBS Gantt-Chart for Jira is installed');
  });
});
