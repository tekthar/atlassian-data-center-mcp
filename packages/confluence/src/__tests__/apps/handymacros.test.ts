import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../confluence-client/core/request.js';
import { HANDY_MACROS_CATALOG } from '../../apps/handymacros/catalog.js';
import { registerHandyMacrosReadTools } from '../../apps/handymacros/read-tools.js';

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

const BASE = '/rest/handy-macros/2.0';
const PAGE_STATUS = `${BASE}/page/{contentId}/status`;
const PAGE_HISTORY = `${BASE}/page/{contentId}/status/history`;
const MACRO = `${BASE}/status-macro/{macroId}`;
const MACRO_HISTORY = `${BASE}/status-macro/{macroId}/history`;
const STATUS = `${BASE}/status-macro/settings/statuses/{statusId}`;
const SETS = `${BASE}/status-macro/settings/sets`;
const SET_STATUSES = `${BASE}/status-macro/settings/sets/{statusSetId}/statuses`;
const CONTENT = '/rest/api/content/{id}';
const SPACE = '/rest/api/space/{spaceKey}';
const SEARCH = '/rest/api/search';
const CURRENT_USER = '/rest/api/user/current';

const failure = (status: number, statusText: string) => Object.assign(new Error(statusText), { status, statusText });

const macro = (name: string, params: Record<string, string>) => `<ac:structured-macro ac:name="${name}">${
  Object.entries(params).map(([key, value]) => `<ac:parameter ac:name="${key}">${value}</ac:parameter>`).join('')
}</ac:structured-macro>`;

const STORAGE = [
  '<p>Release checklist</p>',
  macro('status-handy', { set: 'Progress', id: '11' }),
  macro('handy-status-macro', { statusId: '5', statusSetId: '2' }),
  macro('status-handy', { id: '12' }),
  macro('handy-status-macro', { statusId: '5' }),
  macro('status-handy', { id: '../7' }),
  macro('status', { title: 'Not Handy' }),
].join('');

const PAGES: Record<string, unknown> = {
  100: { id: '100', type: 'page', title: 'Release 4.2', space: { key: 'REL' }, body: { storage: { value: STORAGE } } },
  900: { id: '900', type: 'comment', title: 'Re: Release' },
};

const PERSON = { key: 'ff8080817a', name: 'ana.lopez', fullName: 'Ana Lopez', avatarUrl: '/avatar/ana.png' };
const status = (id: number, name: string) => ({ id, name, textColor: '#fff', backgroundColor: '#0052cc' });

const MACROS: Record<string, unknown> = {
  11: {
    id: 11, statusSet: { id: 2, name: 'Progress', owner: 'global' }, status: status(3, 'In progress'),
    prefix: 'QA', licensed: true,
  },
};

const HISTORY = [
  {
    oldStatus: { name: 'To do', color: '#ccc' }, newStatus: { name: 'In progress' }, user: PERSON,
    date: '2026-12-01 10:00',
  },
];

const SET_LIST = [
  { id: 1, name: 'Review', owner: 'global' },
  { id: 2, name: 'Release', owner: 'space:REL' },
  { id: 3, name: 'Mine', owner: 'user:ff8080817a' },
];

function appAnswer(options: RequestOptions): unknown {
  switch (options.url) {
    case PAGE_STATUS: return { status: status(8, 'Approved'), statusWidth: 120, licensed: true };
    case PAGE_HISTORY: case MACRO_HISTORY: return HISTORY;
    case STATUS: return status(5, 'Done');
    case SETS: return SET_LIST;
    case SET_STATUSES: return [status(1, `Open ${String(options.path?.statusSetId)}`), status(2, 'Closed')];
    case MACRO: {
      const found = MACROS[String(options.path?.macroId)];
      if (!found) throw failure(404, 'Not Found');
      return found;
    }
    default: throw new Error(`Unexpected request to ${options.url}`);
  }
}

