import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { registerWorkflowsTools, WORKFLOWS_CATALOG } from '../../tools/workflows.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, string>;
  query?: Record<string, unknown>;
}

const apiError = (status: number, statusText: string, body: unknown = {}) =>
  Object.assign(new Error(statusText), { status, statusText, body });

/** Answer each URL template with a fixed response, or reject with an error. */
function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    if (!(options.url in routes)) throw new Error(`Unexpected request to ${options.url}`);
    const response = routes[options.url];
    if (response instanceof Error) throw response;
    return response;
  });
}

const requestedUrls = () => mockedRequest.mock.calls.map(([, options]) => (options as RequestOptions).url);
const optionsFor = (url: string) => mockedRequest.mock.calls.map(([, options]) => options as RequestOptions).find((options) => options.url === url);

function setup() {
  const recorder = createRecordingRegistrar();
  registerWorkflowsTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const STATUSES = '/api/2/status';
const PROJECT_STATUSES = '/api/2/project/{projectIdOrKey}/statuses';
const PROJECT = '/api/2/project/{projectIdOrKey}';
const PUBLIC_SCHEME = '/api/2/project/{projectKeyOrId}/workflowscheme';
const PROJECT_CONFIG_SCHEME = '/projectconfig/1/workflowscheme/{projectKey}';
const DESIGNER = '/workflowDesigner/latest/workflows';
const CATEGORIES = '/api/2/statuscategory';

const todo = { id: 2, key: 'new', colorName: 'blue-gray', name: 'To Do' };
const inProgress = { id: 4, key: 'indeterminate', colorName: 'yellow', name: 'In Progress' };
const done = { id: 3, key: 'done', colorName: 'green', name: 'Done' };
const status = (id: string, name: string, statusCategory: unknown, description = '') =>
  ({ self: `https://jira.example.com/rest/api/2/status/${id}`, id, name, description, iconUrl: 'x.png', statusCategory });

const projectIssueTypes = [
  { id: '10001', name: 'Service Request', subtask: false, statuses: [status('1', 'Open', todo, 'New'), status('6', 'Closed', done)] },
  { id: '10002', name: 'Incident', subtask: false, statuses: [status('1', 'Open', todo, 'New'), status('3', 'In Progress', inProgress)] },
];
const project = { key: 'SUP', issueTypes: [{ id: '10001', name: 'Service Request' }, { id: '10002', name: 'Incident' }] };

describe('jira workflow tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, off by default and offered through the tool search', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(WORKFLOWS_CATALOG.tools).sort());
    expect(WORKFLOWS_CATALOG.toolsets.jira_workflows.default).toBe(false);
    expect(WORKFLOWS_CATALOG.toolsets.jira_workflows.gateway).not.toBe(false);
    expect(Object.values(WORKFLOWS_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
  });

  describe('jira_getStatuses', () => {
    it('lists every status with its category key and name', async () => {
      routeRequests({ [STATUSES]: [status('1', 'Open', todo, 'New'), status('6', 'Closed', done)] });

      const result = await setup().callJson('jira_getStatuses', {});

      expect(result.data.statuses).toEqual([
        { id: '1', name: 'Open', description: 'New', category: { key: 'new', name: 'To Do' } },
        { id: '6', name: 'Closed', category: { key: 'done', name: 'Done' } },
      ]);
    });

    it("lists a project's statuses once, and the statuses each issue type uses", async () => {
      routeRequests({ [PROJECT_STATUSES]: projectIssueTypes });

      const result = await setup().callJson('jira_getStatuses', { projectKey: 'sup' });

      expect(optionsFor(PROJECT_STATUSES)?.path).toEqual({ projectIdOrKey: 'SUP' });
      expect(result.data.statuses.map((entry: { name: string }) => entry.name)).toEqual(['Open', 'Closed', 'In Progress']);
      expect(result.data.issueTypes).toEqual([
        { id: '10001', name: 'Service Request', subtask: false, statuses: ['Open', 'Closed'] },
        { id: '10002', name: 'Incident', subtask: false, statuses: ['Open', 'In Progress'] },
      ]);
    });

    it('rejects a project key that is not one', async () => {
      await expect(setup().call('jira_getStatuses', { projectKey: 'SUP-1' })).rejects.toThrow();
    });
  });

  describe('jira_getProjectWorkflowScheme', () => {
    it('maps each of the project\'s issue types to its workflow, the default one when the scheme has no mapping', async () => {
      routeRequests({
        [PUBLIC_SCHEME]: {
          id: 10100, name: 'SUP workflow scheme', description: '', defaultWorkflow: 'SUP: Service Request workflow', draft: false,
          issueTypeMappings: { 10002: 'SUP: Incident workflow', 10009: 'Another project\'s workflow' },
          issueTypes: { 10002: { id: '10002', name: 'Incident' } },
        },
        [PROJECT]: project,
      });

      const result = await setup().callJson('jira_getProjectWorkflowScheme', { projectKey: 'SUP' });

      expect(result.data).toEqual({
        projectKey: 'SUP',
        workflowScheme: { id: 10100, name: 'SUP workflow scheme', defaultWorkflow: 'SUP: Service Request workflow' },
        issueTypes: [
          { id: '10001', name: 'Service Request', workflow: 'SUP: Service Request workflow' },
          { id: '10002', name: 'Incident', workflow: 'SUP: Incident workflow' },
        ],
        workflows: ['SUP: Service Request workflow', 'SUP: Incident workflow'],
      });
      expect(requestedUrls()).not.toContain(PROJECT_CONFIG_SCHEME);
    });

    it('falls back to the project settings page\'s resource when the public route refuses', async () => {
      routeRequests({
        [PUBLIC_SCHEME]: apiError(403, 'Forbidden'),
        [PROJECT]: project,
        [PROJECT_CONFIG_SCHEME]: {
          id: 10100, name: 'SUP workflow scheme', draftScheme: false, admin: false,
          mappings: [
            { name: 'SUP: Service Request workflow', displayName: 'SUP: Service Request workflow', default: true, issueTypes: [] },
            { name: 'SUP: Incident workflow', displayName: 'SUP: Incident workflow', default: false, issueTypes: ['10002'] },
          ],
          issueTypes: [{ id: '10001', name: 'Service Request', subTask: false }, { id: '10002', name: 'Incident', subTask: false }],
        },
      });

      const result = await setup().callJson('jira_getProjectWorkflowScheme', { projectKey: 'SUP' });

      expect(optionsFor(PROJECT_CONFIG_SCHEME)?.path).toEqual({ projectKey: 'SUP' });
      expect(result.data.workflowScheme).toEqual({ id: 10100, name: 'SUP workflow scheme', defaultWorkflow: 'SUP: Service Request workflow' });
      expect(result.data.issueTypes).toEqual([
        { id: '10001', name: 'Service Request', workflow: 'SUP: Service Request workflow' },
        { id: '10002', name: 'Incident', workflow: 'SUP: Incident workflow' },
      ]);
    });

    it('answers with the statuses each issue type uses, and says why, when both scheme routes refuse', async () => {
      routeRequests({
        [PUBLIC_SCHEME]: apiError(401, 'Unauthorized'),
        [PROJECT]: project,
        [PROJECT_CONFIG_SCHEME]: apiError(404, 'Not Found', { errorMessages: ['No project could be found with key \'SUP\'.'] }),
        [PROJECT_STATUSES]: projectIssueTypes,
      });

      const result = await setup().callJson('jira_getProjectWorkflowScheme', { projectKey: 'SUP' });

      expect(result.success).toBe(true);
      expect(result.data.workflowScheme).toBeNull();
      expect(result.data.note).toContain('needs a project administrator of SUP or a Jira administrator');
      expect(result.data.issueTypes[1]).toEqual({ id: '10002', name: 'Incident', subtask: false, statuses: ['Open', 'In Progress'] });
    });

    it('reports a project it cannot find instead of falling back', async () => {
      routeRequests({ [PUBLIC_SCHEME]: apiError(404, 'Not Found'), [PROJECT]: apiError(404, 'Not Found') });

      const result = await setup().callJson('jira_getProjectWorkflowScheme', { projectKey: 'NOPE' });

      expect(result.success).toBe(false);
      expect(result.error).toContain('404');
      expect(requestedUrls()).not.toContain(PROJECT_CONFIG_SCHEME);
    });
  });

  describe('jira_getWorkflow', () => {
    const node = (stepId: number, statusId: string, name: string, categoryId: number, colourName: string) =>
      ({ id: `S<${stepId}>`, stepId, statusId, name, description: '', initial: false, x: 10, y: 20, statusCategory: { id: categoryId, colourName } });
    const edge = (actionId: number, name: string, sourceId: string, targetId: string, extra: Record<string, unknown> = {}) => ({
      id: `A<${actionId}:${sourceId}:${targetId}>`, actionId, name, description: '', sourceId, targetId, initial: false,
      globalTransition: false, loopedTransition: false, screenId: 0, screenName: '', sourceAngle: 0, targetAngle: 0, transitionOptions: [], ...extra,
    });
    const layout = {
      isDraft: false,
      liveStepIds: [1, 3, 6],
      workflowPermissions: { administrator: true },
      layout: {
        statuses: [
          { id: 'I<1>', name: 'Create', initial: true, stepId: 1 },
          node(1, '1', 'Open', 2, 'blue-gray'),
          node(3, '3', 'In Progress', 4, 'yellow'),
          node(6, '6', 'Closed', 3, 'green'),
        ],
        transitions: [
          edge(1, 'Create', 'I<1>', 'S<1>', { id: 'IA<1:I<1>:S<1>>', initial: true }),
          edge(4, 'Start Progress', 'S<1>', 'S<3>'),
          edge(2, 'Close Issue', 'S<1>', 'S<6>', { screenId: 10001, screenName: 'Resolve Issue Screen' }),
          edge(2, 'Close Issue', 'S<3>', 'S<6>', { screenId: 10001, screenName: 'Resolve Issue Screen' }),
          edge(11, 'Reopen', 'S<1>', 'S<1>', { globalTransition: true }),
          edge(21, 'Add note', 'S<-1>', 'S<-1>', { globalTransition: true, loopedTransition: true }),
        ],
      },
    };

    it('lists the statuses with their categories, and each transition once with every status it leaves from', async () => {
      routeRequests({ [DESIGNER]: layout, [CATEGORIES]: [todo, inProgress, done] });

      const result = await setup().callJson('jira_getWorkflow', { workflowName: 'SUP: Incident workflow' });

      expect(optionsFor(DESIGNER)).toMatchObject({ method: 'GET', query: { name: 'SUP: Incident workflow', preferDraft: false } });
      expect(result.data.statuses).toEqual([
        { id: '1', name: 'Open', category: { key: 'new', name: 'To Do' } },
        { id: '3', name: 'In Progress', category: { key: 'indeterminate', name: 'In Progress' } },
        { id: '6', name: 'Closed', category: { key: 'done', name: 'Done' } },
      ]);
      expect(result.data.transitions).toEqual([
        { id: 1, name: 'Create', kind: 'initial', to: 'Open' },
        { id: 4, name: 'Start Progress', kind: 'normal', from: ['Open'], to: 'In Progress' },
        { id: 2, name: 'Close Issue', kind: 'normal', from: ['Open', 'In Progress'], to: 'Closed', screen: 'Resolve Issue Screen' },
        { id: 11, name: 'Reopen', kind: 'global', to: 'Open' },
        { id: 21, name: 'Add note', kind: 'looped' },
      ]);
      expect(result.data.draft).toBe(false);
    });

    it('reads a draft when asked, and keeps the designer\'s category id and colour when the category list fails', async () => {
      routeRequests({ [DESIGNER]: { ...layout, isDraft: true }, [CATEGORIES]: apiError(500, 'Server Error') });

      const result = await setup().callJson('jira_getWorkflow', { workflowName: 'SUP: Incident workflow', draft: true });

      expect(optionsFor(DESIGNER)?.query).toEqual({ name: 'SUP: Incident workflow', preferDraft: true });
      expect(result.data.draft).toBe(true);
      expect(result.data.statuses[0].category).toEqual({ id: 2, colour: 'blue-gray' });
      expect(result.data.note).toBeUndefined();
    });

    it('answers the published workflow, and says so, when asked for a draft the workflow doesn\'t have', async () => {
      routeRequests({ [DESIGNER]: layout, [CATEGORIES]: [todo, inProgress, done] });

      const result = await setup().callJson('jira_getWorkflow', { workflowName: 'SUP: Incident workflow', draft: true });

      expect(optionsFor(DESIGNER)?.query).not.toHaveProperty('draft');
      expect(result.data.draft).toBe(false);
      expect(result.data.note).toBe('The workflow has no draft, so this is the published workflow.');
    });

    it('explains the 400 the designer answers for an unknown workflow or one you may not read', async () => {
      routeRequests({ [DESIGNER]: apiError(400, 'Bad Request', 'You do not have permission to edit this workflow.'), [CATEGORIES]: [] });

      const result = await setup().callJson('jira_getWorkflow', { workflowName: 'Secret' });

      expect(result.success).toBe(false);
      expect(result.error).toContain('Jira didn\'t show workflow "Secret": You do not have permission to edit this workflow.');
      expect(result.error).toContain('needs a Jira administrator, or a project administrator');
    });

    it('says a Jira administrator is needed when the designer refuses outright', async () => {
      routeRequests({ [DESIGNER]: apiError(403, 'Forbidden'), [CATEGORIES]: [] });

      const result = await setup().callJson('jira_getWorkflow', { workflowName: 'jira' });

      expect(result.error).toContain('Jira refused to show workflow "jira" (403). Reading a workflow needs a Jira administrator');
    });
  });
});
