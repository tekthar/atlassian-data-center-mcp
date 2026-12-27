import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../confluence-client/core/request.js';
import { SCROLL_CONTENT_CATALOG } from '../../apps/scrollcontent/catalog.js';
import { registerScrollContentReadTools } from '../../apps/scrollcontent/read-tools.js';

jest.mock('../../confluence-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
}

const API = '/plugins/servlet/scroll-documents/api';
const USER = '/rest/api/user';
const CONTENT = '/rest/api/content/{id}';

const failure = (status: number, statusText: string) => Object.assign(new Error(statusText), { status, statusText });

const USERS: Record<string, unknown> = {
  k1: { type: 'known', username: 'anna', userKey: 'k1', displayName: 'Anna Smith', profilePicture: { path: '/a.png' } },
  k2: { type: 'known', username: 'bob', userKey: 'k2', displayName: 'Bob Jones' },
  k3: { type: 'known', username: 'carol', userKey: 'k3', displayName: 'Carol White' },
};

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    if (options.url === USER) {
      const user = USERS[String(options.query?.key)];
      if (!user) throw failure(404, 'Not Found');
      return user;
    }
    if (!(options.url in routes)) throw new Error(`Unexpected request to ${options.url}`);
    const response = routes[options.url];
    if (response instanceof Error) throw response;
    return response;
  });
}

const sentTo = (url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.url === url);

