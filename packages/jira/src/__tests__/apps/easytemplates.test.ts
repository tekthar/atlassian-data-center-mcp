import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { EASY_TEMPLATES_CATALOG } from '../../apps/easytemplates/catalog.js';
import { probeEasyTemplates } from '../../apps/easytemplates/client.js';
import { registerEasyTemplatesReadTools } from '../../apps/easytemplates/read-tools.js';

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

const BASE = '/et/api/1.0';
const CONTEXT = `GET ${BASE}/platform/context`;
const METAS = `GET ${BASE}/storage/entries/template-meta-`;
const USAGES = `GET ${BASE}/storage/entries/template-usage-`;
const META = `GET ${BASE}/storage/entry/template-meta-tpl1`;
const USAGE = `GET ${BASE}/storage/entry/template-usage-tpl1`;
const ISSUES = `GET ${BASE}/storage/entries/template-tpl1-issue-`;
const PROJECT = 'GET /api/2/project/{projectIdOrKey}';
const MY_PERMISSIONS = 'GET /api/2/mypermissions';
const USER = 'GET /api/2/user';
const FIELDS = 'GET /api/2/field';
const ISSUE_TYPES = 'GET /api/2/issuetype';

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

/*
 * The caller may browse HR (10000). In ADM (10002) they administer the project without Browse projects, and Jira
 * answers 404 for SEC (10003), a project it doesn't show them.
 */
const IDS: Record<string, string> = { HR: '10000', ADM: '10002', SEC: '10003' };
const NAMES: Record<string, string> = { HR: 'Human Resources', ADM: 'Administration' };
const keyFor = (value: unknown) => Object.keys(IDS).find((key) => key === value || IDS[key] === String(value));
const permissions = (options: RequestOptions) => {
  const key = keyFor(options.query?.projectKey ?? options.query?.projectId);
  if (key !== 'HR' && key !== 'ADM') throw apiError(404);
  return { permissions: { BROWSE_PROJECTS: { key: 'BROWSE_PROJECTS', havePermission: key === 'HR' } } };
};
const projects = (options: RequestOptions) => {
  const key = keyFor(options.path?.projectIdOrKey);
  if (key !== 'HR' && key !== 'ADM') throw apiError(404);
  return { id: IDS[key], key, name: NAMES[key], lead: { name: 'lead' } };
};
const BY_KEY: Record<string, string> = { JIRAUSER1: 'Jane Smith', JIRAUSER2: 'Ben Wong' };
const BY_USERNAME: Record<string, string> = { jsmith: 'Jane Smith' };
const users = (options: RequestOptions) => {
  const name = options.query?.key ? BY_KEY[String(options.query.key)] : BY_USERNAME[String(options.query?.username)];
  if (!name) throw apiError(404);
  return { key: 'JIRAUSER1', name: 'jsmith', emailAddress: 'jane@example.com', displayName: name };
};

const JIRA_FIELDS = [
  { id: 'summary', name: 'Summary', schema: { type: 'string', system: 'summary' } },
  { id: 'description', name: 'Description', schema: { type: 'string', system: 'description' } },
  { id: 'assignee', name: 'Assignee', schema: { type: 'user', system: 'assignee' } },
  { id: 'reporter', name: 'Reporter', schema: { type: 'user', system: 'reporter' } },
  { id: 'priority', name: 'Priority', schema: { type: 'priority', system: 'priority' } },
  { id: 'labels', name: 'Labels', schema: { type: 'array', items: 'string', system: 'labels' } },
  { id: 'duedate', name: 'Due date', schema: { type: 'date', system: 'duedate' } },
  { id: 'timetracking', name: 'Time tracking', schema: { type: 'timetracking', system: 'timetracking' } },
  { id: 'customfield_10100', name: 'Epic Link', schema: { type: 'any', custom: 'com.pyxis.greenhopper.jira:gh-epic-link' } },
  { id: 'customfield_10200', name: 'Team', schema: { type: 'option', custom: 'select' } },
  { id: 'customfield_10300', name: 'Location', schema: { type: 'option-with-child', custom: 'cascadingselect' } },
  { id: 'customfield_10400', name: 'Reviewers', schema: { type: 'array', items: 'user', custom: 'multiuserpicker' } },
  { id: 'customfield_10500', name: 'Start', schema: { type: 'date', custom: 'datepicker' } },
  { id: 'customfield_10600', name: 'Related project', schema: { type: 'project', custom: 'project' } },
];

