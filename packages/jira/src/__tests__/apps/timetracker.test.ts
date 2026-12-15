import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { TIMETRACKER_CATALOG } from '../../apps/timetracker/catalog.js';
import { probeTimetracker } from '../../apps/timetracker/client.js';
import { registerTimetrackerReadTools } from '../../apps/timetracker/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
  headers?: Record<string, string>;
}

const BASE = '/jttp-rest/latest';
const ATTRIBUTES = `GET ${BASE}/worklog-category/getEnabledCategories`;
const SEARCH = `GET ${BASE}/worklog-query/withUserName`;
const PUBLIC_WORKLOG = `GET ${BASE}/public/worklog/10002`;
const ISSUE_WORKLOGS = 'GET /api/2/issue/{issueIdOrKey}/worklog';
const JIRA_WORKLOG = 'GET /api/2/issue/{issueIdOrKey}/worklog/{id}';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

const calls = (route: string) => mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);
const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

function setup() {
  const recorder = createRecordingRegistrar();
  registerTimetrackerReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const details = (worklogId: number, issueKey: string, attributes: string) => ({
  worklogId, issueKey, issueSummary: `Summary of ${issueKey}`, projectName: 'Project', projectDescription: 'About it',
  worklogUser: 'Jane Smith', worklogAttributes: attributes, worklogBody: 'Fixed it', worklogTimeWorked: 3600,
  cost: 120, costRateType: 'HOURLY', currency: 'EUR', issueAssignee: 'Sam Jones', issueReporter: 'Ann Lee',
});

const SEARCH_ANSWER = JSON.stringify({
  result: [
    { customFields: {}, details: details(10001, 'PROJ-1', 'Billable,Remote') },
    { customFields: {}, details: details(10002, 'PROJ-1', '') },
    { customFields: {}, details: details(10003, 'SEC-1', 'Billable') },
  ],
});

const jiraWorklog = (id: string, comment: string) => ({
  id, author: { name: 'jsmith', key: 'JIRAUSER10000', displayName: 'Jane Smith', emailAddress: 'jane@example.com' },
  started: '2026-12-01T09:00:00.000+0000', timeSpent: '1h', timeSpentSeconds: 3600, comment,
});

describe('Timetracker tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(TIMETRACKER_CATALOG.tools).sort());
    expect(Object.values(TIMETRACKER_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(TIMETRACKER_CATALOG.toolsets.timetracker_worklogs.default).toBe(false);
  });

  it('detects the app by listing its worklog attributes', async () => {
    routeRequests({ [ATTRIBUTES]: [] });
    await expect(probeTimetracker(1000)).resolves.toEqual([]);

    routeRequests({ [ATTRIBUTES]: apiError(404) });
    await expect(probeTimetracker(1000)).rejects.toMatchObject({ status: 404 });
    expect(mockedRequest.mock.calls.every((call) => call[1].method === 'GET')).toBe(true);
  });

  it('searches as the app documents, asking for no custom fields and always sending both name lists', async () => {
    routeRequests({ [SEARCH]: JSON.stringify({ result: [] }) });

    await setup().callJson('timetracker_findWorklogs', { from: '2026-12-01', to: '2026-12-31', users: ['jsmith'] });

    const [options] = calls(SEARCH).map((call) => call[1] as RequestOptions);
    expect(options.headers).toEqual({ Accept: 'text/html' });
    expect(options.query?.customFieldsFilter).toBe('[]');
    expect(JSON.parse(String(options.query?.filterConditionJson))).toEqual({
      worklogStartDate: '2026-12-01', worklogEndDate: '2026-12-31', userNames: ['jsmith'], groupNames: [], offset: 0, limit: 25,
    });
  });

  it('keeps only the worklogs Jira shows the caller, with Jira\'s author and no costs or email', async () => {
    routeRequests({
      [SEARCH]: SEARCH_ANSWER,
      [ISSUE_WORKLOGS]: (options: RequestOptions) => {
        if (options.path?.issueIdOrKey === 'SEC-1') throw apiError(404);
        return { startAt: 0, total: 1, worklogs: [jiraWorklog('10001', 'Fixed it')] };
      },
    });

    const { data } = await setup().callJson('timetracker_findWorklogs', { from: '2026-12-01', to: '2026-12-31', maxResults: 3 });

    expect(data).toEqual({
      startAt: 0,
      worklogs: [{
        id: 10001, issueKey: 'PROJ-1', issueSummary: 'Summary of PROJ-1', project: 'Project',
        author: { name: 'jsmith', displayName: 'Jane Smith' }, started: '2026-12-01T09:00:00.000+0000',
        timeSpentSeconds: 3600, comment: 'Fixed it', attributes: ['Billable', 'Remote'],
      }],
      leftOut: 2,
      note: 'Worklogs Jira does not show you, such as those limited to a group or role you are not in, are left out.',
      nextStartAt: 3,
    });
    expect(calls(ISSUE_WORKLOGS)).toHaveLength(2);
    expect(JSON.stringify(data)).not.toMatch(/EUR|cost|jane@example\.com|Sam Jones|Ann Lee|About it/);
  });

  it('reports the sentence the search answers with instead of worklogs', async () => {
    routeRequests({ [SEARCH]: 'Error running search: <br>The given \'worklogStartDate\' parameter: 2026-13-01 is not a date.' });

    const result = await setup().callJson('timetracker_findWorklogs', { from: '2026-13-01', to: '2026-12-31' });

    expect(result.error).toContain('Timetracker could not run the search: Error running search: The given \'worklogStartDate\'');
  });

  it('reads a worklog by id only once Jira shows it, saying not found otherwise', async () => {
    const publicWorklog = {
      worklogId: 10002, issueKey: 'PROJ-1', dateISOFormat: '2026-12-01T09:00:00Z', timeSpentInSec: 3600,
      worklogAuthorKey: 'JIRAUSER10000', worklogDescription: 'Fixed it', worklogCategories: ['Billable'],
    };
    routeRequests({ [PUBLIC_WORKLOG]: publicWorklog, [JIRA_WORKLOG]: jiraWorklog('10002', 'Fixed it') });

    const { data } = await setup().callJson('timetracker_getWorklog', { worklogId: 10002 });

    expect(data).toEqual({
      id: 10002, issueKey: 'PROJ-1', author: { name: 'jsmith', displayName: 'Jane Smith' },
      started: '2026-12-01T09:00:00.000+0000', timeSpentSeconds: 3600, comment: 'Fixed it', attributes: ['Billable'],
    });
    expect(calls(JIRA_WORKLOG)[0][1].path).toEqual({ issueIdOrKey: 'PROJ-1', id: '10002' });

    routeRequests({ [PUBLIC_WORKLOG]: publicWorklog, [JIRA_WORKLOG]: apiError(404) });
    const hidden = await setup().callJson('timetracker_getWorklog', { worklogId: 10002 });
    routeRequests({ [PUBLIC_WORKLOG]: apiError(404) });
    const missing = await setup().callJson('timetracker_getWorklog', { worklogId: 10002 });

    expect(hidden.error).toContain('Worklog 10002 was not found (404).');
    expect(hidden.error).not.toContain('Fixed it');
    expect(missing.error).toEqual(hidden.error);
  });

  it('lists the worklog attributes people may pick, by id and name', async () => {
    routeRequests({ [ATTRIBUTES]: [{ categoryId: 1, categoryName: 'Billable', isEnabled: true }] });

    const { data } = await setup().callJson('timetracker_getWorklogAttributes', { query: 'bill' });

    expect(data).toEqual({ attributes: [{ id: 1, name: 'Billable' }] });
    expect(calls(ATTRIBUTES)[0][1].query).toEqual({ queryString: 'bill' });
  });

  it('explains a refusal from the app', async () => {
    routeRequests({ [ATTRIBUTES]: apiError(403) });

    expect((await setup().callJson('timetracker_getWorklogAttributes')).error).toContain('Timetracker refused this (403)');
  });
});