function setup() {
  const recorder = createRecordingRegistrar();
  registerScrollContentReadTools(recorder.registrar, { instanceType: 'Confluence Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const manual = {
  metaVersions: { customContent: 4, metadataProperty: 9 },
  permissions: { update: true, delete: false, setPermissions: false },
  id: '1001', title: 'Admin Guide', spaceKey: 'DOCS', spaceName: 'Documentation', spaceUrl: '/display/DOCS',
  creatorKey: 'k1', creatorDisplayName: 'Anna Smith', creatorAvatarUrl: '/a.png', labels: ['guide'], permaId: 'p1', familyId: 'f1',
  summary: '<p>How to <b>run</b> the product</p>', workflowId: 'approvalId', workflowApprovers: { userIds: ['k2'], groupIds: ['tech-writers'] },
  documentOwnerUserIds: ['k1', 'gone'], teaserImageUrl: '/t.png', createdDate: '2026-03-01T09:00:00.000Z', body: '',
  versions: [
    { id: 'v1', displayName: '1.0', description: 'First release', roles: [] },
    { id: 'v2', displayName: '2.0', parents: ['v1'], savedFromVersionId: 'v1', roles: ['working'], color: '#fff' },
  ],
  variants: [{ id: 'va', displayName: 'Cloud', description: 'Cloud only', color: '#000', roles: [] }],
  languages: [{ id: 'en', displayName: 'English', code: 'en', roles: ['original'] }, { id: 'de', displayName: 'German', code: 'de', roles: [] }],
  attributes: [{ id: 'a1', name: 'Edition', labels: ['cloud', 'dc'] }],
};

describe('Scroll Content Manager tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(SCROLL_CONTENT_CATALOG.tools).sort());
    expect(Object.values(SCROLL_CONTENT_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(Object.values(SCROLL_CONTENT_CATALOG.toolsets).every((toolset) => !toolset.default)).toBe(true);
  });

  it('lists a space\'s documents with their versions, variants, languages, owners and workflow, naming people once', async () => {
    routeRequests({ [`${API}/v2/documents`]: { data: [manual], hasMore: true } });

    const result = await setup().callJson('scrollcontent_getDocuments', { spaceKey: 'DOCS', start: 10 });

    expect(sentTo(`${API}/v2/documents`)[0]).toMatchObject({ method: 'GET', query: { spaceKey: 'DOCS', start: 10, limit: 25 } });
    expect(sentTo(USER).map((options) => options.query?.key).sort()).toEqual(['gone', 'k1', 'k2']);
    expect(result.data).toEqual({
      spaceKey: 'DOCS', start: 10, returned: 1, nextStart: 11,
      documents: [{
        id: '1001', title: 'Admin Guide', space: 'DOCS', spaceName: 'Documentation', summary: 'How to run the product', labels: ['guide'],
        createdBy: 'Anna Smith', created: '2026-03-01T09:00:00.000Z', owners: ['Anna Smith (anna)', 'gone'],
        workflow: 'Approval Workflow (Draft, Under review, Approved)', approvers: ['Bob Jones (bob)'], approverGroups: ['tech-writers'],
        versions: [
          { id: 'v1', name: '1.0', description: 'First release' },
          { id: 'v2', name: '2.0', basedOn: ['1.0'], savedFrom: '1.0', roles: ['working'] },
        ],
        variants: [{ id: 'va', name: 'Cloud', description: 'Cloud only' }],
        languages: [{ id: 'en', name: 'English', code: 'en', roles: ['original'] }, { id: 'de', name: 'German', code: 'de' }],
        attributes: [{ id: 'a1', name: 'Edition', values: ['cloud', 'dc'] }],
      }],
    });
    expect(JSON.stringify(result.data)).not.toMatch(/avatar|\.png|metaVersions|permissions|spaceUrl/i);
  });

  it('reads a page\'s workflow state, its approvers and its Scroll page id from the page\'s content properties', async () => {
    routeRequests({
      [CONTENT]: {
        id: '555', type: 'page', title: 'Install', space: { key: 'DOCS', name: 'Documentation' }, version: { number: 7 },
        metadata: { properties: {
          K15tWorkflowInfo: { key: 'K15tWorkflowInfo', value: { stateId: 'reviewId', approverUserKeys: ['k2', 'k3'] } },
          K15tDocsPage: { key: 'K15tDocsPage', value: { scrollPageId: 'sp-42' } },
        } },
      },
    });

    const result = await setup().callJson('scrollcontent_getPageStatus', { pageId: '555' });

    expect(sentTo(CONTENT)[0]).toMatchObject({
      method: 'GET', path: { id: '555' }, query: { expand: 'space,version,metadata.properties.K15tWorkflowInfo,metadata.properties.K15tDocsPage' },
    });
    expect(result.data).toEqual({
      pageId: '555', title: 'Install', space: 'DOCS', version: 7, scrollPageId: 'sp-42',
      workflowState: 'Under review', stateId: 'reviewId', approvers: ['Bob Jones (bob)', 'Carol White (carol)'],
    });
  });

  it('prefers the state name the page stores, and says so when a page has no workflow state', async () => {
    routeRequests({
      [CONTENT]: { id: '556', title: 'Custom', metadata: { properties: { K15tWorkflowInfo: { value: { stateId: 'custom-1', name: { value: 'Legal check' } } } } } },
    });
    const named = await setup().callJson('scrollcontent_getPageStatus', { pageId: '556' });
    routeRequests({ [CONTENT]: { id: '557', title: 'Plain', metadata: { properties: {} } } });
    const plain = await setup().callJson('scrollcontent_getPageStatus', { pageId: '557' });

    expect(named.data).toEqual({ pageId: '556', title: 'Custom', workflowState: 'Legal check', stateId: 'custom-1' });
    expect(plain.data).toEqual({ pageId: '557', title: 'Plain', note: expect.stringContaining('No Scroll Content Manager workflow state') });
    expect(sentTo(USER)).toEqual([]);
  });

  it('lists read requests with who confirmed and which named readers haven\'t, only when every confirmation came back, leaving out those the reader may not read', async () => {
    const confirmation = { id: 'c1', title: 'x', userId: 'k2', creatorId: 'k2', message: 'Read it', creationDate: '2026-12-02T10:00:00.000Z' };
    routeRequests({
      [`${API}/readrequests`]: { data: [
        {
          version: 3, permissions: { read: true }, id: '4456', spaceKey: 'DOCS', creatorId: 'k1', creatorDisplayName: 'Anna Smith', creatorAvatarUrl: '/a.png',
          creationDate: '2026-12-01T09:00:00.000Z', instanceId: '2002', title: 'Admin Guide 2.0', userIds: ['k2', 'k3'], groupIdentifiers: ['support'],
          message: 'Please read before the release', deadline: '2026-12-15T00:00:00.000Z', confirmNotifications: true,
          confirmations: { data: [confirmation], hasMore: false },
        },
        { id: '4457', title: 'Older', userIds: ['k3'], closingDate: '2026-11-01T00:00:00.000Z', confirmations: { data: [], hasMore: true } },
        { id: '4458', permissions: { read: false }, title: 'Restricted', userIds: ['k9'], message: 'secret' },
      ], hasMore: false },
    });

    const result = await setup().callJson('scrollcontent_getReadRequests', { spaceKey: 'DOCS', limit: 5 });

    expect(sentTo(`${API}/readrequests`)[0]).toMatchObject({ method: 'GET', query: { spaceKey: 'DOCS', start: 0, limit: 5 } });
    expect(sentTo(USER).map((options) => options.query?.key).sort()).toEqual(['k2', 'k3']);
    expect(result.data).toEqual({
      spaceKey: 'DOCS', start: 0, returned: 2, leftOut: 1,
      readRequests: [
        {
          id: '4456', title: 'Admin Guide 2.0', documentInstanceId: '2002', requestedBy: 'Anna Smith', requested: '2026-12-01T09:00:00.000Z',
          deadline: '2026-12-15T00:00:00.000Z', message: 'Please read before the release', readers: ['Bob Jones (bob)', 'Carol White (carol)'], groups: ['support'],
          confirmations: [{ id: 'c1', by: 'Bob Jones (bob)', confirmed: '2026-12-02T10:00:00.000Z', message: 'Read it' }],
          notYetConfirmed: ['Carol White (carol)'],
        },
        { id: '4457', title: 'Older', closed: '2026-11-01T00:00:00.000Z', readers: ['Carol White (carol)'], moreConfirmations: true },
      ],
    });
  });

  it('pages through a read request\'s confirmations, keeping a user key Confluence doesn\'t know', async () => {
    routeRequests({
      [`${API}/readrequests/4456/confirmations`]: { data: [
        { id: 'c1', userId: 'k2', creationDate: '2026-12-02T10:00:00.000Z' },
        { id: 'c2', userId: 'left-the-company', message: 'ok', creationDate: '2026-12-03T10:00:00.000Z' },
      ], hasMore: true },
    });

    const result = await setup().callJson('scrollcontent_getReadConfirmations', { readRequestId: '4456', limit: 2 });

    expect(sentTo(`${API}/readrequests/4456/confirmations`)[0]).toMatchObject({ method: 'GET', query: { start: 0, limit: 2 } });
    expect(result.data).toEqual({
      readRequestId: '4456', start: 0, returned: 2, nextStart: 2,
      confirmations: [
        { id: 'c1', by: 'Bob Jones (bob)', confirmed: '2026-12-02T10:00:00.000Z' },
        { id: 'c2', by: 'left-the-company', confirmed: '2026-12-03T10:00:00.000Z', message: 'ok' },
      ],
    });
  });

  it('explains a 404 in terms of the page or request and the app, and a refusal in terms of the space', async () => {
    routeRequests({
      [CONTENT]: failure(404, 'Not Found'),
      [`${API}/readrequests/9/confirmations`]: failure(404, 'Not Found'),
      [`${API}/v2/documents`]: failure(403, 'Forbidden'),
    });
    const tools = setup();

    const page = await tools.callJson('scrollcontent_getPageStatus', { pageId: '99' });
    const request = await tools.callJson('scrollcontent_getReadConfirmations', { readRequestId: '9' });
    const refused = await tools.callJson('scrollcontent_getDocuments', { spaceKey: 'SECRET' });

    expect(page.error).toContain('Page 99 was not found (404)');
    expect(request.error).toContain('Read request 9 was not found (404)');
    expect(request.error).toContain('Scroll Content Manager is installed');
    expect(refused.error).toContain('Scroll Content Manager refused this (403)');
    expect(refused.error).toContain('see the space');
  });
});
