import { createRecordingRegistrar } from '@mcp-dc/common';
import { registerFieldAdminTools } from '../../tools/field-admin.js';
import { apiError, inTurn, requests, routeRequests } from './request-routes.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

function setup() {
  const recorder = createRecordingRegistrar();
  registerFieldAdminTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const CONTEXT_URL = '/internal/2/field/customfield_10200/context';
const CONTEXTS = `GET ${CONTEXT_URL}`;
const CREATE = `POST ${CONTEXT_URL}`;
const UPDATE = `PUT ${CONTEXT_URL}/10301`;
const DELETE = `DELETE ${CONTEXT_URL}/10301`;
const ISSUE_TYPES = 'GET /api/2/issuetype';

const SUP = { id: '10000', key: 'SUP', name: 'Support' };
const OPS = { id: '10001', key: 'OPS', name: 'Operations' };
const TYPES = [{ id: '10001', name: 'Task' }, { id: '10002', name: 'Incident' }, { id: '10003', name: 'Service Request' }];
const PROJECTS = { 'GET /api/2/project/SUP': SUP, 'GET /api/2/project/OPS': OPS, 'GET /api/2/project/10000': SUP, [ISSUE_TYPES]: TYPES };

const field = { id: 'customfield_10200', name: 'Severity' };
const globalContext = {
  id: 10300, name: 'Default Configuration Scheme for Severity', description: '', field, allProjects: true, projects: [], allIssueTypes: true, issueTypes: [],
};
const supportContext = {
  ...globalContext, id: 10301, name: 'Support', description: 'For the service desk', allProjects: false, projects: [{ ...SUP, avatarUrls: {} }],
  allIssueTypes: false, issueTypes: [{ id: '10002', name: 'Incident', iconUrl: '/x' }],
};

const sentBody = (method: string) => requests().find((options) => options.method === method)?.body;
const writes = () => requests().filter((options) => options.method !== 'GET');

const SELECTED_PROJECTS = apiError(400, 'Bad Request', { errorMessages: ['Could not configure the context for selected projects.'] });

describe('jira field administration tools: adding, changing and deleting custom field contexts', () => {
  beforeEach(() => jest.resetAllMocks());

  it('adds a context with project keys and issue type names resolved to Jira\'s ids', async () => {
    const created = { ...supportContext, id: 10302, name: 'Ops and support', projects: [SUP, OPS], issueTypes: [TYPES[1], TYPES[2]] };
    routeRequests({ ...PROJECTS, [CREATE]: created });

    const result = await setup().callJson('jira_createCustomFieldContext', {
      customFieldId: '10200', name: 'Ops and support', projects: ['SUP', 'OPS'], issueTypes: ['incident', '10003'],
    });

    expect(writes()).toEqual([expect.objectContaining({
      url: CONTEXT_URL, mediaType: 'application/json', headers: { 'X-Atlassian-Token': 'no-check' },
      body: {
        name: 'Ops and support', description: '', allProjects: false, projects: [{ id: 10000 }, { id: 10001 }],
        allIssueTypes: false, issueTypes: [{ id: '10002' }, { id: '10003' }],
      },
    })]);
    expect(result.data).toEqual({
      done: true, fieldId: 'customfield_10200',
      context: {
        id: 10302, name: 'Ops and support', description: 'For the service desk',
        projects: [{ id: '10000', key: 'SUP', name: 'Support' }, { id: '10001', key: 'OPS', name: 'Operations' }],
        issueTypes: [{ id: '10002', name: 'Incident' }, { id: '10003', name: 'Service Request' }],
      },
      next: 'The new context has no options yet: add them with jira_setCustomFieldOptions or jira_replaceCustomFieldOptions.',
    });
  });

  it('adds a context for every project and issue type when they are left out', async () => {
    routeRequests({ ...PROJECTS, [CREATE]: { ...globalContext, id: 10302, name: 'Everywhere' } });

    await setup().callJson('jira_createCustomFieldContext', { customFieldId: 'customfield_10200', name: 'Everywhere', description: 'All of them' });

    expect(sentBody('POST')).toEqual({ name: 'Everywhere', description: 'All of them', allProjects: true, projects: [], allIssueTypes: true, issueTypes: [] });
  });

  it('refuses an unknown project or issue type before sending anything', async () => {
    routeRequests({ ...PROJECTS, 'GET /api/2/project/NOPE': apiError(404, 'Not Found') });
    const recorder = setup();

    const project = await recorder.callJson('jira_createCustomFieldContext', { customFieldId: '10200', name: 'X', projects: ['NOPE'] });
    expect(project.error).toContain('Jira has no project "NOPE", or you may not see it.');

    const type = await recorder.callJson('jira_createCustomFieldContext', { customFieldId: '10200', name: 'X', issueTypes: ['Bug'] });
    expect(type.error).toContain('Jira has no issue type "Bug". Its issue types: Task, Incident, Service Request.');
    expect(writes()).toEqual([]);
  });

  it('renames a context and sends the rest of it as it was, as Jira refuses a partial change', async () => {
    const renamed = { ...supportContext, name: 'Support desk' };
    routeRequests({ ...PROJECTS, [CONTEXTS]: inTurn([globalContext, supportContext], [globalContext, renamed]), [UPDATE]: undefined });

    const result = await setup().callJson('jira_updateCustomFieldContext', { customFieldId: '10200', contextId: 10301, name: 'Support desk' });

    expect(writes()).toEqual([expect.objectContaining({
      method: 'PUT', url: `${CONTEXT_URL}/10301`, headers: { 'X-Atlassian-Token': 'no-check' },
      body: {
        name: 'Support desk', description: 'For the service desk', allProjects: false, projects: [{ id: 10000 }],
        allIssueTypes: false, issueTypes: [{ id: '10002' }],
      },
    })]);
    expect(result.data).toMatchObject({ done: true, fieldId: 'customfield_10200', context: { id: 10301, name: 'Support desk' } });
  });

  it('changes only the scope given: an empty project list means every project', async () => {
    routeRequests({ ...PROJECTS, [CONTEXTS]: [globalContext, supportContext], [UPDATE]: undefined, [`PUT ${CONTEXT_URL}/10300`]: undefined });
    const recorder = setup();

    await recorder.callJson('jira_updateCustomFieldContext', { customFieldId: '10200', contextId: 10301, projects: [], issueTypes: ['Task'], description: '' });
    expect(sentBody('PUT')).toEqual({ name: 'Support', description: '', allProjects: true, projects: [], allIssueTypes: false, issueTypes: [{ id: '10001' }] });

    jest.resetAllMocks();
    routeRequests({ ...PROJECTS, [CONTEXTS]: [globalContext, supportContext], [`PUT ${CONTEXT_URL}/10300`]: undefined });
    await recorder.callJson('jira_updateCustomFieldContext', { customFieldId: '10200', contextId: 10300, description: 'Fallback' });
    expect(sentBody('PUT')).toEqual({
      name: 'Default Configuration Scheme for Severity', description: 'Fallback', allProjects: true, projects: [], allIssueTypes: true, issueTypes: [],
    });
  });

  it('passes on Jira\'s refusal of a project that is already in another context, saying why', async () => {
    routeRequests({ ...PROJECTS, [CONTEXTS]: [globalContext, supportContext], [CREATE]: SELECTED_PROJECTS, [UPDATE]: SELECTED_PROJECTS });
    const recorder = setup();
    const why = 'Could not configure the context for selected projects. A project can be in only one context of a field: '
      + 'change or delete the context it is in now. Nothing was changed.';

    const create = await recorder.callJson('jira_createCustomFieldContext', { customFieldId: '10200', name: 'Again', projects: ['SUP'] });
    expect(create.error).toContain(`Jira didn't add a context of customfield_10200: ${why}`);

    const update = await recorder.callJson('jira_updateCustomFieldContext', { customFieldId: '10200', contextId: 10301, projects: ['SUP'] });
    expect(update.error).toContain(`Jira didn't change context 10301 of customfield_10200: ${why}`);
  });

  it('deletes a context and answers with what it was; an unknown one is refused before deleting', async () => {
    routeRequests({ ...PROJECTS, [CONTEXTS]: [globalContext, supportContext], [DELETE]: undefined });
    const recorder = setup();

    const result = await recorder.callJson('jira_deleteCustomFieldContext', { customFieldId: '10200', contextId: 10301 });
    expect(writes()).toEqual([expect.objectContaining({ method: 'DELETE', url: `${CONTEXT_URL}/10301`, headers: { 'X-Atlassian-Token': 'no-check' } })]);
    expect(result.data).toEqual({
      done: true, fieldId: 'customfield_10200',
      deleted: { id: 10301, name: 'Support', description: 'For the service desk', projects: [{ id: '10000', key: 'SUP', name: 'Support' }], issueTypes: [{ id: '10002', name: 'Incident' }] },
    });

    jest.resetAllMocks();
    routeRequests({ [CONTEXTS]: [globalContext, supportContext] });
    const unknown = await recorder.callJson('jira_deleteCustomFieldContext', { customFieldId: '10200', contextId: 999 });
    expect(unknown.error).toContain('customfield_10200 has no context 999. Its contexts: 10300 (Default Configuration Scheme for Severity), 10301 (Support).');
    expect(writes()).toEqual([]);
  });

  it('explains a refusal to delete', async () => {
    routeRequests({ [CONTEXTS]: [supportContext], [DELETE]: apiError(403, 'Forbidden') });

    const result = await setup().callJson('jira_deleteCustomFieldContext', { customFieldId: '10200', contextId: 10301 });

    expect(result.error).toContain('Jira refused to delete context 10301 of customfield_10200 (403). Custom field contexts need a Jira administrator.');
  });
});
