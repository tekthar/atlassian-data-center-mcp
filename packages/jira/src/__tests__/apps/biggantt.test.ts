import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { BIGGANTT_CATALOG } from '../../apps/biggantt/catalog.js';
import { forgetBigGanttToken } from '../../apps/biggantt/client.js';
import { forgetBigGanttPlatformId } from '../../apps/biggantt/operations.js';
import { registerBigGanttReadTools } from '../../apps/biggantt/read-tools.js';
import { forgetBigPictureToken } from '../../apps/bigpicture/client.js';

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
  headers?: Record<string, string>;
}

const APP = '/softwareplant-biggantt/1.0';
const BASE = `${APP}/public`;
const AUTH = `${APP}/system/auth`;
const ISSUE = '/api/2/issue/{issueIdOrKey}';
const SESSION_ROUTES: Record<string, unknown> = {
  [AUTH]: { authentication: 'bg-token', refresh: 'bg-refresh' },
  [`${APP}/extplatform`]: [{ id: 3, type: 'JiraServer' }],
  [ISSUE]: { id: '10012', key: 'PROJ-12' },
};

/** Answers each URL with a fixed answer, or with what a function makes of the call. */
function routeRequests(appRoutes: Record<string, unknown>) {
  const routes = { ...SESSION_ROUTES, ...appRoutes };
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    if (!(options.url in routes)) throw new Error(`Unexpected request to ${options.url}`);
    const response = routes[options.url];
    const answer = typeof response === 'function' ? response(options) : response;
    if (answer instanceof Error) throw answer;
    return answer;
  });
}

const calls = () => mockedRequest.mock.calls.map(([, options]) => options as RequestOptions);
const appCalls = () => calls().filter((options) => options.url.startsWith(BASE));
const wrapped = (cargo: unknown) => ({ currentVersion: 1, latestVersion: 1, cargo });
const field = (name: string, value: unknown) => ({ name, value });

function setup(pageSize = 25) {
  const recorder = createRecordingRegistrar();
  registerBigGanttReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => pageSize });
  return recorder;
}

