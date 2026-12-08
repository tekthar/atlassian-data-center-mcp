import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { registerUserDirectoryTools } from '../../tools/user-directory.js';
import { requests, type RequestOptions } from './request-routes.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const NOW = Date.parse('2026-12-08T12:00:00Z');

interface DirectoryPage {
  values: Record<string, unknown>[];
  nextCursor?: string;
  isLast: boolean;
}

const user = (name: string, extra: Record<string, unknown> = {}) => ({
  self: `https://jira/rest/api/2/user?username=${name}`, name, key: `JIRAUSER-${name}`, displayName: `User ${name}`, emailAddress: `${name}@example.com`, active: true, ...extra,
});

const ALI = user('ali');
const BEA = user('bea');
const CEM = user('cem');
const DAN = user('dan');
const EVE = user('eve', { active: false });
const GONE = user('gone', { deleted: true });

// Jira's own format; dan never signed in.
const LAST_LOGINS: Record<string, string> = {
  ali: '2026-12-08T10:55:26+0300',
  bea: '2026-11-20T09:00:00-0500',
  cem: '2025-06-01T08:00:00+0300',
  eve: '2026-12-01T10:00:00+0300',
};

let clock = NOW;

/** Answers the user list by cursor ('' for the first page) and each user's own record by username. */
function directory(pages: Record<string, DirectoryPage>, onRead: () => void = () => undefined) {
  (request as jest.Mock).mockImplementation(async (_config: unknown, options: RequestOptions) => {
    if (options.url === '/api/2/user/list') return pages[String(options.query?.cursor ?? '')];
    if (options.url === '/api/2/user') {
      onRead();
      const name = String(options.query?.username);
      return { ...user(name), lastLoginTime: LAST_LOGINS[name] };
    }
    throw new Error(`Unexpected request: ${options.method} ${options.url}`);
  });
}

const onePage = (...values: Record<string, unknown>[]) => ({ '': { values, isLast: true } });

