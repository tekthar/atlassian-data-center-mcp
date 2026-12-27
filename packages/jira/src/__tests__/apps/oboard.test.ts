import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { OBOARD_CATALOG } from '../../apps/oboard/catalog.js';
import { probeOboard } from '../../apps/oboard/client.js';
import { registerOboardReadTools } from '../../apps/oboard/read-tools.js';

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

const BASE = '/oboard/1.0';
const SEARCH = 'POST /api/2/search';
const USER = 'GET /api/2/user';
const ELEMENT = `GET ${BASE}/elements/{elementId}`;
const ELEMENTS = `GET ${BASE}/elements`;
const CHECKINS = `POST ${BASE}/checkin/search`;
const COMMENTS = `GET ${BASE}/comments`;
const MY_PERMISSIONS = 'GET /api/2/mypermissions';
const ACCESS_KEY = 'com.oboard.okrplugin.access-to-oboard-plugin';
const access = (havePermission: boolean) => ({ permissions: { [ACCESS_KEY]: { key: ACCESS_KEY, name: 'OBoard access', type: 'GLOBAL', havePermission } } });

function routeRequests(appRoutes: Record<string, unknown>) {
  const routes: Record<string, unknown> = { [MY_PERMISSIONS]: access(true), ...appRoutes };
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

const calls = (method: string, url: string) =>
  mockedRequest.mock.calls.filter((call) => (call[1] as RequestOptions).method === method && (call[1] as RequestOptions).url === url);
const sent = (method: string, url: string) => calls(method, url).map((call) => call[1] as RequestOptions);
const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

function setup() {
  const recorder = createRecordingRegistrar();
  registerOboardReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const ANNA = { accountId: 'JIRAUSER10100', email: 'anna@example.com', name: 'anna', displayName: 'Anna Admin', avatarUrl: 'https://jira.example.com/avatar/anna', elementRoleId: 1 };
const BEN = { ...ANNA, accountId: 'JIRAUSER10200', email: 'ben@example.com', name: 'ben', displayName: 'Ben Builder', elementRoleId: 2 };

const element = (id: number, name: string, extra: Record<string, unknown> = {}) => ({
  iss: 'jira-1', id, displayId: `O-${id}`, workspaceId: 3, workspaceKey: 'CO', workspaceName: 'Company', name,
  description: '<p>Grow <b>revenue</b></p>', users: [ANNA, BEN], groups: [{ id: 5, name: 'Sales', color: '#FF0000', icon: 2 }],
  typeId: 1, grade: 40, gradeColor: '#FFAB00', confidenceLevelId: null, automaticConfidenceLevelId: 3, levelName: 'Company objective',
  levelColor: '#0052CC', intervalId: 9, intervalName: 'Q1 2027', elementStartDate: '2027-01-01T00:00:00.000+00:00',
  dueDate: '2027-03-31T00:00:00.000+00:00', childCount: 0, childElements: [], permissions: ['READ', 'UPDATE'], isPrivate: false,
  labels: [{ id: 4, name: 'growth', color: '#00875A' }], customFields: { 1001: 'secret' }, orderValue: 3.5, lastCheckin: { id: 77, date: 1798761600000 },
  lastUpdateDate: '2027-01-15T10:00:00.000+00:00', ...extra,
});

const PRIVATE = /anna@example|ben@example|avatar|#FF0000|#FFAB00|#0052CC|#00875A|secret|orderValue|jira-1/;

describe('OKR in Jira tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(OBOARD_CATALOG.tools).sort());
    expect(Object.values(OBOARD_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(OBOARD_CATALOG.toolsets.oboard_okrs.default).toBe(false);
  });

  it('detects OKR in Jira under /rest with a route that changes nothing', async () => {
    routeRequests({ [`GET ${BASE}/getPluginInfo`]: { version: '10.0.13' } });

    await probeOboard(1000);

    const [config, options] = calls('GET', `${BASE}/getPluginInfo`)[0];
    expect(config.BASE).toBe('https://jira.example.com/rest');
    expect(options.url).toBe(`${BASE}/getPluginInfo`);
  });

  it('lists the workspaces and their intervals', async () => {
    routeRequests({
      [`POST ${BASE}/getAllUserWorkspaces`]: [{ id: 3, iss: 'jira-1', name: 'Company', key: 'CO', color: '#FF0000', timeZone: 2, isDefault: 1, description: 'Company goals', isDeleted: 0, isWorkspaceAdmin: true, isUserAddedToWorkspace: true, userRoleId: 1 }],
      [`POST ${BASE}/getAllIntervals`]: [{ id: 9, name: 'Q1 2027', startDate: '2027-01-01T00:00:00.000+00:00', endDate: '2027-03-31T00:00:00.000+00:00', open: true, backlog: false }],
    });
    const tools = setup();

    const workspaces = (await tools.callJson('oboard_getWorkspaces', { query: 'Comp' })).data;
    const intervals = (await tools.callJson('oboard_getIntervals', { workspaceId: 3 })).data;

    expect(sent('POST', `${BASE}/getAllUserWorkspaces`)[0].body).toEqual({ searchString: 'Comp' });
    expect(sent('POST', `${BASE}/getAllIntervals`)[0].body).toEqual({ workspaceId: 3 });
    expect(workspaces).toEqual({ total: 1, workspaces: [{ id: 3, key: 'CO', name: 'Company', description: 'Company goals', default: true, youAreAMember: true, youAreAdmin: true }] });
    expect(intervals).toEqual({ workspaceId: 3, total: 1, intervals: [{ id: 9, name: 'Q1 2027', startDate: '2027-01-01T00:00:00.000+00:00', endDate: '2027-03-31T00:00:00.000+00:00', open: true }] });
  });

  it('searches elements with their filters, showing only those the app and Jira let the caller see', async () => {
    const kr = element(12, 'Close 40 deals', { parentId: 11, typeId: 2, currentValue: 16, targetValue: 40, originalValue: 0, unit: 'deals' });
    const hiddenKr = element(13, 'Private KR', { parentId: 11, permissions: [] });
    routeRequests({
      [USER]: (options: RequestOptions) => ({ key: options.query?.username === 'anna' ? 'JIRAUSER10100' : undefined }),
      [ELEMENTS]: [
        element(11, 'Grow revenue', { childCount: 2, childElements: [kr, hiddenKr] }),
        element(14, 'Secret plan', { permissions: ['UPDATE'] }),
        element(15, 'PROJ-7 summary', { jiraIssueId: 'PROJ-7', issueType: 'Story', jiraStatus: 'Done' }),
        element(16, 'PROJ-8 summary', { jiraIssueId: 'PROJ-8' }),
      ],
      [SEARCH]: { issues: [{ id: '10007', key: 'PROJ-7' }] },
    });

    const { data } = await setup().callJson('oboard_searchElements', {
      workspaceId: 3, intervalIds: [9], query: 'grow', owners: ['anna'], labelIds: [4], withChildren: true, maxResults: 4,
    });

    expect(sent('GET', `${BASE}/elements`)[0].query).toEqual({
      workspaceId: 3, intervalIds: [9], searchString: 'grow', ownerIds: ['JIRAUSER10100'], labelIds: [4], expandAll: true, limit: 4, offset: 0,
    });
    expect(sent('POST', '/api/2/search')[0].body).toEqual(expect.objectContaining({ jql: 'key in (PROJ-7, PROJ-8)', fields: ['key'] }));
    expect(data).toEqual(expect.objectContaining({ workspaceId: 3, startAt: 0, returned: 4, hidden: 2, nextStartAt: 4 }));
    expect(data.elements.map((entry: { id: number }) => entry.id)).toEqual([11, 15]);
    expect(data.elements[0]).toEqual({
      id: 11, displayId: 'O-11', name: 'Grow revenue', level: 'Company objective', workspace: 'CO', description: 'Grow revenue',
      intervalId: 9, interval: 'Q1 2027', startDate: '2027-01-01T00:00:00.000+00:00', dueDate: '2027-03-31T00:00:00.000+00:00',
      progress: 40, status: 'AT_RISK', lastCheckin: '2027-01-01T00:00:00.000Z',
      owners: [{ name: 'Anna Admin', key: 'JIRAUSER10100' }], stakeholders: [{ name: 'Ben Builder', key: 'JIRAUSER10200' }],
      groups: [{ id: 5, name: 'Sales' }], labels: [{ id: 4, name: 'growth' }], childCount: 2, hiddenChildren: 1,
      children: [expect.objectContaining({ id: 12, parentId: 11, startValue: 0, currentValue: 16, targetValue: 40, unit: 'deals' })],
      lastUpdated: '2027-01-15T10:00:00.000+00:00',
    });
    expect(data.elements[1].jira).toEqual({ issue: 'PROJ-7', type: 'Story', status: 'Done' });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE);
  });

  it("doesn't ask Jira when no element stands for an issue", async () => {
    routeRequests({ [ELEMENTS]: [element(11, 'Grow revenue', { confidenceLevelId: 1, isPrivate: true })] });

    const { data } = await setup().callJson('oboard_searchElements', { workspaceId: 3 });

    expect(sent('GET', `${BASE}/elements`)[0].query).toEqual({ workspaceId: 3, limit: 50, offset: 0 });
    expect(data.elements[0]).toEqual(expect.objectContaining({ status: 'ON_TRACK', private: true }));
    expect(data.nextStartAt).toBeUndefined();
    expect(sent('POST', '/api/2/search')).toHaveLength(0);
  });

  it('reads an element the caller may see, and refuses one the app or Jira would hide', async () => {
    routeRequests({ [ELEMENT]: (options: RequestOptions) => {
      if (options.path?.elementId === 11) return element(11, 'Grow revenue');
      if (options.path?.elementId === 14) return element(14, 'Secret plan', { permissions: ['UPDATE'] });
      return element(15, 'PROJ-9 summary', { jiraIssueId: 'PROJ-9' });
    }, [SEARCH]: { issues: [] } });
    const tools = setup();

    const shown = (await tools.callJson('oboard_getElement', { workspaceId: 3, elementId: 11 })).data;
    const notReadable = await tools.callJson('oboard_getElement', { workspaceId: 3, elementId: 14 });
    const issueHidden = await tools.callJson('oboard_getElement', { workspaceId: 3, elementId: 15 });

    expect(sent('GET', `${BASE}/elements/{elementId}`)[0]).toEqual(expect.objectContaining({ path: { elementId: 11 }, query: { workspaceId: 3 } }));
    expect(shown).toEqual(expect.objectContaining({ id: 11, name: 'Grow revenue', status: 'AT_RISK' }));
    expect(JSON.stringify(notReadable)).toContain('Element 14 in workspace 3 was not found, or you may not see it');
    expect(JSON.stringify(issueHidden)).toContain('Element 15 in workspace 3 was not found, or you may not see it');
    expect(JSON.stringify(shown)).not.toMatch(PRIVATE);
  });

  it("reads an element's check-ins once it may be shown, dropping those the app marks unreadable", async () => {
    const author = { accountId: 'JIRAUSER10100', name: 'Anna Admin', avatarUrl: 'https://jira.example.com/avatar/anna' };
    routeRequests({
      [ELEMENT]: element(12, 'Close 40 deals'),
      [CHECKINS]: { total: 2, checkins: [
        {
          id: 31, author, checkinDate: '2027-01-20T09:00:00.000+00:00', permissions: ['READ'],
          valueChange: { from: { value: 10, unit: 'deals' }, to: { value: 16, unit: 'deals' } },
          progressChange: { from: { value: 25, color: '#FFAB00' }, to: { value: 40, color: '#FFAB00' } },
          statusChange: { from: { value: 1 }, to: { value: 3 } },
          comments: [{ id: 41, text: '<p>Two big deals slipped</p>', userName: 'Anna Admin', userAvatarUrl: 'https://jira.example.com/avatar/anna', accountId: 'JIRAUSER10100', createDate: '2027-01-20T09:01:00.000+00:00', childComments: [] }],
        },
        { id: 32, author, checkinDate: '2027-01-27T09:00:00.000+00:00', permissions: ['UPDATE'] },
      ] },
    });

    const { data } = await setup().callJson('oboard_getCheckins', { workspaceId: 3, elementId: 12, maxResults: 2 });

    expect(calls('GET', '/api/2/mypermissions')).toHaveLength(1);
    expect(sent('POST', `${BASE}/checkin/search`)[0].body).toEqual({ elementIds: [12], startAt: 0, limit: 2, includeElementData: false, includeCommentsData: true });
    expect(data).toEqual({
      elementId: 12, total: 2, startAt: 0, hidden: 1, nextStartAt: 2,
      checkins: [{
        id: 31, date: '2027-01-20T09:00:00.000+00:00', author: 'Anna Admin', value: { from: 10, to: 16 }, unit: 'deals',
        progress: { from: 25, to: 40 }, status: { from: 'ON_TRACK', to: 'AT_RISK' },
        comments: [{ id: 41, author: 'Anna Admin', text: 'Two big deals slipped', created: '2027-01-20T09:01:00.000+00:00' }],
      }],
    });
  });

  it("reads an element's comments with their replies, and asks nothing for one the caller may not see", async () => {
    routeRequests({
      [ELEMENT]: (options: RequestOptions) => element(Number(options.path?.elementId), 'Grow revenue', options.path?.elementId === 14 ? { permissions: [] } : {}),
      [COMMENTS]: [{ id: 41, text: 'Looks good', userName: 'Anna Admin', userAvatarUrl: 'https://jira.example.com/avatar/anna', accountId: 'JIRAUSER10100', createDate: '2027-01-20T09:01:00.000+00:00', reactions: [{ emoji: 'ok' }],
        childComments: [{ id: 42, text: '<p>Agreed</p>', userName: 'Ben Builder', parentId: 41, createDate: '2027-01-20T10:00:00.000+00:00', editDate: '2027-01-20T10:05:00.000+00:00' }] }],
    });
    const tools = setup();

    const { data } = await tools.callJson('oboard_getComments', { workspaceId: 3, elementId: 11, maxResults: 5, startAt: 5 });
    const refused = await tools.callJson('oboard_getComments', { workspaceId: 3, elementId: 14 });

    expect(sent('GET', `${BASE}/comments`)).toEqual([expect.objectContaining({ query: { objectiveId: 11, limit: 5, offset: 5 } })]);
    expect(data).toEqual({
      elementId: 11, startAt: 5,
      comments: [{ id: 41, author: 'Anna Admin', text: 'Looks good', created: '2027-01-20T09:01:00.000+00:00',
        replies: [{ id: 42, author: 'Ben Builder', text: 'Agreed', created: '2027-01-20T10:00:00.000+00:00', edited: '2027-01-20T10:05:00.000+00:00' }] }],
    });
    expect(JSON.stringify(refused)).toContain('was not found, or you may not see it');
    expect(JSON.stringify(data)).not.toMatch(PRIVATE);
  });

  it("reads nothing from the app without its OBoard access global permission, which Jira answers as the caller", async () => {
    routeRequests({ [MY_PERMISSIONS]: access(false) });
    const tools = setup();

    const results = [
      await tools.callJson('oboard_getWorkspaces', {}),
      await tools.callJson('oboard_getIntervals', { workspaceId: 3 }),
      await tools.callJson('oboard_searchElements', { workspaceId: 3, owners: ['anna'] }),
      await tools.callJson('oboard_getElement', { workspaceId: 3, elementId: 11 }),
      await tools.callJson('oboard_getCheckins', { workspaceId: 3, elementId: 11 }),
      await tools.callJson('oboard_getComments', { workspaceId: 3, elementId: 11 }),
    ];

    results.forEach((result) => expect(JSON.stringify(result)).toContain("You don't have the OBoard access global permission"));
    expect(sent('GET', '/api/2/mypermissions')).toHaveLength(6);
    expect(sent('GET', '/api/2/mypermissions')[0].query).toEqual({ issueId: undefined, projectKey: undefined, issueKey: undefined, projectId: undefined });
    expect(mockedRequest.mock.calls.filter((call) => (call[1] as RequestOptions).url !== '/api/2/mypermissions')).toHaveLength(0);
  });

  it("refuses when Jira doesn't list the app's access permission", async () => {
    routeRequests({ [MY_PERMISSIONS]: { permissions: { BROWSE_PROJECTS: { key: 'BROWSE_PROJECTS', havePermission: true } } } });

    const result = await setup().callJson('oboard_getWorkspaces', {});

    expect(JSON.stringify(result)).toContain("Jira doesn't list OKR in Jira's OBoard access global permission");
    expect(sent('POST', `${BASE}/getAllUserWorkspaces`)).toHaveLength(0);
  });

  it('explains a missing element and a refusal', async () => {
    routeRequests({ [ELEMENT]: apiError(404), [`POST ${BASE}/getAllUserWorkspaces`]: apiError(401) });

    const missing = await setup().callJson('oboard_getElement', { workspaceId: 3, elementId: 99 });
    const refused = await setup().callJson('oboard_getWorkspaces', {});

    expect(JSON.stringify(missing)).toContain('Element 99 in workspace 3 was not found (404), or you may not see it');
    expect(JSON.stringify(refused)).toContain('OKR in Jira refused this (401)');
  });
});
