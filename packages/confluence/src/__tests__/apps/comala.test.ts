import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../confluence-client/core/request.js';
import { COMALA_CATALOG } from '../../apps/comala/catalog.js';
import { documentCql } from '../../apps/comala/operations.js';
import { registerComalaReadTools } from '../../apps/comala/read-tools.js';

jest.mock('../../confluence-client/core/request.js', () => ({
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

const V1 = '/rest/cw/1';
const V2 = '/rest/cw/2';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    if (!(options.url in routes)) throw new Error(`Unexpected request to ${options.url}`);
    const response = routes[options.url];
    if (response instanceof Error) throw response;
    return response;
  });
}

const sentTo = (url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.url === url);
const failure = (status: number, statusText: string) => Object.assign(new Error(statusText), { status, statusText });

function setup() {
  const recorder = createRecordingRegistrar();
  registerComalaReadTools(recorder.registrar, { instanceType: 'Confluence Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const at = (iso: string) => Date.parse(iso);
const anna = { userName: 'anna', displayName: 'Anna Smith', profilePicture: { path: '/x.png' }, userKeyProperty: 'k1' };

describe('Comala document search CQL', () => {
  it('asks for pages with a workflow unless a workflow filter narrows it, quotes values and keeps ORDER BY last', () => {
    expect(documentCql({})).toBe('awphasworkflow = "true"');
    expect(documentCql({ spaceKey: 'ENG', cql: 'lastmodified > now("-7d") order by title' }))
      .toBe('awphasworkflow = "true" AND space = "ENG" AND (lastmodified > now("-7d")) order by title');
    expect(documentCql({ state: 'In "Review"', workflowName: 'Doc\\Approval', approvalAssignee: 'currentUser()' }))
      .toBe('state = "In \\"Review\\"" AND workflowname = "Doc\\\\Approval" AND approvalassignee = currentUser()');
    expect(documentCql({ approvalAssignee: 'bob', cql: 'ORDER BY lastmodified desc' }))
      .toBe('approvalassignee = "bob" ORDER BY lastmodified desc');
  });
});

describe('Comala tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(COMALA_CATALOG.tools).sort());
    expect(Object.values(COMALA_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(Object.values(COMALA_CATALOG.toolsets).every((toolset) => !toolset.default)).toBe(true);
  });

  it('searches the document report by CQL, never sending a report macro to save view options into, and trims each row', async () => {
    routeRequests({
      [`${V2}/report/search`]: {
        start: 0, limit: 25, size: 1, totalSize: 7,
        workflowsReportList: [{
          workflowName: 'Document Approval', currentState: 'In Review', currentStateColour: '#ffab00', currentStateStart: at('2026-11-20T10:00:00Z'),
          currentStateStartedBy: 'anna', currentStateStartedByInfo: anna, isFinal: 'false', pendingApprovals: ['Review'], approvedApprovals: [], rejectedApprovals: [],
          pendingApprovers: [{ userName: 'bob', displayName: 'Bob Jones' }], dueDate: at('2026-12-01T00:00:00Z'), lastFinalVersionNumber: '3', lastFinalVersionDate: at('2026-10-02T00:00:00Z'),
          contentData: { id: 123, title: 'Policy', type: 'page', url: '/x', iconCssClass: 'icon', spaceKey: 'ENG', spaceTitle: 'Engineering', updated: at('2026-11-21T00:00:00Z') },
          readAck: { readAckStatus: 'pending', pendingUsers: 4, ackUsers: 2, readAckDueDate: null },
          taskReportData: { pendingTasks: [{ id: 1 }], completedTasks: [] },
        }],
      },
    });
    const tools = setup();

    const result = await tools.callJson('comala_searchDocuments', { spaceKey: 'ENG', state: 'In Review', limit: 10, start: 20 });
    await tools.callJson('comala_searchDocuments', {});

    expect(sentTo(`${V2}/report/search`).map((options) => [options.method, options.query])).toEqual([
      ['GET', { cql: 'space = "ENG" AND state = "In Review"', start: 20, limit: 10 }],
      ['GET', { cql: 'awphasworkflow = "true"', start: 0, limit: 25 }],
    ]);
    expect(result.data).toEqual({
      cql: 'space = "ENG" AND state = "In Review"',
      start: 20,
      total: 7,
      documents: [{
        pageId: 123, title: 'Policy', type: 'page', spaceKey: 'ENG', workflow: 'Document Approval', state: 'In Review', final: false,
        since: '2026-11-20T10:00:00.000Z', changedBy: 'Anna Smith (anna)', dueDate: '2026-12-01T00:00:00.000Z',
        approvals: { pending: ['Review'] }, pendingApprovers: ['Bob Jones (bob)'], lastApproved: { version: '3', on: '2026-10-02T00:00:00.000Z' },
        tasks: { pending: 1 }, readConfirmations: { status: 'pending', confirmed: 2, pending: 4 }, lastUpdated: '2026-11-21T00:00:00.000Z',
      }],
    });
  });

  it('reads a page\'s workflow with every approver\'s vote, its tasks, parameters, next actions and the workflow\'s states', async () => {
    routeRequests({
      [`${V1}/content/{id}/status`]: {
        workflowName: 'Document Approval',
        state: { name: 'In Review', nameTranslation: 'In Review', description: '<p>Being <b>reviewed</b></p>', initial: false, final: false, dueDate: at('2026-12-01T00:00:00Z'), colour: '#ffab00',
          transitions: { approved: { state: 'Published' }, rejected: { state: 'Draft', parameters: [] }, select: [{ state: 'Archived' }] } },
        publishedState: { name: 'Published', final: true },
        approvals: [{ name: 'Review', minimumRequiredApprovers: 2, isOneApproverOnly: false, filterUsers: [], approvers: [
          { user: { name: 'anna', fullName: 'Anna Smith', pictureUrl: '/a.png' }, approved: true, rejected: false, comment: 'Fine' },
          { user: { name: 'bob', fullName: 'Bob Jones' }, approved: false, rejected: false },
        ] }],
        states: [{ name: 'Draft', transitions: { submit: { state: 'In Review' } } }, { name: 'Published', final: true, approvals: [] }],
        actions: [
          { type: 'approval', actions: ['approve', 'reject'], name: 'Review', requiresComment: true, involvedUsers: [] },
          { type: 'parameters', inputFields: [{ id: 'owner', name: 'owner', value: 'anna', type: 'USER', description: 'Who owns it' }] },
        ],
        tasks: [{ id: '9', name: 'Proofread', assignee: { name: 'bob', fullName: 'Bob Jones' }, dueDate: at('2026-11-30T00:00:00Z'), completed: false }],
        messages: [{ type: 'info', html: '<b>x</b>' }],
        displayProgressTracker: true,
      },
    });

    const result = await setup().callJson('comala_getDocumentStatus', { pageId: '123' });

    expect(sentTo(`${V1}/content/{id}/status`)[0]).toMatchObject({ method: 'GET', path: { id: '123' }, query: { expand: 'state,states,approvals,actions,tasks' } });
    expect(result.data).toEqual({
      pageId: '123',
      workflow: 'Document Approval',
      state: { name: 'In Review', description: 'Being reviewed', final: false, dueDate: '2026-12-01T00:00:00.000Z', transitions: { approved: 'Published', rejected: 'Draft', select: ['Archived'] } },
      publishedState: 'Published',
      approvals: [{ name: 'Review', minimumApprovers: 2, approvers: [
        { user: 'Anna Smith (anna)', vote: 'approved', comment: 'Fine' },
        { user: 'Bob Jones (bob)', vote: 'pending' },
      ] }],
      tasks: [{ id: '9', name: 'Proofread', assignee: 'Bob Jones (bob)', dueDate: '2026-11-30T00:00:00.000Z', completed: false }],
      parameters: [{ name: 'owner', type: 'USER', value: 'anna', description: 'Who owns it' }],
      availableActions: [{ type: 'approval', actions: ['approve', 'reject'], approval: 'Review', requiresComment: true }],
      states: [{ name: 'Draft', transitions: { submit: 'In Review' } }, { name: 'Published', final: true }],
    });
  });

  it('says so when a page has no workflow, which Comala answers with no content', async () => {
    routeRequests({ [`${V1}/content/{id}/status`]: undefined });

    const result = await setup().callJson('comala_getDocumentStatus', { pageId: '5' });

    expect(result.data).toEqual({ pageId: '5', workflow: null, note: 'This page has no Comala workflow, or you may not see it.' });
  });

  it('reads a page\'s or a space\'s workflow history with the filters Comala takes, newest first unless asked', async () => {
    const activity = {
      hasMoreResults: true,
      activities: [{
        moment: at('2026-11-20T10:00:00Z'),
        target: { targetId: 123, targetVersionId: 456, targetVersion: 4, spaceKey: 'ENG', attachmentList: [] },
        action: {
          actionType: { type: 'approval', subtype: 'approved' },
          actors: [{ id: 'k1', name: 'anna', displayName: 'Anna Smith', profilePicPath: '/a.png' }],
          actionDetails: [{ type: 'approvalName', value: 'Review', key: 'x', participants: [{ name: 'bob', displayName: 'Bob Jones' }] }],
        },
      }],
    };
    routeRequests({ [`${V2}/documentactivity/pages`]: activity, [`${V2}/documentactivity/spaces`]: { hasMoreResults: false, activities: [] } });
    const tools = setup();

    const page = await tools.callJson('comala_getDocumentActivity', { pageId: '123', from: '2026-11-01', states: ['In Review'], limit: 5 });
    const space = await tools.callJson('comala_getDocumentActivity', { spaceKey: 'ENG', to: '2026-11-30T00:00:00Z', order: 'oldest', start: 10 });
    const neither = await tools.callJson('comala_getDocumentActivity', {});

    expect(sentTo(`${V2}/documentactivity/pages`)[0]).toMatchObject({ method: 'POST', body: {
      filters: { scope: { pageIds: [123] }, fromDate: at('2026-11-01T00:00:00Z'), stateNames: ['In Review'] }, sorting: 'desc', offset: 0, limit: 5,
    } });
    expect(sentTo(`${V2}/documentactivity/spaces`)[0].body).toEqual({
      filters: { scope: { spaceKeys: ['ENG'] }, toDate: at('2026-11-30T00:00:00Z') }, sorting: 'asc', offset: 10, limit: 25,
    });
    expect(page.data).toEqual({ pageId: '123', hasMore: true, activities: [{
      at: '2026-11-20T10:00:00.000Z', type: 'approval', subtype: 'approved', by: ['Anna Smith (anna)'], pageId: 123, version: 4,
      details: [{ type: 'approvalName', value: 'Review', people: ['Bob Jones (bob)'] }],
    }] });
    expect(space.data).toEqual({ spaceKey: 'ENG', hasMore: false, activities: [] });
    expect(neither.error).toContain('Give pageId, or spaceKey for every page in a space.');
  });

  it('reads who must confirm they read a page and who has, and says so when the page asks no one', async () => {
    routeRequests({
      [`${V2}/readack/{pageId}`]: {
        pageId: 123, pageStateId: 3, userStatus: 'pending', dueDate: at('2026-12-05T00:00:00Z'), changeDueDate: false, ackUsers: 1, pendingUsers: 1,
        canViewWorkflow: true, pageStatus: 'pending', users: [
          { userName: 'anna', displayName: 'Anna Smith', avatarUrl: '/a.png', userStatus: 'acknowledged', ackDate: at('2026-11-22T00:00:00Z'), version: 4 },
          { userName: 'bob', displayName: 'Bob Jones', userStatus: 'pending' },
        ],
      },
    });
    const tools = setup();

    const result = await tools.callJson('comala_getReadConfirmations', { pageId: '123' });
    routeRequests({ [`${V2}/readack/{pageId}`]: undefined });
    const none = await tools.callJson('comala_getReadConfirmations', { pageId: '124' });

    expect(sentTo(`${V2}/readack/{pageId}`)[0]).toMatchObject({ method: 'GET', path: { pageId: '123' }, query: { expand: 'true' } });
    expect(result.data).toEqual({
      pageId: '123', status: 'pending', yours: 'pending', dueDate: '2026-12-05T00:00:00.000Z', confirmed: 1, pending: 1,
      readers: [
        { user: 'Anna Smith (anna)', status: 'acknowledged', confirmedOn: '2026-11-22T00:00:00.000Z', version: 4 },
        { user: 'Bob Jones (bob)', status: 'pending' },
      ],
    });
    expect(none.data).toEqual({ pageId: '124', readConfirmations: null, note: 'This page asks no one to confirm they read it, or you may not see it.' });
  });

  it('lists a space\'s workflows with their states, approvals and transitions', async () => {
    routeRequests({
      [`${V2}/space/{spaceKey}`]: [{
        key: 'docapproval', name: 'Document Approval', description: 'Two-step review', active: true, adhoc: false, css: '.x{}', labels: ['policy'],
        parameters: [{ name: 'owner', type: 'user', value: '@creator', editable: true }], pageReadConfirmation: false,
        states: [
          { name: 'In Review', final: false, dueDate: '5d', colour: '#ffab00', transitions: [{ approved: 'Published', rejected: 'Draft', select: { stateNames: [] } }],
            approvals: [{ name: 'Review', final: false, minimum: '2', users: { items: ['anna'], negate: false }, groups: { items: [] }, assignable: true }],
            tasks: [{ name: 'Proofread', assignee: 'bob' }], readAck: { users: { items: ['team'] } } },
          { name: 'Published', final: true, transitions: [] },
        ],
      }],
    });

    const result = await setup().callJson('comala_getSpaceWorkflows', { spaceKey: 'ENG' });

    expect(sentTo(`${V2}/space/{spaceKey}`)[0]).toMatchObject({ method: 'GET', path: { spaceKey: 'ENG' } });
    expect(result.data).toEqual({ spaceKey: 'ENG', workflows: [{
      key: 'docapproval', name: 'Document Approval', description: 'Two-step review', active: true, labels: ['policy'],
      parameters: [{ name: 'owner', type: 'user', value: '@creator' }],
      states: [
        { name: 'In Review', final: false, dueDate: '5d', transitions: { approved: 'Published', rejected: 'Draft' },
          approvals: [{ name: 'Review', final: false, minimum: '2', users: ['anna'], assignable: true }], tasks: ['Proofread'], readConfirmations: true },
        { name: 'Published', final: true },
      ],
    }] });
  });

  it('explains a 404 in terms of the page and Comala, and a refusal in terms of the permissions it needs', async () => {
    routeRequests({ [`${V1}/content/{id}/status`]: failure(404, 'Not Found'), [`${V2}/space/{spaceKey}`]: failure(403, 'Forbidden') });
    const tools = setup();

    const missing = await tools.callJson('comala_getDocumentStatus', { pageId: '99' });
    const refused = await tools.callJson('comala_getSpaceWorkflows', { spaceKey: 'ENG' });

    expect(missing.error).toContain('Page 99 was not found (404)');
    expect(missing.error).toContain('Comala Document Management is installed');
    expect(refused.error).toContain('Comala Document Management refused this (403)');
    expect(refused.error).toContain('space administrator permission');
  });
});