function setup() {
  const recorder = createRecordingRegistrar();
  registerUserDirectoryTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const namesOf = (data: { users: { name: string }[] }) => data.users.map((item) => item.name);
const readRecords = () => requests().filter((options) => options.url === '/api/2/user').map((options) => options.query?.username);

describe('jira_listUsers', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    clock = NOW;
    jest.spyOn(Date, 'now').mockImplementation(() => clock);
  });

  afterEach(() => jest.restoreAllMocks());

  it('lists active users with their last sign-in as ISO time, newest first and never-signed-in last', async () => {
    directory(onePage(CEM, DAN, ALI, EVE, BEA, GONE));

    const result = await setup().callJson('jira_listUsers', {});

    expect(result.data).toEqual({
      count: 4, scanned: 4,
      users: [
        { name: 'ali', displayName: 'User ali', emailAddress: 'ali@example.com', active: true, lastLogin: '2026-12-08T07:55:26.000Z' },
        { name: 'bea', displayName: 'User bea', emailAddress: 'bea@example.com', active: true, lastLogin: '2026-11-20T14:00:00.000Z' },
        { name: 'cem', displayName: 'User cem', emailAddress: 'cem@example.com', active: true, lastLogin: '2025-06-01T05:00:00.000Z' },
        { name: 'dan', displayName: 'User dan', emailAddress: 'dan@example.com', active: true, lastLogin: null },
      ],
    });
    expect(readRecords().sort()).toEqual(['ali', 'bea', 'cem', 'dan']);
  });

  it('includes deactivated users when asked', async () => {
    directory(onePage(CEM, DAN, ALI, EVE, BEA, GONE));

    const result = await setup().callJson('jira_listUsers', { includeInactive: true });

    expect(namesOf(result.data)).toEqual(['ali', 'eve', 'bea', 'cem', 'dan']);
    expect(result.data.users[1]).toMatchObject({ active: false, lastLogin: '2026-12-01T07:00:00.000Z' });
  });

  it('keeps who signed in within N days, or who hasn\'t for N days (never included), or both', async () => {
    directory(onePage(CEM, DAN, ALI, BEA));
    const recorder = setup();

    expect(namesOf((await recorder.callJson('jira_listUsers', { signedInWithinDays: 30 })).data)).toEqual(['ali', 'bea']);
    expect(namesOf((await recorder.callJson('jira_listUsers', { notSignedInForDays: 30 })).data)).toEqual(['cem', 'dan']);
    const between = await recorder.callJson('jira_listUsers', { signedInWithinDays: 30, notSignedInForDays: 7 });
    expect(between.data).toMatchObject({ count: 1, scanned: 4, users: [{ name: 'bea' }] });
  });

  it('skips reading each user\'s record when lastLogin is false, unless a day filter needs it', async () => {
    directory(onePage(CEM, DAN, ALI, BEA));
    const recorder = setup();

    const plain = await recorder.callJson('jira_listUsers', { lastLogin: false });
    expect(namesOf(plain.data)).toEqual(['ali', 'bea', 'cem', 'dan']);
    expect(plain.data.users.some((item: Record<string, unknown>) => 'lastLogin' in item)).toBe(false);
    expect(plain.data.incomplete).toBeUndefined();
    expect(readRecords()).toEqual([]);

    const filtered = await recorder.callJson('jira_listUsers', { lastLogin: false, signedInWithinDays: 1 });
    expect(namesOf(filtered.data)).toEqual(['ali']);
  });

  it('stops at maxUsers with a cursor to carry on from, asking each page only for the users still wanted', async () => {
    directory({
      '': { values: [ALI, EVE, BEA], nextCursor: 'c2', isLast: false },
      c2: { values: [CEM], nextCursor: 'c3', isLast: false },
      c3: { values: [DAN], nextCursor: 'c4', isLast: true },
    });
    const recorder = setup();

    const first = await recorder.callJson('jira_listUsers', { maxUsers: 3 });
    expect(requests().filter((options) => options.url === '/api/2/user/list').map((options) => options.query)).toEqual([
      { cursor: undefined, maxResults: 3 },
      { cursor: 'c2', maxResults: 1 },
    ]);
    expect(first.data).toMatchObject({ count: 3, scanned: 3, nextCursor: 'c3', more: 'More users follow: call again with this cursor.' });
    expect(namesOf(first.data)).toEqual(['ali', 'bea', 'cem']);

    const rest = await recorder.callJson('jira_listUsers', { maxUsers: 3, cursor: first.data.nextCursor });
    expect(rest.data).toEqual({ count: 1, scanned: 1, users: [expect.objectContaining({ name: 'dan', lastLogin: null })] });
  });

  it('says which users weren\'t read when the time budget runs out', async () => {
    directory(onePage(ALI, BEA, CEM, DAN, user('fay')), () => {
      clock += 15_000;
    });

    const result = await setup().callJson('jira_listUsers', {});

    expect(readRecords()).toEqual(['ali', 'bea', 'cem']);
    expect(result.data.incomplete).toBe('Only 3 of 5 last sign-ins were read in time; users without lastLogin weren\'t read. '
      + 'Ask for fewer users with maxUsers, then carry on with the cursor.');
    expect(namesOf(result.data)).toEqual(['ali', 'bea', 'cem', 'dan', 'fay']);
    expect(result.data.users.slice(3).some((item: Record<string, unknown>) => 'lastLogin' in item)).toBe(false);
  });

  it('leaves users whose sign-in wasn\'t read out of the day filters, instead of counting them as never signed in', async () => {
    directory(onePage(ALI, BEA, CEM, DAN, user('fay')), () => {
      clock += 15_000;
    });

    const result = await setup().callJson('jira_listUsers', { notSignedInForDays: 1 });

    expect(namesOf(result.data).filter((name: string) => name === 'dan' || name === 'fay')).toEqual([]);
    expect(result.data.incomplete).toContain('the day filters left the others out');
  });
});
