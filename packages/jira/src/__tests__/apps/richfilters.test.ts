import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { RICH_FILTERS_CATALOG } from '../../apps/richfilters/catalog.js';
import { registerRichFiltersReadTools } from '../../apps/richfilters/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
}

const BASE = '/qoti-rich-filters/1.0';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return route;
  });
}

const sent = (url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.url === url);

function setup() {
  const recorder = createRecordingRegistrar();
  registerRichFiltersReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const validated = (input: string, extra: Record<string, unknown> = {}) => ({ input, value: input, ...extra });
const user = (displayName: string) => ({ key: 'JIRAUSER1', username: 'anna', displayName, avatarUrl: 'https://jira.example.com/a.png' });

const RICH_FILTER = {
  id: 7,
  name: 'Support health',
  description: 'Open support bugs by priority',
  jiraFilter: { id: 10100, name: validated('Support bugs'), jql: validated('project = SUP AND type = Bug'), owner: user('Anna Berg'), shares: [] },
  jiraFilterId: 10100,
  configurable: true,
  administrators: [user('Anna Berg')],
  staticFilters: [{ id: 1, seq: 0, label: validated('Open'), color: validated('#ff0000'), jql: validated('resolution is EMPTY') }],
  dynamicFilters: [{ id: 2, seq: 0, key: 'priority', options: {}, type: 'SELECT', displayName: 'Priority' }],
  smartFilters: [{
    id: 3, seq: 0, name: validated('Age'), colors: true, labels: true,
    clauses: [
      { id: 4, seq: 0, label: validated('Older than a week'), color: validated('#999'), jql: validated('created < -1w') },
      { id: 5, seq: 1, label: validated('Broken'), jql: { input: 'cf[99999] = 1', error: 'Field cf[99999] does not exist.' } },
    ],
  }],
  richViews: [{ id: 6, seq: 0, name: validated('Triage'), columns: [], showTotalsRow: false }],
  richQueues: [],
  customValues: [{}, {}],
  customRatios: [],
  timeSeries: [],
};

describe('Rich Filters for Jira Dashboards tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(RICH_FILTERS_CATALOG.tools).sort());
    expect(Object.values(RICH_FILTERS_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(RICH_FILTERS_CATALOG.toolsets.richfilters_dashboards.default).toBe(false);
  });

  it('searches rich filters by name a page at a time, with the total', async () => {
    routeRequests({
      [`GET ${BASE}/rich-filters/search`]: {
        results: [
          { id: 7, name: 'Support health', jiraFilter: { visible: true, value: { id: 10100, name: 'Support bugs' } }, administrators: [user('Anna Berg')], configurable: true },
          { id: 8, name: 'Private', jiraFilter: { visible: false }, administrators: [], configurable: false },
        ],
        startAt: 0, maxResults: 2, total: 5, hasMoreElements: true, query: 'support',
      },
    });

    const { data } = await setup().callJson('richfilters_searchRichFilters', { query: 'support', maxResults: 2 });

    expect(sent(`${BASE}/rich-filters/search`)[0].query).toEqual({ q: 'support', startAt: 0, maxResults: 2, showTotal: true });
    expect(data).toEqual({
      total: 5, startAt: 0, hasMore: true,
      richFilters: [
        { id: 7, name: 'Support health', savedFilter: { id: 10100, name: 'Support bugs' }, administrators: ['Anna Berg'] },
        { id: 8, name: 'Private', savedFilter: { hidden: true }, administrators: [] },
      ],
    });
  });

  it('reads a rich filter\'s definition without marking it as used', async () => {
    routeRequests({ [`GET ${BASE}/rich-filters/{id}`]: RICH_FILTER });

    const { data } = await setup().callJson('richfilters_getRichFilter', { id: 7 });

    expect(sent(`${BASE}/rich-filters/{id}`)[0]).toMatchObject({ path: { id: 7 } });
    expect(sent(`${BASE}/rich-filters/{id}`)[0].query).toBeUndefined();
    expect(data).toEqual({
      id: 7,
      name: 'Support health',
      description: 'Open support bugs by priority',
      savedFilter: { id: 10100, name: 'Support bugs', jql: 'project = SUP AND type = Bug', owner: 'Anna Berg' },
      administrators: ['Anna Berg'],
      staticFilters: [{ id: 1, label: 'Open', jql: 'resolution is EMPTY' }],
      dynamicFilters: [{ id: 2, field: 'priority', type: 'SELECT', name: 'Priority' }],
      smartFilters: [{
        id: 3, name: 'Age',
        clauses: [
          { id: 4, label: 'Older than a week', jql: 'created < -1w' },
          { id: 5, label: 'Broken', jql: 'cf[99999] = 1', jqlError: 'Field cf[99999] does not exist.' },
        ],
      }],
      views: [{ id: 6, name: 'Triage' }],
      queues: [],
      customValues: 2,
    });
  });

  it('lists the dashboards that use a rich filter, and says when the search was cut short', async () => {
    routeRequests({
      [`GET ${BASE}/rich-filters/{id}/dashboards`]: { dashboards: [{ id: 10200, name: 'Support', owner: user('Anna Berg'), shares: [] }], timedOut: true },
    });

    const { data } = await setup().callJson('richfilters_getRichFilterDashboards', { id: 7 });

    expect(data).toEqual({ id: 7, dashboards: [{ id: 10200, name: 'Support', owner: 'Anna Berg' }], incomplete: true });
  });

  it.each([
    [{ milliseconds: 3 }, { valid: true }],
    [{ error: 'Field "foo" does not exist.', milliseconds: 2 }, { valid: false, error: 'Field "foo" does not exist.' }],
  ])('checks a JQL clause (%j)', async (answer, expected) => {
    routeRequests({ [`GET ${BASE}/rich-filters/validate-jql-clause`]: answer });

    const { data } = await setup().callJson('richfilters_validateJqlClause', { jql: 'foo = 1' });

    expect(sent(`${BASE}/rich-filters/validate-jql-clause`)[0].query).toEqual({ jql: 'foo = 1' });
    expect(data).toEqual({ jql: 'foo = 1', ...expected });
  });

  it('explains a rich filter that is missing or not shared', async () => {
    routeRequests({ [`GET ${BASE}/rich-filters/{id}`]: Object.assign(new Error('Not Found'), { status: 404 }) });

    const result = await setup().callJson('richfilters_getRichFilter', { id: 99 });

    expect(result.success).toBe(false);
    expect(JSON.stringify(result)).toContain('Rich filter 99 was not found (404)');
  });

  it('refuses more than 50 rich filters a page before calling Rich Filters', async () => {
    await expect(setup().callJson('richfilters_searchRichFilters', { maxResults: 51 })).rejects.toThrow();
    expect(mockedRequest).not.toHaveBeenCalled();
  });
});