describe('BigGantt tools', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    forgetBigGanttToken();
    forgetBigPictureToken();
    forgetBigGanttPlatformId();
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(BIGGANTT_CATALOG.tools).sort());
    expect(Object.values(BIGGANTT_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(BIGGANTT_CATALOG.toolsets.biggantt_schedules.default).toBe(false);
  });

  it('reads BigGantt\'s public API with BigGantt\'s own token, fetched once, unwrapping cargo', async () => {
    routeRequests({ [`${BASE}/ppm/box/box-hierarchy`]: wrapped([{ boxId: '1', boxName: 'Portfolio', boxArchived: false, boxChildren: [] }]) });
    const tools = setup();

    const result = await tools.callJson('biggantt_getBoxHierarchy', {});
    await tools.callJson('biggantt_getBoxHierarchy', {});

    expect(result.data).toEqual([{ boxId: '1', boxName: 'Portfolio', boxArchived: false, boxChildren: [] }]);
    expect(calls().filter((options) => options.url === AUTH)).toHaveLength(1);
    expect(appCalls().every((options) => options.headers?.['bp-authorization'] === 'Bearer bg-token')).toBe(true);
    expect(calls().some((options) => options.url.startsWith('/softwareplant-bigpicture'))).toBe(false);
  });

  it('fetches a new token and tries once more when BigGantt refuses one', async () => {
    let first = true;
    routeRequests({
      [`${BASE}/ppm/box/boxes/{boxId}`]: () => {
        if (!first) return wrapped({ boxId: '2', boxName: 'Program', startDate: '2026-01-05', endDate: '2026-03-27' });
        first = false;
        return Object.assign(new Error('Unauthorized'), { status: 401 });
      },
    });

    const result = await setup().callJson('biggantt_getBox', { boxId: '2' });

    expect(result.data).toMatchObject({ boxName: 'Program', endDate: '2026-03-27' });
    expect(calls().filter((options) => options.url === AUTH)).toHaveLength(2);
    expect(appCalls()[0].path).toEqual({ boxId: '2' });
  });

  it('lists a box\'s issues with their schedule by default', async () => {
    routeRequests({
      [`${BASE}/ppm/boxarea/task/scope`]: wrapped({ taskInBoxes: [{ boxId: '2', tasks: [{ taskId: '7' }, { taskId: '8', childTaskIds: ['9'] }] }] }),
      [`${BASE}/ppm/task/core/task/field/bulk`]: wrapped({ tasksFields: [
        { taskId: '7', fields: [field('Key', { dataTypeId: 'string', value: 'PROJ-1' }), field('Start Date', { dataTypeId: 'date', value: '2026-01-05' }), field('End Date', { dataTypeId: 'date', value: '2026-01-16' })] },
        { taskId: '8', fields: [field('Key', { dataTypeId: 'string', value: 'PROJ-2' })] },
      ] }),
    });

    const result = await setup().callJson('biggantt_getBoxSchedule', { boxId: '2' });

    expect(appCalls()[0].body).toEqual({ boxIds: ['2'] });
    expect(appCalls()[1].body).toEqual({ taskIdOrExtPlatformTaskKeys: ['7', '8'], fieldNames: ['Key', 'Summary', 'Start Date', 'End Date'] });
    expect(result.data).toEqual({
      boxId: '2', total: 2, startAt: 0,
      issues: [
        { taskId: '7', fields: { Key: 'PROJ-1', 'Start Date': '2026-01-05', 'End Date': '2026-01-16' } },
        { taskId: '8', fields: { Key: 'PROJ-2' }, childTaskIds: ['9'] },
      ],
    });
  });

  it('reads the fields asked for instead, such as how far an issue moved from the baseline', async () => {
    routeRequests({
      [`${BASE}/ppm/boxarea/task/scope`]: wrapped({ taskInBoxes: [{ boxId: '2', tasks: [{ taskId: '7' }] }] }),
      [`${BASE}/ppm/task/core/task/field/bulk`]: wrapped({ tasksFields: [{ taskId: '7', fields: [field('Baseline End Date Discrepancy', { dataTypeId: 'number', number: 3 })] }] }),
    });

    const result = await setup().callJson('biggantt_getBoxSchedule', { boxId: '2', fieldNames: ['Baseline End Date Discrepancy'] });

    expect(appCalls()[1].body?.fieldNames).toEqual(['Baseline End Date Discrepancy']);
    expect(result.data.issues[0].fields).toEqual({ 'Baseline End Date Discrepancy': 3 });
  });

  it('finds the issues scheduled in a date range, then reads their schedule by task key', async () => {
    routeRequests({
      [`${BASE}/ppm/boxarea/tasks/date-range`]: wrapped({ ids: ['3@1@10012', '3@1@10013', '3@1@10014'] }),
      [`${BASE}/ppm/task/core/task/field/bulk`]: wrapped({ tasksFields: [
        { taskId: '7', fields: [field('Key', { value: 'PROJ-12' }), field('Summary', { summary: 'Sign-off' })] },
        { taskId: '8', fields: [field('Key', { value: 'PROJ-13' })] },
      ] }),
    });

    const result = await setup().callJson('biggantt_getIssuesScheduledBetween', { startDate: '2026-01-01', endDate: '2026-01-31', limit: 2 });

    expect(appCalls()[0].query).toEqual({ startDate: '2026-01-01', endDate: '2026-01-31' });
    expect(appCalls()[1].body).toEqual({ taskIdOrExtPlatformTaskKeys: ['3@1@10012', '3@1@10013'], fieldNames: ['Key', 'Summary', 'Start Date', 'End Date'] });
    expect(result.data).toEqual({
      startDate: '2026-01-01', endDate: '2026-01-31', total: 3, startAt: 0,
      issues: [{ taskId: '7', fields: { Key: 'PROJ-12', Summary: 'Sign-off' } }, { taskId: '8', fields: { Key: 'PROJ-13' } }],
    });
  });

  it('reads no fields when nothing is scheduled in the range, and refuses a range that ends before it starts', async () => {
    routeRequests({ [`${BASE}/ppm/boxarea/tasks/date-range`]: wrapped({ ids: [] }) });

    const empty = await setup().callJson('biggantt_getIssuesScheduledBetween', { startDate: '2026-01-01', endDate: '2026-01-31' });
    const backwards = await setup().callJson('biggantt_getIssuesScheduledBetween', { startDate: '2026-02-01', endDate: '2026-01-31' });

    expect(empty.data).toEqual({ startDate: '2026-01-01', endDate: '2026-01-31', total: 0, startAt: 0, issues: [] });
    expect(backwards).toEqual({ success: false, error: 'endDate is before startDate.' });
    expect(appCalls()).toHaveLength(1);
  });

  it('reads an issue\'s fields by the task key BigGantt takes, with BigGantt\'s own id for Jira', async () => {
    routeRequests({
      [`${BASE}/ppm/task/core/task/{taskKey}/field`]: wrapped({ fields: [field('Start Date', { value: '2026-01-05' })] }),
    });

    await setup().callJson('biggantt_getIssueFields', { issueKey: 'PROJ-12', fieldNames: ['Start Date'] });

    expect(calls().some((options) => options.url === `${APP}/extplatform`)).toBe(true);
    expect(appCalls()[0]).toMatchObject({ path: { taskKey: '3@1@10012' }, query: { fieldNames: ['Start Date'] } });
  });

  it('says an issue no box plans isn\'t planned in BigGantt', async () => {
    routeRequests({
      [`${BASE}/ppm/task/core/task/{taskKey}/field`]: Object.assign(new Error('Bad Request'), {
        status: 400, body: wrapped({ errorMessages: ['Not found taskId for extPlatformTaskKey 3@1@10012'] }),
      }),
    });

    const result = await setup().callJson('biggantt_getIssueFields', { issueKey: 'PROJ-12', fieldNames: ['Start Date'] });

    expect(result.success).toBe(false);
    expect(JSON.stringify(result)).toContain('isn\'t planned in BigGantt');
  });

  it('lists the fields BigGantt keeps, and explains a 404 in terms of BigGantt', async () => {
    routeRequests({
      [`${BASE}/ppm/task/fields/available`]: wrapped({ globalFieldDefinitions: [{ fieldName: 'Start Date' }] }),
      [`${BASE}/ppm/box/boxes/{boxId}`]: Object.assign(new Error('Not Found'), { status: 404 }),
    });
    const tools = setup();

    const fields = await tools.callJson('biggantt_getAvailableFields', {});
    const missing = await tools.callJson('biggantt_getBox', { boxId: '99' });

    expect(fields.data).toEqual({ globalFieldDefinitions: [{ fieldName: 'Start Date' }] });
    expect(JSON.stringify(missing)).toContain('that BigGantt is installed');
  });
});
