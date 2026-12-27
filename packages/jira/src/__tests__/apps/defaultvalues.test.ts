import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { DEFAULT_VALUES_CATALOG } from '../../apps/defaultvalues/catalog.js';
import { probeDefaultValues } from '../../apps/defaultvalues/client.js';
import { registerDefaultValuesReadTools } from '../../apps/defaultvalues/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
  body?: unknown;
}

const VALUES = 'POST /default/1.0/values/list';
const EXPORT = 'GET /plugins/servlet/dv-export';
const PROJECT = 'GET /api/2/project/{projectIdOrKey}';
const PERMISSIONS = 'GET /api/2/mypermissions';
const VERSIONS = 'GET /api/2/project/{projectIdOrKey}/versions';
const COMPONENTS = 'GET /api/2/project/{projectIdOrKey}/components';
const FIELDS = 'GET /api/2/field';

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
const EMAIL = /@example\.com|avatar/;

function setup() {
  const recorder = createRecordingRegistrar();
  registerDefaultValuesReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const permissions = (createIssues: boolean) => ({ permissions: { CREATE_ISSUES: { key: 'CREATE_ISSUES', havePermission: createIssues } } });

const ASSIGNEE = JSON.stringify({ optionName: 'jsmith', displayName: 'Jane Smith', emailAddress: 'jane@example.com', avatarURL: 'https://jira.example.com/avatar/1' });

const DEFAULTS = {
  summary: 'Bug in ', description: 'Steps to reproduce:\n1.', environment: '', duedate: '19/Dec/26',
  fixVersions: '["10200"]', versions: '["10201","10299"]', labels: '["triage","customer"]', components: '["10300"]',
  assignee: ASSIGNEE, security: 'Internal', originalEsitmate: '2h', remainingEsitmate: null,
  fieldid: '["customfield_10100","customfield_10101"]',
  fieldvalue: JSON.stringify([JSON.stringify({ t: 'select', v: 'High' }), JSON.stringify({ t: 'multiversion', v: '["10200"]' })]),
  renderers: { description: 'atlassian-wiki-renderer' },
};

const CONFIGURATION = {
  version: '1.1', type: 'defaults',
  fieldDefaultTemplates: [
    { id: 1, templateName: 'Bug report', templateDescription: 'For customer bugs', summary: 'Bug in ', duedate: '{currentdate+7}', labels: '["triage"]', fixversions: '["10200"]', components: '["10300"]', assignee2: ASSIGNEE, fieldid: '["customfield_10100"]', fieldvalue: JSON.stringify([JSON.stringify({ t: 'select', v: 'Low' })]), fieldid2: '["customfield_10100","customfield_10101"]', fieldvalue2: JSON.stringify([JSON.stringify({ t: 'select', v: 'High' }), JSON.stringify({ t: 'text', v: '123' })]) },
    { id: 2, templateName: 'Task', summary: '', assignee2: 'Project Setting will be applied' },
  ],
  defaultSchemes: [
    { id: 5, schemeName: 'Support scheme', schemeDescription: 'Support projects' },
    { id: 6, schemeName: 'All Unmapped Projects', schemeDescription: null },
  ],
  schemeTemplatePairs: [
    { id: 1, scheme: 5, template: 1, issueType: '10001' },
    { id: 2, scheme: 5, template: 2, issueType: '__ALL_UNMAPPED__' },
    { id: 3, scheme: 6, template: 2, issueType: '__ALL_UNMAPPED__' },
  ],
  projectSchemes: [{ id: 1, scheme: 5, projectId: 10000 }],
  usedProjects: [{ id: '10000', key: 'SUP', name: 'Support', issueTypes: [] }],
  usedIssueTypes: [{ id: '10001', name: 'Bug', description: 'A problem' }],
  usedCustomFields: [{ key: 'customfield_10100', name: 'Severity', type: 'select' }, { key: 'customfield_10101', name: 'Ticket', type: 'textfield' }],
  usedComponents: [{ id: 10300, name: 'Billing' }],
  usedVersions: [{ id: 10200, name: '2.3' }],
};

describe('Default Values tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(DEFAULT_VALUES_CATALOG.tools).sort());
    expect(Object.values(DEFAULT_VALUES_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(DEFAULT_VALUES_CATALOG.toolsets.defaultvalues_templates.default).toBe(false);
  });

  it('detects the app by a GET on its POST route, which Jira answers 405 without running it', async () => {
    routeRequests({ 'GET /default/1.0/values/list': apiError(405) });
    await expect(probeDefaultValues(1000)).resolves.toBeUndefined();

    routeRequests({ 'GET /default/1.0/values/list': apiError(404) });
    await expect(probeDefaultValues(1000)).rejects.toMatchObject({ status: 404 });
    expect(mockedRequest.mock.calls.every((call) => call[1].method === 'GET')).toBe(true);
  });

  it('reads what the create screen fills in, after checking the caller may create issues in the project', async () => {
    routeRequests({
      [PROJECT]: { id: '10000', key: 'SUP' }, [PERMISSIONS]: permissions(true), [VALUES]: DEFAULTS,
      [VERSIONS]: [{ id: '10200', name: '2.3' }, { id: '10201', name: '2.2' }], [COMPONENTS]: [{ id: '10300', name: 'Billing' }],
      [FIELDS]: [{ id: 'customfield_10100', name: 'Severity' }, { id: 'customfield_10101', name: 'Found in' }],
    });

    const { data } = await setup().callJson('defaultvalues_getCreateDefaults', { projectKey: 'sup', issueTypeId: '10001' });

    expect(calls(PERMISSIONS)[0][1].query).toEqual({ issueId: undefined, projectKey: undefined, issueKey: undefined, projectId: '10000' });
    expect(calls(VALUES)[0][1]).toMatchObject({ query: { project: '10000', issuetype: '10001', admin: false }, body: {} });
    expect(data).toEqual({ projectKey: 'SUP', issueTypeId: '10001', defaults: {
      summary: 'Bug in ', description: 'Steps to reproduce:\n1.', dueDate: '19/Dec/26', labels: ['triage', 'customer'],
      fixVersions: ['2.3 (10200)'], affectsVersions: ['2.2 (10201)', '10299'], components: ['Billing (10300)'],
      assignee: 'Jane Smith (jsmith)', securityLevel: 'Internal', originalEstimate: '2h',
      customFields: [
        { id: 'customfield_10100', name: 'Severity', type: 'select', value: 'High' },
        { id: 'customfield_10101', name: 'Found in', type: 'multiversion', value: ['10200'] },
      ],
    } });
    expect(JSON.stringify(data)).not.toMatch(EMAIL);
  });

  it('reads nothing from the app for someone who may not create issues in the project', async () => {
    routeRequests({ [PROJECT]: { id: '10000', key: 'SUP' }, [PERMISSIONS]: permissions(false), [VALUES]: DEFAULTS });

    const result = await setup().callJson('defaultvalues_getCreateDefaults', { projectKey: 'SUP', issueTypeId: '10001' });

    expect(JSON.stringify(result)).toContain('You may not create issues in SUP');
    expect(calls(VALUES)).toHaveLength(0);
  });

  it('says when nothing is filled in, and explains the 500 the app answers when no template applies', async () => {
    routeRequests({ [PROJECT]: { id: '10000', key: 'SUP' }, [PERMISSIONS]: permissions(true), [VALUES]: { renderers: {} } });
    const tools = setup();
    const empty = (await tools.callJson('defaultvalues_getCreateDefaults', { projectKey: 'SUP', issueTypeId: '10001' })).data;

    routeRequests({ [PROJECT]: { id: '10000', key: 'SUP' }, [PERMISSIONS]: permissions(true), [VALUES]: apiError(500) });
    const failed = await tools.callJson('defaultvalues_getCreateDefaults', { projectKey: 'SUP', issueTypeId: '10002' });

    expect(empty).toEqual({ projectKey: 'SUP', issueTypeId: '10001', note: expect.stringContaining('Nothing is filled in') });
    expect(JSON.stringify(failed)).toContain('found no template for this issue type');
  });

  it('lists the schemes with their projects and the template for each issue type, from the export', async () => {
    routeRequests({ [EXPORT]: CONFIGURATION });

    const { data } = await setup().callJson('defaultvalues_getSchemes', {});

    expect(calls(EXPORT)[0][0].BASE).toBe('https://jira.example.com');
    expect(data).toEqual({ total: 2, schemes: [
      { id: 5, name: 'Support scheme', description: 'Support projects', projects: [{ id: '10000', key: 'SUP', name: 'Support' }], templates: [
        { issueType: 'Bug (10001)', templateId: 1, template: 'Bug report' },
        { issueType: 'All other issue types', templateId: 2, template: 'Task' },
      ] },
      { id: 6, name: 'All Unmapped Projects', forProjectsWithoutScheme: true, templates: [{ issueType: 'All other issue types', templateId: 2, template: 'Task' }] },
    ] });
  });

  it('gives the scheme a project is given, or the one for projects given none', async () => {
    routeRequests({ [EXPORT]: CONFIGURATION });
    const tools = setup();

    const own = (await tools.callJson('defaultvalues_getSchemes', { projectKey: 'sup' })).data;
    const unmapped = (await tools.callJson('defaultvalues_getSchemes', { projectKey: 'OPS' })).data;

    expect(own.scheme.name).toBe('Support scheme');
    expect(own.note).toBeUndefined();
    expect(unmapped).toEqual(expect.objectContaining({ projectKey: 'OPS', note: expect.stringContaining('OPS is given no scheme') }));
    expect(unmapped.scheme.name).toBe('All Unmapped Projects');
  });

  it('reads the templates as stored, from the overflow columns when used, without anyone\'s email address', async () => {
    routeRequests({ [EXPORT]: CONFIGURATION });
    const tools = setup();

    const { data } = await tools.callJson('defaultvalues_getTemplates', { query: 'bug' });
    const missing = await tools.callJson('defaultvalues_getTemplates', { templateId: 9 });

    expect(data).toEqual({ total: 1, templates: [{
      id: 1, name: 'Bug report', description: 'For customer bugs',
      usedBy: [{ scheme: 'Support scheme', issueType: 'Bug (10001)' }],
      values: {
        summary: 'Bug in ', dueDate: '{currentdate+7}', labels: ['triage'], fixVersions: ['2.3 (10200)'], components: ['Billing (10300)'],
        assignee: 'Jane Smith (jsmith)',
        customFields: [
          { id: 'customfield_10100', name: 'Severity', type: 'select', value: 'High' },
          { id: 'customfield_10101', name: 'Ticket', type: 'text', value: '123' },
        ],
      },
    }] });
    expect(JSON.stringify(data)).not.toMatch(EMAIL);
    expect(JSON.stringify(missing)).toContain('Default Values has no template 9');
  });

  it('explains that only system administrators may read the configuration', async () => {
    routeRequests({ [EXPORT]: apiError(403) });

    const result = await setup().callJson('defaultvalues_getTemplates', {});

    expect(JSON.stringify(result)).toContain('answers Jira system administrators only');
  });
});
