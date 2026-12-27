import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../confluence-client/core/request.js';
import { EASY_DROPDOWN_CATALOG } from '../../apps/easydropdown/catalog.js';
import { registerEasyDropdownReadTools } from '../../apps/easydropdown/read-tools.js';

jest.mock('../../confluence-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
  body?: Record<string, unknown>;
}

const BASE = '/rest/edm/1.0';
const TEXT_SETS = `${BASE}/edm/text/get-set-names`;
const STATUS_SETS = `${BASE}/edm/status/get-set-names`;
const TEXT_OPTIONS = `${BASE}/edm/text/get-options-from-set`;
const STATUS_OPTIONS = `${BASE}/edm/status/get-options-from-set`;
const TEXT_HISTORY = `${BASE}/history/text`;
const STATUS_HISTORY = `${BASE}/history/status`;
const SPACE = '/rest/api/space/{spaceKey}';
const SEARCH = '/rest/api/search';
const USER = '/rest/api/user';

const GLOBAL_SET = '6f1c2a90-1b2c-4d5e-8f90-a1b2c3d4e5f6';
const SPACE_SET = '0d9e8f7a-6b5c-4d3e-9f21-0a1b2c3d4e5f';
const STATUS_SET = '7a7a7a7a-1111-4222-8333-944444444444';

const failure = (status: number, statusText: string) => Object.assign(new Error(statusText), { status, statusText });

const SET_NAMES: Record<string, Record<string, unknown[]>> = {
  [TEXT_SETS]: {
    '': [{ id: GLOBAL_SET, name: 'Priority' }],
    REL: [{ id: SPACE_SET, name: 'Release train' }, { id: GLOBAL_SET, name: 'Priority' }],
  },
  [STATUS_SETS]: {
    '': [],
    REL: [{ id: STATUS_SET, name: 'Review state' }],
  },
};

const HISTORY = {
  setId: STATUS_SET,
  historyList: [
    {
      oldOption: { id: 'o1', name: 'Draft', color: 'grey', subtle: false, textColor: false },
      newOption: { id: 'o1', name: 'In review', color: 'yellow', subtle: true, textColor: false },
      dateTime: '12/01/2026 10:15:00', userName: 'ana.lopez', event: 'CHANGED',
    },
    {
      newOption: { id: 'o2', name: 'Approved', color: 'green' },
      dateTime: '11/30/2026 09:00:00', userName: 'gone.user', event: 'NEW',
    },
  ],
};

function appAnswer(options: RequestOptions): unknown {
  const spaceKey = String(options.body?.spaceKey ?? '');
  switch (options.url) {
    case TEXT_SETS: case STATUS_SETS: return SET_NAMES[options.url][spaceKey] ?? [];
    case TEXT_OPTIONS: return [{ id: 'a', name: 'High' }, { id: 'b', name: 'Low' }];
    case STATUS_OPTIONS: return [
      { id: 'o1', name: 'In review', color: 'yellow', subtle: true, textColor: false },
      { id: 'o2', name: 'Approved', color: 'green', subtle: false, textColor: true },
    ];
    case TEXT_HISTORY: return { setId: options.query?.setId, historyList: [] };
    case STATUS_HISTORY: return HISTORY;
    default: throw new Error(`Unexpected request to ${options.url}`);
  }
}

function routeRequests() {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    if (options.url === SPACE) {
      if (options.path?.spaceKey !== 'REL') throw failure(404, 'Not Found');
      return { key: 'REL', name: 'Releases' };
    }
    if (options.url === SEARCH) return { results: [], totalSize: 0 };
    if (options.url === USER) {
      if (options.query?.username !== 'ana.lopez') throw failure(404, 'Not Found');
      return { username: 'ana.lopez', userKey: 'ff8080817a', displayName: 'Ana Lopez' };
    }
    return appAnswer(options);
  });
}

const sent = () => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions);
const sentTo = (url: string) => sent().filter((options) => options.url === url);
const sentToApp = () => sent().filter((options) => options.url.startsWith(BASE));

