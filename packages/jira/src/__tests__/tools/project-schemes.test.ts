import { createRecordingRegistrar } from '@mcp-dc/common';
import { registerProjectSchemeTools } from '../../tools/project-schemes.js';
import { apiError, requests, routeRequests } from './request-routes.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

function setup() {
  const recorder = createRecordingRegistrar();
  registerProjectSchemeTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const PROJECT = '/api/2/project/ACS';
const scheme = (id: number, name: string, description = '') => ({ self: `https://jira/rest/api/2/scheme/${id}`, expand: 'all', id, name, description });

const DEFAULT_PERMISSIONS = scheme(10000, 'Default Permission Scheme');
const RESTRICTED = scheme(10010, 'Restricted Permissions', 'Only the team');
const QUIET = scheme(10020, 'Quiet');
const CONFIDENTIAL = scheme(10100, 'Confidential', 'Security levels for HR');
const DEFAULT_PRIORITIES = scheme(1, 'Default priority scheme');
const SUPPORT_PRIORITIES = scheme(2, 'Support priorities');
const WORKFLOWS = { ...scheme(10200, 'ACS Workflow Scheme'), defaultWorkflow: 'jira', issueTypeMappings: { 10001: 'ACS Task Workflow' } };

const NOT_FOUND = apiError(404, 'Not Found');

const projectRoutes = (permission: unknown, notification: unknown, security: unknown, priority: unknown) => ({
  [`GET ${PROJECT}/permissionscheme`]: permission,
  [`GET ${PROJECT}/notificationscheme`]: notification,
  [`GET ${PROJECT}/issuesecuritylevelscheme`]: security,
  [`GET ${PROJECT}/priorityscheme`]: priority,
  [`GET ${PROJECT}/workflowscheme`]: WORKFLOWS,
});

const LISTS = {
  'GET /api/2/permissionscheme': { permissionSchemes: [DEFAULT_PERMISSIONS, RESTRICTED] },
  'GET /api/2/notificationscheme?maxResults=1000': { startAt: 0, maxResults: 1000, total: 1, values: [QUIET] },
  'GET /api/2/issuesecurityschemes': { issueSecuritySchemes: [CONFIDENTIAL] },
  'GET /api/2/priorityschemes?maxResults=1000': { startAt: 0, total: 2, schemes: [DEFAULT_PRIORITIES, SUPPORT_PRIORITIES] },
};

const writes = () => requests().filter((options) => options.method !== 'GET');

describe('jira project scheme tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('reads every scheme a project uses, null where Jira answers 404 for none', async () => {
    routeRequests(projectRoutes(DEFAULT_PERMISSIONS, NOT_FOUND, NOT_FOUND, DEFAULT_PRIORITIES));

    const result = await setup().callJson('jira_getProjectSchemes', { projectKey: 'ACS' });

    expect(result.data).toEqual({
      project: 'ACS',
      permissionScheme: { id: 10000, name: 'Default Permission Scheme' },
      notificationScheme: null,
      issueSecurityScheme: null,
      priorityScheme: { id: 1, name: 'Default priority scheme' },
      workflowScheme: { id: 10200, name: 'ACS Workflow Scheme', defaultWorkflow: 'jira', issueTypeWorkflows: { 10001: 'ACS Task Workflow' } },
      more: 'The issue type screen scheme and field configuration scheme: jira_getProjectScreenAndFieldSchemes (elevated).',
    });
  });

  it('explains an unknown project and a refusal to read', async () => {
    routeRequests({ ...projectRoutes(NOT_FOUND, NOT_FOUND, NOT_FOUND, NOT_FOUND), [`GET ${PROJECT}/workflowscheme`]: NOT_FOUND });
    const unknown = await setup().callJson('jira_getProjectSchemes', { projectKey: 'ACS' });
    expect(unknown.error).toContain('Jira has no project "ACS" (404), or you may not see it.');

    routeRequests(projectRoutes(apiError(403, 'Forbidden'), QUIET, CONFIDENTIAL, DEFAULT_PRIORITIES));
    const refused = await setup().callJson('jira_getProjectSchemes', { projectKey: 'ACS' });
    expect(refused.error).toContain('Jira refused to read the permission scheme of ACS (403). Choosing a project\'s schemes needs a Jira administrator.');
  });

  it('chooses schemes by id or name, the priority scheme through its own resource, and reads them back', async () => {
    routeRequests({
      ...LISTS,
      ...projectRoutes(RESTRICTED, QUIET, CONFIDENTIAL, SUPPORT_PRIORITIES),
      [`PUT ${PROJECT}`]: {},
      [`PUT ${PROJECT}/priorityscheme`]: {},
    });

    const result = await setup().callJson('jira_setProjectSchemes', {
      projectKey: 'ACS', permissionScheme: 'restricted permissions', notificationScheme: 10020, issueSecurityScheme: '10100', priorityScheme: 'Support priorities',
    });

    expect(writes()).toEqual([
      expect.objectContaining({
        url: PROJECT, mediaType: 'application/json', headers: { 'X-Atlassian-Token': 'no-check' },
        body: { permissionScheme: 10010, notificationScheme: 10020, issueSecurityScheme: 10100 },
      }),
      expect.objectContaining({ url: `${PROJECT}/priorityscheme`, body: { id: 2 } }),
    ]);
    expect(result.data).toMatchObject({
      done: true, project: 'ACS',
      permissionScheme: { id: 10010, name: 'Restricted Permissions' }, notificationScheme: { id: 10020, name: 'Quiet' },
      issueSecurityScheme: { id: 10100, name: 'Confidential' }, priorityScheme: { id: 2, name: 'Support priorities' },
    });
  });

  it('changes only the priority scheme when only it is given', async () => {
    routeRequests({ ...LISTS, ...projectRoutes(DEFAULT_PERMISSIONS, QUIET, NOT_FOUND, SUPPORT_PRIORITIES), [`PUT ${PROJECT}/priorityscheme`]: {} });

    await setup().callJson('jira_setProjectSchemes', { projectKey: 'ACS', priorityScheme: 2 });

    expect(writes()).toEqual([expect.objectContaining({ method: 'PUT', url: `${PROJECT}/priorityscheme`, body: { id: 2 } })]);
  });

  it('refuses an unknown scheme or no scheme at all before changing anything, and passes on Jira\'s refusal', async () => {
    routeRequests({ ...LISTS, ...projectRoutes(DEFAULT_PERMISSIONS, QUIET, NOT_FOUND, DEFAULT_PRIORITIES), [`PUT ${PROJECT}`]: {} });
    const recorder = setup();

    const unknown = await recorder.callJson('jira_setProjectSchemes', { projectKey: 'ACS', permissionScheme: 'Nope' });
    expect(unknown.error).toContain('Jira has no permission scheme "Nope". Its permission schemes: Default Permission Scheme (10000), Restricted Permissions (10010).');
    const none = await recorder.callJson('jira_setProjectSchemes', { projectKey: 'ACS' });
    expect(none.error).toContain('Give at least one scheme to choose');
    expect(writes()).toEqual([]);

    routeRequests({
      ...LISTS, [`PUT ${PROJECT}`]: apiError(400, 'Bad Request', { errors: { issueSecurityScheme: 'Issues hold security levels the new scheme lacks.' } }),
    });
    const refused = await recorder.callJson('jira_setProjectSchemes', { projectKey: 'ACS', issueSecurityScheme: 'Confidential' });
    expect(refused.error).toContain('Jira didn\'t change the schemes of ACS: Issues hold security levels the new scheme lacks. Nothing was changed.');
  });

  it('says the other schemes already changed when Jira then refuses the priority scheme', async () => {
    routeRequests({
      ...LISTS, [`PUT ${PROJECT}`]: {}, [`PUT ${PROJECT}/priorityscheme`]: apiError(400, 'Bad Request', { errorMessages: ['The priority scheme is not valid.'] }),
    });

    const result = await setup().callJson('jira_setProjectSchemes', { projectKey: 'ACS', permissionScheme: 'Restricted Permissions', priorityScheme: 'Support priorities' });

    expect(result.error).toContain('The permission scheme change went through before it.');
    expect(result.error).not.toContain('Nothing was changed');
  });
});
