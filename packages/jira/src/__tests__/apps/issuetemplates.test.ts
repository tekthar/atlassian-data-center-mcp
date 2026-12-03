import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { ISSUE_TEMPLATES_CATALOG } from '../../apps/issuetemplates/catalog.js';
import { registerIssueTemplatesReadTools } from '../../apps/issuetemplates/read-tools.js';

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

const APP = '/it/1.0';
const API = '/api/it/1.0';
const ISSUE = 'GET /api/2/issue/{issueIdOrKey}';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return route;
  });
}

const sent = (url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.url === url);
const apiError = (status: number) => Object.assign(new Error(String(status)), { status, body: '' });

function setup() {
  const recorder = createRecordingRegistrar();
  registerIssueTemplatesReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

describe('Issue Templates for Jira tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(ISSUE_TEMPLATES_CATALOG.tools).sort());
    expect(Object.values(ISSUE_TEMPLATES_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(ISSUE_TEMPLATES_CATALOG.toolsets.issuetemplates_templates.default).toBe(false);
  });

  it('lists the templates by category, with the filters the navigator takes', async () => {
    routeRequests({
      [`GET ${APP}/navigator`]: {
        groups: [
          { id: '1', name: 'Onboarding', icon: 'x', notGrouped: false, items: [
            { id: '10100', name: 'TPL-1 New hire', icon: 'y', disabled: false },
            { id: '10101', name: 'TPL-2 Laptop', icon: 'y', disabled: true, tooltipMsg: 'Required field Summary is empty' },
          ] },
          { id: 'none', name: 'No category', notGrouped: true, items: [{ id: '10102', name: 'TPL-3 Bug report' }] },
        ],
      },
    });

    const { data } = await setup().callJson('issuetemplates_getTemplates', { jiraStatus: 'enabled', subTasks: true });

    expect(sent(`${APP}/navigator`)[0].query).toEqual({ grouping: 'CATEGORY', jiraStatus: 'ENABLED', subTasks: true });
    expect(data).toEqual({
      groupedBy: 'category',
      total: 3,
      groups: [
        { group: 'Onboarding', templates: [
          { id: '10100', name: 'TPL-1 New hire' },
          { id: '10101', name: 'TPL-2 Laptop', disabled: true, note: 'Required field Summary is empty' },
        ] },
        { group: 'Not grouped', templates: [{ id: '10102', name: 'TPL-3 Bug report' }] },
      ],
    });
  });

  it('groups by issue type and maps portal states', async () => {
    routeRequests({ [`GET ${APP}/navigator`]: { groups: [] } });

    const { data } = await setup().callJson('issuetemplates_getTemplates', { groupBy: 'issueType', portalStatus: 'emptyRequiredFields' });

    expect(sent(`${APP}/navigator`)[0].query).toEqual({ grouping: 'ISSUE_TYPE', portalStatus: 'EMPTY_REQUIRED_FIELDS' });
    expect(data).toEqual({ groupedBy: 'issueType', total: 0, groups: [] });
  });

  it('lists the templates offered for a project and issue type, by category, with the next page', async () => {
    routeRequests({
      [`GET ${APP}/template/options`]: {
        results: [{ text: 'Onboarding', children: [
          { id: '7', text: 'New hire', epic: true, hasSubtask: true },
          { id: '8', text: 'Laptop', epic: false, hasSubtask: false },
        ] }],
        pagination: { more: true },
      },
    });

    const { data } = await setup().callJson('issuetemplates_getAvailableTemplates', { projectKey: 'HR', issueTypeId: '10001', search: 'new', perPage: 2 });

    expect(sent(`${APP}/template/options`)[0].query).toEqual({ projectId: 'HR', issueTypeId: '10001', term: 'new', page: 1, pageSize: 2 });
    expect(data).toEqual({
      page: 1,
      nextPage: 2,
      groups: [{ category: 'Onboarding', templates: [{ id: '7', name: 'New hire', epic: true, hasSubTasks: true }, { id: '8', name: 'Laptop' }] }],
    });
  });

  it('asks for an existing issue by its id, looked up from the key', async () => {
    routeRequests({ [ISSUE]: { id: '10010', key: 'HR-12' }, [`GET ${APP}/template/options`]: { results: [], pagination: { more: false } } });

    const { data } = await setup().callJson('issuetemplates_getAvailableTemplates', { issueKey: 'HR-12', page: 2 });

    expect(sent(`${APP}/template/options`)[0].query).toEqual({ issueId: '10010', page: 2 });
    expect(data).toEqual({ page: 2, groups: [] });
  });

  it.each([
    [{}, 'Give projectKey (with an optional issueTypeId) or issueKey, not both.'],
    [{ projectKey: 'HR', issueKey: 'HR-1' }, 'Give projectKey (with an optional issueTypeId) or issueKey, not both.'],
    [{ issueKey: 'HR-1', issueTypeId: '10001' }, 'issueTypeId needs projectKey.'],
  ])('refuses %j', async (args, error) => {
    expect(await setup().callJson('issuetemplates_getAvailableTemplates', args)).toEqual({ success: false, error });
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('reads a project\'s default templates from the public API, with the transitions they run', async () => {
    routeRequests({
      [`GET ${API}/default-template/project/{projectIdOrKey}`]: [
        { id: 1, templateId: 7, templateIssueId: 10100, issueTypeId: '10001', projectId: 10000, serviceDesk: false, transitions: [] },
        { id: 2, templateId: 8, templateIssueId: 10101, projectId: 10000, requestTypeId: 5, serviceDesk: true,
          transitions: [{ id: 3, workflowName: 'HR workflow', actionName: 'Start progress', actionId: 11, issueTypeId: '10002', postFunctions: [] }] },
      ],
    });

    const { data } = await setup().callJson('issuetemplates_getDefaultTemplates', { projectKey: 'HR' });

    expect(sent(`${API}/default-template/project/{projectIdOrKey}`)[0].path).toEqual({ projectIdOrKey: 'HR' });
    expect(data).toEqual({
      projectKey: 'HR',
      defaults: [
        { issueTypeId: '10001', templateId: 7, templateIssueId: 10100 },
        { requestTypeId: 5, serviceDesk: true, templateId: 8, templateIssueId: 10101,
          transitionsAfterCreate: [{ workflow: 'HR workflow', transition: 'Start progress', transitionId: 11 }] },
      ],
    });
  });

  it('lists the categories, and one category\'s templates', async () => {
    routeRequests({
      [`GET ${APP}/template/category/all`]: [{ name: 'Onboarding' }, { name: 'Support' }],
      [`GET ${APP}/template/category/templates`]: [{ icon: 'x', key: 'TPL-1', summary: 'New hire' }],
    });
    const recorder = setup();

    expect((await recorder.callJson('issuetemplates_getCategories', {})).data).toEqual({ categories: ['Onboarding', 'Support'] });
    expect((await recorder.callJson('issuetemplates_getCategories', { category: 'Onboarding' })).data)
      .toEqual({ category: 'Onboarding', templates: [{ key: 'TPL-1', summary: 'New hire' }] });
    expect(sent(`${APP}/template/category/templates`)[0].query).toEqual({ name: 'Onboarding' });
  });

  it('says what a 404 means', async () => {
    routeRequests({ [`GET ${API}/default-template/project/{projectIdOrKey}`]: apiError(404) });

    const result = await setup().callJson('issuetemplates_getDefaultTemplates', { projectKey: 'NOPE' });

    expect(result.success).toBe(false);
    expect(JSON.stringify(result)).toContain('Issue Templates for Jira is installed');
  });
});