const entry = (key: string, body: unknown) => ({ key, body: JSON.stringify(body) });

const TPL1 = {
  id: 'tpl1', name: 'Onboarding', createChildren: true, rootIssueId: 'i1',
  issuetype: { id: '10001', name: 'Epic', iconUrl: '/icons/epic.png', hierarchyLevel: 1 },
  issues: {
    i1: { id: 'i1', iconUrl: '/icons/epic.png', name: 'Onboard {{Name}}', level: 1, jiraKey: 'SEC-9' },
    i2: { id: 'i2', parentId: 'i1', iconUrl: '/icons/task.png', name: 'Set up laptop', level: 0 },
    i3: { id: 'i3', parentId: 'i1', iconUrl: '/icons/task.png', name: 'Grant secret access', level: 0 },
  },
  tree: { root: ['i1'], i1: ['i2', 'i3'] },
  variables: [
    { id: 'v1', label: 'Start date', description: 'First day', type: 'date', required: true, default: '', issueIds: ['i1', 'i2'] },
    { id: 'v2', label: 'Buddy', description: '', type: 'user', required: false, default: 'JIRAUSER2', issueIds: ['i2'] },
    { id: 'v3', label: 'Team', description: '', type: 'select', required: false, default: 'Web', issueIds: [], config: { options: ['Web', 'Ops'] } },
  ],
  scope: 0, scopeValue: [], createdBy: 'JIRAUSER1',
  defaultInContexts: [{ projectId: 10000, issueTypeId: '10001' }, { projectId: 10003, issueTypeId: '10001' }],
};
const kept = (id: string, name: string, scopeValue: unknown[]) => ({
  ...TPL1, id, name, scope: 1, scopeValue, defaultInContexts: [], createdBy: 'JIRAUSER2', issues: {}, tree: { root: [] }, variables: [],
});
const TEMPLATES = [
  entry('template-meta-tpl1', TPL1),
  entry('template-meta-tpl2', kept('tpl2', 'HR offboarding', [10000, 10003])),
  entry('template-meta-tpl3', kept('tpl3', 'Secret plan', [10002, 10003])),
  entry('template-meta-tpl4', kept('tpl4', 'Nowhere', [])),
  { key: 'template-meta-broken', body: 'not json' },
];

const ISSUE_ENTRIES = [
  entry('template-tpl1-issue-i1', {
    id: 'i1', templateId: 'tpl1', jiraKey: 'SEC-9',
    fields: {
      summary: 'Onboard {{Name}}', issuetype: { id: '10001', name: 'Epic', iconUrl: '/icons/epic.png' },
      project: { id: '10000', key: 'HR' }, description: '<p>Welcome <b>aboard</b></p>', assignee: { name: 'jsmith' },
      priority: { id: '2', name: 'High', iconUrl: '/icons/high.png' }, labels: ['onboarding'],
      customfield_10100: 'SEC-1', customfield_10200: { id: '1', value: 'Web', self: 'https://jira/option/1' },
      customfield_10300: { value: 'EU', child: { value: 'Berlin' } },
      customfield_10400: [{ key: 'JIRAUSER2', name: 'bwong', emailAddress: 'ben@example.com', displayName: 'Ben' }, { key: 'JIRAUSER9' }],
      customfield_10600: { id: '10003', key: 'SEC' }, timetracking: { originalEstimate: '2h' },
      duedate: '2026-12-31', customfield_10500: '2027-01-04',
    },
    disabledFields: ['duedate'], functionalFields: ['customfield_10500'], fieldFunctions: { customfield_10500: 'fn-1' },
  }),
  entry('template-tpl1-issue-i2', {
    id: 'i2', parentId: 'i1', fields: { summary: 'Set up laptop', issuetype: { name: 'Task' }, reporter: 'JIRAUSER1' },
  }),
  entry('template-tpl1-issue-i3', {
    id: 'i3', parentId: 'i1', fields: { summary: 'Grant secret access', issuetype: { name: 'Task' }, project: { id: '10003', key: 'SEC' } },
  }),
  entry('template-tpl1-issue-i9', { id: 'i9', fields: { summary: 'Left behind' } }),
];