function routeRequests() {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    if (options.url === CONTENT) {
      const page = PAGES[String(options.path?.id)];
      if (!page) throw failure(404, 'Not Found');
      return page;
    }
    if (options.url === SPACE) {
      if (options.path?.spaceKey !== 'REL') throw failure(404, 'Not Found');
      return { key: 'REL', name: 'Releases' };
    }
    if (options.url === SEARCH) return { results: [], totalSize: 0 };
    if (options.url === CURRENT_USER) return { userKey: 'ff8080817a', displayName: 'Ana Lopez' };
    return appAnswer(options);
  });
}

const sent = () => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions);
const sentTo = (url: string) => sent().filter((options) => options.url === url);
const sentToApp = () => sent().filter((options) => options.url.startsWith(BASE));
const macroCalls = (url: string) => sentTo(url).map((options) => [options.path?.macroId, options.query?.contentId]);

function setup() {
  const recorder = createRecordingRegistrar();
  registerHandyMacrosReadTools(recorder.registrar, {
    instanceType: 'Confluence Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}

describe('Handy Macros tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(HANDY_MACROS_CATALOG.tools).sort());
    expect(Object.values(HANDY_MACROS_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(Object.values(HANDY_MACROS_CATALOG.toolsets).every((toolset) => !toolset.default)).toBe(true);
  });

  it('finds pages by page status and Handy Status value with Confluence\'s search, escaping both', async () => {
    routeRequests();
    mockedRequest.mockResolvedValueOnce({
      totalSize: 1,
      results: [{
        content: { id: '100', type: 'page', title: 'Release 4.2', space: { key: 'REL' } },
        lastModified: '2026-12-02T09:00:00.000Z',
      }],
    });

    const result = await setup().callJson('handymacros_findPages', {
      pageStatus: 'Approved', status: 'In "QA" \\ now', spaceKey: 'REL',
    });

    const cql = 'type in (page, blogpost) AND handy_page_status ~ "Approved" AND status ~ "In \\"QA\\" \\\\ now"'
      + ' AND space = "REL" order by lastmodified desc';
    expect(sentTo(SEARCH)[0]).toMatchObject({
      method: 'GET', query: { cql, limit: '25', start: '0', expand: 'content.space', excerpt: 'none' },
    });
    expect(result.data).toEqual({
      cql, start: 0, total: 1,
      pages: [{
        pageId: '100', type: 'page', title: 'Release 4.2', space: 'REL', lastModified: '2026-12-02T09:00:00.000Z',
      }],
    });
  });

  it('asks for a status to search by before searching', async () => {
    routeRequests();

    const result = await setup().callJson('handymacros_findPages', { spaceKey: 'REL' });

    expect(result.error).toContain('Name a page status, a Handy Status value, or both.');
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('reads a page\'s status and its Handy Status macros by the ids the page gives, with the page\'s id', async () => {
    routeRequests();

    const result = await setup().callJson('handymacros_getPageStatuses', { pageId: '100' });

    expect(sentTo(CONTENT)[0]).toMatchObject({ path: { id: '100' }, query: { expand: 'body.storage,space' } });
    expect(macroCalls(MACRO)).toEqual([[11, '100'], [12, '100']]);
    expect(sentTo(STATUS)).toHaveLength(1);
    expect(result.data).toEqual({
      pageId: '100', title: 'Release 4.2', type: 'page', space: 'REL', pageStatus: 'Approved',
      statuses: [
        { macro: 1, macroId: 11, status: 'In progress', set: 'Progress', prefix: 'QA' },
        { macro: 2, fixedStatus: 'Done' },
        {
          macro: 3, macroId: 12,
          unreadable: expect.stringContaining('Handy Status macro 12 was not found on page 100.'),
        },
        { macro: 4, fixedStatus: 'Done' },
      ],
    });
    expect(sentToApp().every((options) => options.method === 'GET')).toBe(true);
  });

  it('asks the app nothing about a page the caller may not see, or that is not a page or blog post', async () => {
    routeRequests();

    const hidden = await setup().callJson('handymacros_getPageStatuses', { pageId: '999' });
    const comment = await setup().callJson('handymacros_getStatusHistory', { pageId: '900' });

    expect(hidden.error).toContain('Page 999 was not found (404), or you may not see it.');
    expect(comment.error).toContain('Page 900 is not a page or blog post.');
    expect(sentToApp()).toEqual([]);
  });

  it('reads a page status\'s history, naming people by display name only', async () => {
    routeRequests();

    const result = await setup().callJson('handymacros_getStatusHistory', { pageId: '100' });

    expect(sentTo(CONTENT)[0]).toMatchObject({ query: { expand: 'space' } });
    expect(sentTo(PAGE_HISTORY)[0]).toMatchObject({ method: 'GET', path: { contentId: '100' } });
    expect(result.data).toEqual({
      pageId: '100', title: 'Release 4.2', type: 'page', space: 'REL', of: 'page status',
      changes: [{ from: 'To do', to: 'In progress', by: 'Ana Lopez', at: '2026-12-01 10:00' }],
    });
    for (const secret of ['ff8080817a', 'ana.lopez', 'avatar']) {
      expect(JSON.stringify(result.data)).not.toContain(secret);
    }
  });

  it('reads a macro\'s history only for a Handy Status macro the page itself holds', async () => {
    routeRequests();

    const result = await setup().callJson('handymacros_getStatusHistory', { pageId: '100', macroId: 11 });
    const elsewhere = await setup().callJson('handymacros_getStatusHistory', { pageId: '100', macroId: 7 });

    expect(macroCalls(MACRO_HISTORY)).toEqual([[11, '100']]);
    expect(result.data).toMatchObject({
      of: 'Handy Status macro 11', changes: [{ from: 'To do', to: 'In progress', by: 'Ana Lopez' }],
    });
    expect(elsewhere.error).toContain('Page 100 holds no Handy Status macro 7.');
    expect(elsewhere.error).toContain('List them with handymacros_getPageStatuses.');
  });

  it('lists the status sets with their statuses, saying whose each is without naming a user key', async () => {
    routeRequests();

    const result = await setup().callJson('handymacros_listStatusSets', { spaceKey: 'REL' });

    expect(sentTo(SPACE)[0]).toMatchObject({ path: { spaceKey: 'REL' } });
    expect(sentTo(SETS)[0]).toMatchObject({ method: 'GET', query: { spaceKey: 'REL' } });
    expect(result.data).toEqual({
      spaceKey: 'REL',
      statusSets: [
        { id: 1, name: 'Review', owner: 'global', statuses: ['Open 1', 'Closed'] },
        { id: 2, name: 'Release', owner: 'space REL', statuses: ['Open 2', 'Closed'] },
        { id: 3, name: 'Mine', owner: 'yours', statuses: ['Open 3', 'Closed'] },
      ],
    });
    expect(JSON.stringify(result.data)).not.toContain('ff8080817a');
  });

  it('leaves out, and only counts, sets the app gives for another space or another person', async () => {
    routeRequests();
    const others = [{ id: 4, name: 'HR only', owner: 'space:HR' }, { id: 5, name: 'Theirs', owner: 'user:0a1b2c' }];
    mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
      if (options.url === SETS) return [...SET_LIST, ...others];
      if (options.url === CURRENT_USER) return { userKey: 'ff8080817a' };
      return appAnswer(options);
    });

    const result = await setup().callJson('handymacros_listStatusSets', {});

    expect(result.data.statusSets.map((set: { id: number }) => set.id)).toEqual([1, 3]);
    expect(result.data.setsHidden).toBe(3);
    expect(sentTo(SET_STATUSES).map((options) => options.path?.statusSetId)).toEqual([1, 3]);
    expect(JSON.stringify(result.data)).not.toMatch(/HR only|Theirs|Release|0a1b2c/);
  });

  it('asks the app for no status sets of a space the caller may not see', async () => {
    routeRequests();

    const result = await setup().callJson('handymacros_listStatusSets', { spaceKey: 'HR' });

    expect(result.error).toContain('Space HR was not found (404), or you may not see it.');
    expect(sentToApp()).toEqual([]);
  });

  it('explains a refusal from the app', async () => {
    routeRequests();
    mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
      if (options.url === CONTENT) return PAGES[100];
      throw failure(403, 'Forbidden');
    });

    const result = await setup().callJson('handymacros_getStatusHistory', { pageId: '100' });

    expect(result.error).toContain('Handy Macros refused this (403)');
  });
});
