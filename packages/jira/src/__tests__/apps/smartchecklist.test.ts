import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { SMART_CHECKLIST_CATALOG } from '../../apps/smartchecklist/catalog.js';
import { registerSmartChecklistReadTools } from '../../apps/smartchecklist/read-tools.js';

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

const PUBLIC = '/railsware/1.0';
const PANEL = '/railsware/1.internal';
const PROJECT = 'GET /api/2/project/{projectIdOrKey}';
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
const apiError = (status: number, body: unknown = '') => Object.assign(new Error(String(status)), { status, body });

function setup() {
  const recorder = createRecordingRegistrar();
  registerSmartChecklistReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const DONE = { id: 3, name: 'Done', statusState: 'CHECKED', color: 'GREEN', default: false, global: true };
const TODO = { id: 1, name: 'To do', statusState: 'UNCHECKED', color: 'GRAY', default: true, global: true };
const SKIPPED = { id: 4, name: 'Skipped', statusState: 'DISABLED', color: 'GRAY', default: false, global: true };
const item = (id: number, label: string, status: unknown, extra: Record<string, unknown> = {}) =>
  ({ id, checklistId: 7, label, value: `- ${label}`, rank: id, status, type: 'ITEM', level: 0, mandatory: false, assignees: [], quotes: [], ...extra });

describe('Smart Checklists tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(SMART_CHECKLIST_CATALOG.tools).sort());
    expect(Object.values(SMART_CHECKLIST_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(SMART_CHECKLIST_CATALOG.toolsets.smartchecklist_checklists.default).toBe(false);
  });

  it('reads every checklist of an issue from the panel API, with item states and progress', async () => {
    routeRequests({
      [`GET ${PANEL}/checklist`]: [
        {
          id: 7, issueId: 10010, tab: { id: 1, name: 'Definition of done' },
          items: [
            item(1, 'Acceptance', TODO, { type: 'HEADING' }),
            item(2, 'Unit tests pass', DONE, { mandatory: true, assignees: [{ id: 1, userName: 'anna', displayName: 'Anna Berg' }] }),
            item(3, 'Docs updated', TODO, { mandatory: true, level: 1, quotes: [{ id: 9, value: 'README and changelog' }] }),
            item(4, 'Load test', SKIPPED),
          ],
        },
        { id: 8, issueId: 10010, tab: { id: 2, name: 'Release' }, items: [] },
      ],
    });

    const { data } = await setup().callJson('smartchecklist_getChecklists', { issueKey: 'PROJ-12' });

    expect(sent(`${PANEL}/checklist`)[0].query).toEqual({ issueKey: 'PROJ-12' });
    expect(data.checklists).toHaveLength(1);
    expect(data.checklists[0]).toMatchObject({ id: 7, tab: 'Definition of done', progress: { items: 3, resolved: 2, open: 1, openMandatory: 1 } });
    expect(data.checklists[0].items).toEqual([
      { id: 1, text: 'Acceptance', type: 'heading', status: 'To do', state: 'unchecked' },
      { id: 2, text: 'Unit tests pass', status: 'Done', state: 'checked', mandatory: true, assignees: ['Anna Berg'] },
      { id: 3, text: 'Docs updated', level: 1, status: 'To do', state: 'unchecked', mandatory: true, notes: ['README and changelog'] },
      { id: 4, text: 'Load test', status: 'Skipped', state: 'crossed out' },
    ]);
  });

  it('explains Smart Checklists\' refusal, which comes as a 400', async () => {
    routeRequests({ [`GET ${PANEL}/checklist`]: apiError(400, 'You don\'t have permissions to do this action.') });

    const result = await setup().callJson('smartchecklist_getChecklists', { issueKey: 'PROJ-12' });

    expect(result.success).toBe(false);
    expect(JSON.stringify(result)).toContain('Smart Checklists refused this');
  });

  it('says an unknown issue was not found', async () => {
    routeRequests({ [`GET ${PANEL}/checklist`]: apiError(404, 'Issue does not exist.') });

    const result = await setup().callJson('smartchecklist_getChecklists', { issueKey: 'PROJ-404' });

    expect(JSON.stringify(result)).toContain('Issue PROJ-404 was not found (404)');
  });

  it('reads history newest first, after checking the issue in Jira, and cuts it to the limit', async () => {
    const event = (id: number, category: string) => ({
      id, category, createdAt: 1764500000000 - id, performerName: 'Anna Berg',
      from: [{ checked: false, status: 'To do', text: '- Unit tests pass', title: 'Unit tests pass', mandatory: true }],
      to: [{ checked: true, status: 'Done', text: '- Unit tests pass', title: 'Unit tests pass', mandatory: true }],
    });
    routeRequests({ [ISSUE]: { id: '10010', key: 'PROJ-12' }, [`GET ${PUBLIC}/history`]: [event(1, 'STATUS_CHANGED'), event(2, 'ITEM_CREATED')] });

    const { data } = await setup().callJson('smartchecklist_getHistory', { issueKey: 'PROJ-12', limit: 1 });

    expect(sent('/api/2/issue/{issueIdOrKey}')[0].path).toEqual({ issueIdOrKey: 'PROJ-12' });
    expect(sent(`${PUBLIC}/history`)[0].query).toEqual({ issueKey: 'PROJ-12' });
    expect(data).toMatchObject({ issueKey: 'PROJ-12', total: 2, more: true });
    expect(data.changes).toEqual([{
      at: new Date(1764499999999).toISOString(), by: 'Anna Berg', kind: 'status changed',
      before: [{ text: 'Unit tests pass', status: 'To do', checked: false, mandatory: true }],
      after: [{ text: 'Unit tests pass', status: 'Done', checked: true, mandatory: true }],
    }]);
  });

  it('never reads history for an issue Jira won\'t show the user', async () => {
    routeRequests({ [ISSUE]: apiError(404) });

    const result = await setup().callJson('smartchecklist_getHistory', { issueKey: 'PROJ-12' });

    expect(result.success).toBe(false);
    expect(sent(`${PUBLIC}/history`)).toEqual([]);
  });

  it('lists the items assigned to you, with their HTML read as text', async () => {
    routeRequests({
      [PROJECT]: { id: '10200', key: 'PROJ' },
      [`GET ${PUBLIC}/gadget`]: {
        totalPages: 2,
        issues: [{
          issueKey: 'PROJ-12', issueSummary: 'Login page', status: { name: 'In Progress' },
          items: [item(2, '<p>Check <b>SSO</b> &amp; MFA</p>', TODO, { assignees: [{ userName: 'anna', displayName: 'Anna Berg' }] })],
        }],
      },
    });

    const { data } = await setup().callJson('smartchecklist_getAssignedItems', { projectKeys: ['PROJ'], perPage: 10 });

    expect(sent(`${PUBLIC}/gadget`)[0].query).toEqual({ user: 'currentUser', page: 1, num: 10, projects: '10200' });
    expect(data).toMatchObject({ username: 'you', page: 1, totalPages: 2 });
    expect(data.issues[0]).toEqual({
      issueKey: 'PROJ-12', summary: 'Login page', status: 'In Progress',
      items: [{ id: 2, text: 'Check SSO & MFA', status: 'To do', state: 'unchecked', assignees: ['Anna Berg'] }],
    });
  });

  it('lists the statuses of an issue or a project, and needs exactly one of them', async () => {
    routeRequests({ [PROJECT]: { id: '10200', key: 'PROJ' }, [`GET ${PUBLIC}/status`]: [TODO, DONE, SKIPPED] });

    const { data } = await setup().callJson('smartchecklist_getStatuses', { projectKey: 'PROJ' });

    expect(sent(`${PUBLIC}/status`)[0].query).toEqual({ projectId: '10200' });
    expect(data.statuses).toEqual([
      { id: 1, name: 'To do', state: 'unchecked', color: 'gray', default: true, global: true },
      { id: 3, name: 'Done', state: 'checked', color: 'green', global: true },
      { id: 4, name: 'Skipped', state: 'crossed out', color: 'gray', global: true },
    ]);
    expect(await setup().callJson('smartchecklist_getStatuses', {})).toEqual({ success: false, error: 'Give issueKey or projectKey, not both.' });
  });

  it('lists a project\'s templates or the global ones, with their items', async () => {
    routeRequests({
      [PROJECT]: { id: '10200', key: 'PROJ' },
      [`GET ${PUBLIC}/template/project/{projectId}`]: {
        totalPages: 1,
        templates: [{
          id: 5, name: 'Release checklist', enabled: true, usageCount: 12,
          items: [{ id: 1, kind: 'header', value: 'Before release', position: 1 }, { id: 2, kind: 'item', value: 'Tag the build', mandatory: true, position: 2 }],
        }],
      },
    });

    const { data } = await setup().callJson('smartchecklist_getTemplates', { projectKey: 'PROJ', scope: 'global' });

    expect(sent(`${PUBLIC}/template/project/{projectId}`)[0]).toMatchObject({ path: { projectId: '10200' }, query: { page: 1, global: true } });
    expect(data.templates).toEqual([{
      id: 5, name: 'Release checklist', enabled: true, usageCount: 12, itemCount: 2,
      items: [{ id: 1, text: 'Before release', type: 'header' }, { id: 2, text: 'Tag the build', mandatory: true }],
    }]);
  });

  it('asks for project templates by default', async () => {
    routeRequests({ [PROJECT]: { id: '10200', key: 'PROJ' }, [`GET ${PUBLIC}/template/project/{projectId}`]: { totalPages: 0, templates: [] } });

    await setup().callJson('smartchecklist_getTemplates', { projectKey: 'PROJ' });

    expect(sent(`${PUBLIC}/template/project/{projectId}`)[0].query).toEqual({ page: 1, global: false });
  });
});