const BASE_ROUTES = {
  [MY_PERMISSIONS]: permissions, [PROJECT]: projects, [USER]: users, [FIELDS]: JIRA_FIELDS,
  [ISSUE_TYPES]: [{ id: '10001', name: 'Epic' }, { id: '10002', name: 'Task' }],
};

function setup() {
  const recorder = createRecordingRegistrar();
  registerEasyTemplatesReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

describe('Easy Templates tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(EASY_TEMPLATES_CATALOG.tools).sort());
    expect(Object.values(EASY_TEMPLATES_CATALOG.tools).every((tool) => tool.access === 'read')).toBe(true);
    expect(EASY_TEMPLATES_CATALOG.toolsets.easytemplates_templates.default).toBe(false);
  });

  it('detects the app by its platform context, which reads no template', async () => {
    routeRequests({ [CONTEXT]: { isJiraSoftwareInstalled: true } });
    await expect(probeEasyTemplates(1000)).resolves.toEqual({ isJiraSoftwareInstalled: true });

    routeRequests({ [CONTEXT]: apiError(404) });
    await expect(probeEasyTemplates(1000)).rejects.toMatchObject({ status: 404 });
  });

  it('lists the templates open to all projects or kept to one the caller may browse', async () => {
    routeRequests({ ...BASE_ROUTES, [METAS]: TEMPLATES, [USAGES]: [entry('template-usage-tpl1', { id: 'tpl1', lastUsed: Date.UTC(2026, 11, 1, 10) })] });

    const { data } = await setup().callJson('easytemplates_listTemplates', {});

    expect(data).toEqual({
      total: 2, startAt: 0,
      templates: [
        {
          id: 'tpl2', name: 'HR offboarding', issueType: 'Epic', issueCount: 0, createsChildIssues: true,
          availableIn: [{ key: 'HR', name: 'Human Resources' }], projectsHidden: 1, createdBy: 'Ben Wong',
        },
        {
          id: 'tpl1', name: 'Onboarding', issueType: 'Epic', issueCount: 3, createsChildIssues: true, availableInAllProjects: true,
          defaultFor: [{ project: 'HR', issueType: 'Epic' }], variables: ['Start date', 'Buddy', 'Team'], createdBy: 'Jane Smith',
          lastUsed: '2026-12-01T10:00:00.000Z',
        },
      ],
    });
    expect(calls(MY_PERMISSIONS).map((call) => call[1].query.projectId).sort()).toEqual(['10000', '10002', '10003']);
    expect(JSON.stringify(data)).not.toMatch(/Secret|Nowhere|SEC|ADM|Administration|JIRAUSER|icon/);
  });

  it('keeps the list to the templates offered in a project, by name, a page at a time', async () => {
    routeRequests({ ...BASE_ROUTES, [METAS]: TEMPLATES, [USAGES]: [] });

    const { data } = await setup().callJson('easytemplates_listTemplates', { projectKey: 'hr', search: 'BOARD', maxResults: 1 });

    expect(data.project).toBe('HR');
    expect(data.total).toBe(2);
    expect(data.templates.map((template: { id: string }) => template.id)).toEqual(['tpl2']);
    expect(data.nextStartAt).toBe(1);
  });

  it('asks the app nothing for a project the caller may not browse', async () => {
    routeRequests({ ...BASE_ROUTES, [METAS]: TEMPLATES, [USAGES]: [] });

    for (const projectKey of ['ADM', 'SEC']) {
      expect((await setup().callJson('easytemplates_listTemplates', { projectKey })).error)
        .toContain(`Project ${projectKey} was not found, or you may not browse it.`);
    }
    expect(calls(METAS)).toHaveLength(0);
  });

  it('reads a template with its variables and issues in tree order, naming fields and people as Jira does', async () => {
    routeRequests({ ...BASE_ROUTES, [META]: TEMPLATES[0], [ISSUES]: ISSUE_ENTRIES, [USAGE]: apiError(404) });

    const { data } = await setup().callJson('easytemplates_getTemplate', { templateId: 'tpl1' });

    expect(data).toMatchObject({
      id: 'tpl1', name: 'Onboarding', availableInAllProjects: true, defaultFor: [{ project: 'HR', issueType: 'Epic' }],
      createdBy: 'Jane Smith', issuesStartAt: 0, issuesHidden: 1,
      variables: [
        { label: 'Start date', description: 'First day', type: 'date', required: true, default: '', usedInIssues: 2 },
        { label: 'Buddy', type: 'user', required: false, usedInIssues: 1 },
        { label: 'Team', type: 'select', required: false, options: ['Web', 'Ops'], default: 'Web', usedInIssues: 0 },
      ],
    });
    expect(data.issues).toEqual([
      {
        id: 'i1', level: 0, summary: 'Onboard {{Name}}', issueType: 'Epic', project: 'HR',
        fields: [
          { field: 'Description', id: 'description', value: 'Welcome aboard' },
          { field: 'Assignee', id: 'assignee', value: 'Jane Smith' },
          { field: 'Priority', id: 'priority', value: 'High' },
          { field: 'Labels', id: 'labels', value: ['onboarding'] },
          { field: 'Team', id: 'customfield_10200', value: 'Web' },
          { field: 'Location', id: 'customfield_10300', value: 'EU > Berlin' },
          { field: 'Reviewers', id: 'customfield_10400', value: ['Ben Wong'] },
          { field: 'Time tracking', id: 'timetracking', value: { originalEstimate: '2h' } },
        ],
        fieldsWorkedOutWhenUsed: ['Start'],
        fieldsLeftOut: 2,
      },
      { id: 'i2', parentId: 'i1', level: 1, summary: 'Set up laptop', issueType: 'Task', fields: [{ field: 'Reporter', id: 'reporter', value: 'Jane Smith' }] },
    ]);
    expect(data.lastUsed).toBeUndefined();
    expect(JSON.stringify(data)).not.toMatch(/SEC|Secret|Grant secret|JIRAUSER|jsmith|bwong|example\.com|Left behind|fn-1|2026-12-31|icon/);
  });

  it('pages through a template\'s issues', async () => {
    routeRequests({ ...BASE_ROUTES, [META]: TEMPLATES[0], [ISSUES]: ISSUE_ENTRIES, [USAGE]: entry('template-usage-tpl1', { lastUsed: 0 }) });

    const { data } = await setup().callJson('easytemplates_getTemplate', { templateId: 'tpl1', issuesStartAt: 1, maxIssues: 1 });

    expect(data.issues.map((issue: { id: string }) => issue.id)).toEqual(['i2']);
    expect(data.issuesStartAt).toBe(1);
    expect(data.nextIssuesStartAt).toBe(2);
    expect(data.issuesHidden).toBeUndefined();
  });

  it('shows nothing of a template kept to projects the caller may not browse, nor one that is missing', async () => {
    const hidden = entry('template-meta-tpl1', kept('tpl1', 'Secret plan', [10002, 10003]));
    routeRequests({ ...BASE_ROUTES, [META]: hidden, [ISSUES]: ISSUE_ENTRIES, [USAGE]: apiError(404) });

    const result = await setup().callJson('easytemplates_getTemplate', { templateId: 'tpl1' });

    expect(result.error).toContain('Template tpl1 was not found, or you may not see it.');
    expect(JSON.stringify(result)).not.toMatch(/Secret plan/);
    expect(calls(ISSUES)).toHaveLength(0);

    routeRequests({ ...BASE_ROUTES, [META]: apiError(404) });
    expect((await setup().callJson('easytemplates_getTemplate', { templateId: 'tpl1' })).error)
      .toContain('Template tpl1 was not found, or you may not see it.');
  });

  it('refuses a template id that could widen the app\'s key match', async () => {
    routeRequests(BASE_ROUTES);
    for (const templateId of ['tpl%', 'a/b', 'x y']) {
      await expect(setup().call('easytemplates_getTemplate', { templateId })).rejects.toThrow();
    }
    expect(mockedRequest).not.toHaveBeenCalled();
  });
});