function setup() {
  const recorder = createRecordingRegistrar();
  registerEasyDropdownReadTools(recorder.registrar, {
    instanceType: 'Confluence Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}

describe('Easy Dropdown Menu tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(EASY_DROPDOWN_CATALOG.tools).sort());
    expect(Object.values(EASY_DROPDOWN_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(Object.values(EASY_DROPDOWN_CATALOG.toolsets).every((toolset) => !toolset.default)).toBe(true);
  });

  it('finds pages by dropdown and status option with Confluence\'s search, escaping both', async () => {
    routeRequests();
    mockedRequest.mockResolvedValueOnce({
      totalSize: 1,
      results: [{
        content: { id: '100', type: 'page', title: 'Release 4.2', space: { key: 'REL' } },
        lastModified: '2026-12-02T09:00:00.000Z',
      }],
    });

    const result = await setup().callJson('easydropdown_findPages', {
      dropdownOption: 'High "P1" \\ now', statusOption: 'In review', spaceKey: 'REL', limit: 10, start: 5,
    });

    const cql = 'type = page AND EdmDropdown = "High \\"P1\\" \\\\ now" AND EdmStatus = "In review"'
      + ' AND space = "REL" order by lastmodified desc';
    expect(sentTo(SEARCH)[0]).toMatchObject({
      method: 'GET', query: { cql, limit: '10', start: '5', expand: 'content.space', excerpt: 'none' },
    });
    expect(result.data).toEqual({
      cql, start: 5, total: 1,
      pages: [{ pageId: '100', title: 'Release 4.2', space: 'REL', lastModified: '2026-12-02T09:00:00.000Z' }],
    });
    expect(sentToApp()).toEqual([]);
  });

  it('asks for an option to search by before searching', async () => {
    routeRequests();

    const result = await setup().callJson('easydropdown_findPages', { spaceKey: 'REL' });

    expect(result.error).toContain('Name a dropdown option, a status option, or both.');
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('lists the sets kept for everyone and for a space the caller may see, saying which is which', async () => {
    routeRequests();

    const result = await setup().callJson('easydropdown_listSets', { spaceKey: 'REL' });

    expect(sentTo(SPACE)[0]).toMatchObject({ path: { spaceKey: 'REL' } });
    expect(sentTo(TEXT_SETS).map((options) => options.body)).toEqual([{ spaceKey: '' }, { spaceKey: 'REL' }]);
    expect(sentToApp().every((options) => options.method === 'POST')).toBe(true);
    expect(result.data).toEqual({
      spaceKey: 'REL',
      sets: [
        { id: GLOBAL_SET, name: 'Priority', kind: 'dropdown', keptFor: 'everyone' },
        { id: SPACE_SET, name: 'Release train', kind: 'dropdown', keptFor: 'space REL' },
        { id: STATUS_SET, name: 'Review state', kind: 'status', keptFor: 'space REL' },
      ],
    });
  });

  it('lists only the sets kept for everyone when no space is named, of one kind when asked', async () => {
    routeRequests();

    const result = await setup().callJson('easydropdown_listSets', { kind: 'dropdown' });

    expect(sentTo(SPACE)).toEqual([]);
    expect(sentTo(STATUS_SETS)).toEqual([]);
    expect(sentTo(TEXT_SETS).map((options) => options.body)).toEqual([{ spaceKey: '' }]);
    expect(result.data).toEqual({
      sets: [{ id: GLOBAL_SET, name: 'Priority', kind: 'dropdown', keptFor: 'everyone' }],
    });
  });

  it('asks the app nothing about a space the caller may not see', async () => {
    routeRequests();

    const listed = await setup().callJson('easydropdown_listSets', { spaceKey: 'HR' });
    const read = await setup().callJson('easydropdown_getSet', { kind: 'dropdown', setId: SPACE_SET, spaceKey: 'HR' });
    const history = await setup().callJson('easydropdown_getSetHistory', {
      kind: 'status', setId: STATUS_SET, spaceKey: 'HR',
    });

    for (const result of [listed, read, history]) {
      expect(result.error).toContain('Space HR was not found (404), or you may not see it.');
    }
    expect(sentToApp()).toEqual([]);
  });

  it('reads a set\'s options with the space it is kept for, once the app lists the set there', async () => {
    routeRequests();

    const result = await setup().callJson('easydropdown_getSet', {
      kind: 'status', setId: STATUS_SET, spaceKey: 'REL',
    });

    expect(sentTo(STATUS_SETS)[0]).toMatchObject({ method: 'POST', body: { spaceKey: 'REL' } });
    expect(sentTo(STATUS_OPTIONS)[0]).toMatchObject({ method: 'POST', body: { setId: STATUS_SET, spaceKey: 'REL' } });
    expect(result.data).toEqual({
      setId: STATUS_SET, name: 'Review state', kind: 'status', spaceKey: 'REL',
      options: [{ id: 'o1', name: 'In review', color: 'yellow' }, { id: 'o2', name: 'Approved', color: 'green' }],
    });
    expect(JSON.stringify(result.data)).not.toMatch(/subtle|textColor/);
  });

  it('reads a set kept for everyone without a space', async () => {
    routeRequests();

    const result = await setup().callJson('easydropdown_getSet', { kind: 'dropdown', setId: GLOBAL_SET });

    expect(sentTo(TEXT_OPTIONS)[0]).toMatchObject({ body: { setId: GLOBAL_SET, spaceKey: '' } });
    expect(result.data).toEqual({
      setId: GLOBAL_SET, name: 'Priority', kind: 'dropdown',
      options: [{ id: 'a', name: 'High' }, { id: 'b', name: 'Low' }],
    });
  });

  it('reads no options or history of a set the app doesn\'t list for that space or everyone', async () => {
    routeRequests();

    const options = await setup().callJson('easydropdown_getSet', { kind: 'dropdown', setId: SPACE_SET });
    const history = await setup().callJson('easydropdown_getSetHistory', {
      kind: 'dropdown', setId: STATUS_SET, spaceKey: 'REL',
    });

    expect(options.error)
      .toContain(`No dropdown set ${SPACE_SET} is kept for everyone. Name the space it is kept for.`);
    expect(history.error).toContain(`No dropdown set ${STATUS_SET} is kept for everyone or for space REL.`);
    expect(history.error).toContain('List them with easydropdown_listSets.');
    expect(sentTo(TEXT_OPTIONS)).toEqual([]);
    expect(sentTo(TEXT_HISTORY)).toEqual([]);
  });

  it('reads a set\'s history, naming people by display name only and giving times year first', async () => {
    routeRequests();

    const result = await setup().callJson('easydropdown_getSetHistory', {
      kind: 'status', setId: STATUS_SET, spaceKey: 'REL',
    });

    expect(sentTo(STATUS_HISTORY)[0]).toMatchObject({ method: 'GET', query: { setId: STATUS_SET } });
    expect(sentTo(USER).map((options) => options.query?.username).sort()).toEqual(['ana.lopez', 'gone.user']);
    expect(result.data).toEqual({
      setId: STATUS_SET, name: 'Review state', kind: 'status', spaceKey: 'REL',
      changes: [
        {
          event: 'changed', from: 'Draft', to: 'In review', colorFrom: 'grey', colorTo: 'yellow', by: 'Ana Lopez',
          at: '2026-12-01 10:15:00',
        },
        { event: 'added', to: 'Approved', colorTo: 'green', at: '2026-11-30 09:00:00' },
      ],
    });
    for (const secret of ['ana.lopez', 'gone.user', 'ff8080817a']) {
      expect(JSON.stringify(result.data)).not.toContain(secret);
    }
  });

  it('gives an empty history as no changes', async () => {
    routeRequests();

    const result = await setup().callJson('easydropdown_getSetHistory', { kind: 'dropdown', setId: GLOBAL_SET });

    expect(result.data).toEqual({ setId: GLOBAL_SET, name: 'Priority', kind: 'dropdown', changes: [] });
    expect(sentTo(USER)).toEqual([]);
  });

  it('refuses a set id that isn\'t one before asking anything', async () => {
    routeRequests();

    await expect(setup().call('easydropdown_getSet', { kind: 'dropdown', setId: '../edm/admin' }))
      .rejects.toThrow('Expected a set id as easydropdown_listSets gives it');
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('explains a refusal from the app', async () => {
    mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
      if (options.url === SPACE) return { key: 'REL' };
      throw failure(403, 'Forbidden');
    });

    const result = await setup().callJson('easydropdown_listSets', { spaceKey: 'REL' });

    expect(result.error).toContain('Easy Dropdown Menu refused this (403)');
  });
});
