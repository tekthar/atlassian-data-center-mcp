import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { ESU_CATALOG } from '../../apps/esu/catalog.js';
import { probeEsu } from '../../apps/esu/client.js';
import { registerEsuReadTools } from '../../apps/esu/read-tools.js';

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

const BASE = '/aptis/plugins/epicSumUp/1.0';
const LICENSE = `GET ${BASE}/licenseValidator`;
const PROGRESS = `GET ${BASE}/issueProgress/{issueId}`;
const COLLECTOR = `POST ${BASE}/issueCollector`;
const ISSUE = 'GET /api/2/issue/{issueIdOrKey}';
const SEARCH = 'POST /api/2/search';

const calls = (route: string) => mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);
const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

/*
 * Jira shows the caller PROJ-1, an epic (10100), and the PROJ issues below it. It answers 404 for SEC-1, and its search
 * never finds SEC-9 (30009), an issue the app lists below PROJ-1.
 */
const ISSUES: Record<string, { id: string; key: string; summary: string }> = {
  10100: { id: '10100', key: 'PROJ-1', summary: 'Checkout epic' },
  10101: { id: '10101', key: 'PROJ-2', summary: 'Pay by card' },
  10102: { id: '10102', key: 'PROJ-3', summary: 'Card form' },
  10103: { id: '10103', key: 'PROJ-4', summary: 'Fraud check' },
};
const issue = (options: RequestOptions) => {
  const found = Object.values(ISSUES).find((entry) => entry.key === String(options.path?.issueIdOrKey).toUpperCase());
  if (!found) throw apiError(404);
  return { id: found.id, key: found.key, fields: { summary: found.summary } };
};
const search = (options: RequestOptions) => {
  const ids = String(options.body?.jql).match(/\d+/g) ?? [];
  const issues = ids.filter((id) => ISSUES[id]).map((id) => ({ id, key: ISSUES[id].key, fields: { summary: ISSUES[id].summary } }));
  return { issues, total: issues.length };
};

const PROGRESS_ANSWER = {
  issueKey: 'PROJ-1',
  summaryResults: {
    time: { timeSpent: 36000, originalEstimate: 72000, remainingEstimate: 28800, budget: null },
    customfield_10002: { totalValue: 21, resolvedValue: 8, unresolvedValue: 13, budget: 30 },
    statusProgress: {
      statusCategories: {
        2: { count: 1, statusCategory: { id: 2, key: 'new', colorName: 'blue-gray', name: 'To Do' } },
        3: { count: 2, statusCategory: { id: 3, key: 'done', colorName: 'green', name: 'Done' } },
      },
      total: 3,
    },
    version: {
      versions: { 10200: { count: 2, version: { id: 10200, name: '2.0', projectId: 10000, archived: false, isReleased: true, releaseDate: '2026-11-30' } } },
      total: 2,
    },
    'calculated-progress': { progressBarParts: [{ value: 8, color: '#36B37E', title: 'Done' }, { value: 13, color: '#DFE1E6', title: 'Open' }], maxValue: 21 },
    'value-container': { values: { attachments: { value: 2 }, comments: { value: 5 } } },
  },
  fields: [
    { id: 'customfield_10002', name: 'Story Points', schema: { type: 'number' }, searcherKey: 'exactnumber' },
    { id: 'customfield_10050', name: 'Budget', schema: { type: 'number' }, searcherKey: 'exactnumber' },
  ],
  panelFields: [
    { fieldId: 'time', includeEpic: true, includeSubTasks: true, timeUnit: 'hours', displaySettings: 'BAR' },
    { fieldId: 'customfield_10002', includeEpic: false, includeSubTasks: false, budgetField: 'customfield_10050', customProgressDescription: 'Points done' },
  ],
  customFieldConfigurations: [],
  timeTrackingSettings: { hoursPerDay: 8, daysPerWeek: 5 },
  hasTimeSheetPermission: false,
  canEditIssues: true,
  contextConfiguration: { firstDayOfWeek: 2 },
};

const member = (id: string, key: string, type: string, parentIssueIds: string[]) => ({ id, key, type, fields: { rank: '0|i0001' }, parentIssueIds });
const HIERARCHY = [
  member('10100', 'PROJ-1', 'epic', []),
  member('10101', 'PROJ-2', 'none', ['10100']),
  member('10102', 'PROJ-3', 'subTask', ['10101']),
  member('30009', 'SEC-9', 'none', ['10100']),
  member('10103', 'PROJ-4', 'container', ['30009', '']),
  { key: 'BROKEN', type: 'none' },
];

const ROUTES = {
  [ISSUE]: issue, [SEARCH]: search, [PROGRESS]: PROGRESS_ANSWER, [COLLECTOR]: HIERARCHY,
};

function setup() {
  const recorder = createRecordingRegistrar();
  registerEsuReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

describe('ESU tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(ESU_CATALOG.tools).sort());
    expect(Object.values(ESU_CATALOG.tools).every((tool) => tool.access === 'read')).toBe(true);
    expect(ESU_CATALOG.toolsets.esu_sumups.default).toBe(false);
  });

  it('detects the app by its licence check, which reads no issue', async () => {
    routeRequests({ [LICENSE]: { hasValidLicense: true } });
    await expect(probeEsu(1000)).resolves.toEqual({ hasValidLicense: true });

    routeRequests({ [LICENSE]: apiError(404) });
    await expect(probeEsu(1000)).rejects.toMatchObject({ status: 404 });
  });

  it('reads an issue\'s sum-ups by the id Jira gives it, keeping numbers and names and leaving out colours', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('esu_getSumUp', { issueKey: 'proj-1' });

    expect(data).toEqual({
      issueKey: 'PROJ-1', summary: 'Checkout epic',
      sumUps: [
        { field: 'time', name: 'Time tracking', includeEpic: true, includeSubTasks: true, timeUnit: 'hours', timeSpent: 36000, originalEstimate: 72000, remainingEstimate: 28800 },
        { field: 'customfield_10002', name: 'Story Points', description: 'Points done', includeEpic: false, includeSubTasks: false, budgetField: 'Budget', totalValue: 21, resolvedValue: 8, unresolvedValue: 13, budget: 30 },
        { field: 'statusProgress', name: 'Progress by status category', total: 3, statusCategories: [{ name: 'To Do', key: 'new', count: 1 }, { name: 'Done', key: 'done', count: 2 }] },
        { field: 'version', name: 'Fix versions', total: 2, versions: [{ name: '2.0', released: true, archived: false, releaseDate: '2026-11-30', count: 2 }] },
        { field: 'calculated-progress', name: 'Calculated progress', maxValue: 21, parts: [{ title: 'Done', value: 8 }, { title: 'Open', value: 13 }] },
        { field: 'value-container', name: 'Value container', values: { attachments: 2, comments: 5 } },
      ],
    });
    expect(calls(ISSUE)[0][1].path).toEqual({ issueIdOrKey: 'proj-1' });
    expect(calls(PROGRESS)[0][1].path).toEqual({ issueId: '10100' });
    expect(JSON.stringify(data)).not.toMatch(/color|#36B37E|blue-gray|hoursPerDay|canEditIssues|displaySettings/);
  });

  it('asks the app nothing about an issue Jira doesn\'t show the caller', async () => {
    routeRequests(ROUTES);

    expect((await setup().callJson('esu_getSumUp', { issueKey: 'SEC-1' })).error)
      .toContain('Jira found no issue SEC-1, or you may not browse it.');
    expect((await setup().callJson('esu_listHierarchy', { issueKey: 'SEC-1' })).error)
      .toContain('Jira found no issue SEC-1, or you may not browse it.');
    expect(calls(PROGRESS)).toHaveLength(0);
    expect(calls(COLLECTOR)).toHaveLength(0);
  });

  it('lists the hierarchy Jira shows the caller, with parents, counting other issues without naming them', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('esu_listHierarchy', { issueKey: 'PROJ-1' });

    expect(data).toEqual({
      issueKey: 'PROJ-1', summary: 'Checkout epic', total: 4, startAt: 0, issuesHidden: 1,
      issues: [
        { issueKey: 'PROJ-2', summary: 'Pay by card', parents: ['PROJ-1'] },
        { issueKey: 'PROJ-3', summary: 'Card form', nodeType: 'subTask', parents: ['PROJ-2'] },
        { issueKey: 'PROJ-4', summary: 'Fraud check', nodeType: 'container' },
      ],
    });
    expect(calls(COLLECTOR)[0][1].body).toEqual({ issueId: 10100, fields: [] });
    expect(calls(SEARCH)[0][1].body).toMatchObject({ jql: 'id in (10101, 10100, 10102, 30009, 10103)', fields: ['summary'] });
    expect(JSON.stringify(data)).not.toMatch(/SEC-9|30009|rank/);
  });

  it('lists the hierarchy a page at a time, asking Jira only about that page', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('esu_listHierarchy', { issueKey: 'PROJ-1', startAt: 1, maxResults: 1 });

    expect(data).toEqual({
      issueKey: 'PROJ-1', summary: 'Checkout epic', total: 4, startAt: 1, nextStartAt: 2,
      issues: [{ issueKey: 'PROJ-3', summary: 'Card form', nodeType: 'subTask', parents: ['PROJ-2'] }],
    });
    expect(calls(SEARCH)[0][1].body).toMatchObject({ jql: 'id in (10102, 10101)' });
  });

  it('accepts only an issue key', async () => {
    routeRequests(ROUTES);

    for (const issueKey of ['10100', 'PROJ', '../PROJ-1', 'PROJ-1/x']) {
      await expect(setup().call('esu_getSumUp', { issueKey })).rejects.toThrow();
    }
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('explains a refusal from the app', async () => {
    routeRequests({ ...ROUTES, [PROGRESS]: apiError(403) });

    expect((await setup().callJson('esu_getSumUp', { issueKey: 'PROJ-1' })).error).toContain('ESU refused this (403)');
  });
});
