import { mkdtempSync, readdirSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { createRecordingRegistrar, type AttachmentGatewaySide } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { registerUserDirectoryTools } from '../../tools/user-directory.js';
import { apiError, requests, type RequestOptions } from './request-routes.js';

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

/** Answers the user list by cursor ('' for the first page) and each user's own record by username; onRead may throw. */
function directory(pages: Record<string, DirectoryPage>, onRead: (name: string) => void = () => undefined) {
  (request as jest.Mock).mockImplementation(async (_config: unknown, options: RequestOptions) => {
    if (options.url === '/api/2/user/list') return pages[String(options.query?.cursor ?? '')];
    if (options.url === '/api/2/user') {
      const name = String(options.query?.username);
      onRead(name);
      return { ...user(name), lastLoginTime: LAST_LOGINS[name] };
    }
    throw new Error(`Unexpected request: ${options.method} ${options.url}`);
  });
}

const onePage = (...values: Record<string, unknown>[]) => ({ '': { values, isLast: true } });

function setup(saveSide?: AttachmentGatewaySide) {
  const recorder = createRecordingRegistrar();
  registerUserDirectoryTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25, saveSide });
  return recorder;
}

const namesOf = (data: { users: { name: string }[] }) => data.users.map((item) => item.name);
const readRecords = () => requests().filter((options) => options.url === '/api/2/user').map((options) => options.query?.username);
const listCalls = () => requests().filter((options) => options.url === '/api/2/user/list').map((options) => options.query);

beforeEach(() => {
  jest.resetAllMocks();
  clock = NOW;
  jest.spyOn(Date, 'now').mockImplementation(() => clock);
});

afterEach(() => jest.restoreAllMocks());

describe('jira_listUsers', () => {
  it('lists active users with their last sign-in as ISO time, newest first and never-signed-in last, with counts', async () => {
    directory(onePage(CEM, DAN, ALI, EVE, BEA, GONE));

    const result = await setup().callJson('jira_listUsers', {});

    expect(result.data).toEqual({
      asOf: '2026-12-08T12:00:00.000Z', accounts: 4, signedInLast30Days: 2, signedInLast90Days: 2, everSignedIn: 3, neverSignedIn: 1, startAt: 0,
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

  it('keeps who signed in within N days, or who hasn\'t for N days (never included), or both, reading each user once', async () => {
    directory(onePage(CEM, DAN, ALI, BEA));
    const recorder = setup();

    expect(namesOf((await recorder.callJson('jira_listUsers', { signedInWithinDays: 30 })).data)).toEqual(['ali', 'bea']);
    expect(namesOf((await recorder.callJson('jira_listUsers', { notSignedInForDays: 30 })).data)).toEqual(['cem', 'dan']);
    const between = await recorder.callJson('jira_listUsers', { signedInWithinDays: 30, notSignedInForDays: 7 });
    expect(between.data).toMatchObject({ accounts: 4, matching: 1, users: [{ name: 'bea' }] });
    expect(readRecords()).toHaveLength(4);
  });

  it('skips reading each user\'s record when lastLogin is false, unless a day filter needs it', async () => {
    directory(onePage(CEM, DAN, ALI, BEA));
    const recorder = setup();

    const plain = await recorder.callJson('jira_listUsers', { lastLogin: false });
    expect(plain.data).toEqual({ asOf: '2026-12-08T12:00:00.000Z', accounts: 4, startAt: 0, users: expect.any(Array) });
    expect(namesOf(plain.data)).toEqual(['ali', 'bea', 'cem', 'dan']);
    expect(plain.data.users.some((item: Record<string, unknown>) => 'lastLogin' in item)).toBe(false);
    expect(readRecords()).toEqual([]);

    const filtered = await recorder.callJson('jira_listUsers', { lastLogin: false, signedInWithinDays: 1 });
    expect(namesOf(filtered.data)).toEqual(['ali']);
  });

  it('reads every page of the directory, and returns the users page by page without reading them again', async () => {
    directory({
      '': { values: [ALI, EVE, BEA], nextCursor: 'c2', isLast: false },
      c2: { values: [CEM], nextCursor: 'c3', isLast: false },
      c3: { values: [DAN], isLast: true },
    });
    const recorder = setup();

    const first = await recorder.callJson('jira_listUsers', { maxResults: 3 });
    expect(listCalls()).toEqual([{ cursor: undefined, maxResults: 1000 }, { cursor: 'c2', maxResults: 1000 }, { cursor: 'c3', maxResults: 1000 }]);
    expect(first.data).toMatchObject({ accounts: 4, startAt: 0, nextStartAt: 3, more: 'Shows 3 of 4 users.' });
    expect(namesOf(first.data)).toEqual(['ali', 'bea', 'cem']);

    const rest = await recorder.callJson('jira_listUsers', { maxResults: 3, startAt: 3 });
    expect(namesOf(rest.data)).toEqual(['dan']);
    expect(rest.data).not.toHaveProperty('nextStartAt');
    expect(requests()).toHaveLength(3 + 4);
  });

  it('stops when the time for one call is up, and carries on in the next without reading anyone twice', async () => {
    directory(onePage(ALI, BEA, CEM, DAN, user('fay')), () => {
      clock += 15_000;
    });
    const recorder = setup();

    const first = await recorder.callJson('jira_listUsers', {});
    expect(first.data).toEqual({
      finished: false,
      progress: 'Read the last sign-in of 3 of 5 users so far. Not finished. Call jira_listUsers again with the same arguments to carry on; what\'s read is kept.',
    });

    const second = await recorder.callJson('jira_listUsers', {});
    expect(namesOf(second.data)).toEqual(['ali', 'bea', 'cem', 'dan', 'fay']);
    expect(readRecords()).toEqual(['ali', 'bea', 'cem', 'dan', 'fay']);
    expect(listCalls()).toHaveLength(1);
  });

  it('carries on listing a directory too long to list in one call', async () => {
    const pages: Record<string, DirectoryPage> = { '': { values: [ALI], nextCursor: 'c2', isLast: false }, c2: { values: [BEA], isLast: true } };
    (request as jest.Mock).mockImplementation(async (_config: unknown, options: RequestOptions) => {
      clock += 45_000;
      return pages[String(options.query?.cursor ?? '')];
    });
    const recorder = setup();

    expect((await recorder.callJson('jira_listUsers', { lastLogin: false })).data.progress).toMatch(/^Found 1 users so far\. Not finished\./);
    expect(namesOf((await recorder.callJson('jira_listUsers', { lastLogin: false })).data)).toEqual(['ali', 'bea']);
  });

  it('shares one reading between calls made at the same time', async () => {
    directory(onePage(ALI, BEA, CEM));
    const recorder = setup();

    const [all, recent] = await Promise.all([recorder.callJson('jira_listUsers', {}), recorder.callJson('jira_listUsers', { signedInWithinDays: 30 })]);

    expect([namesOf(all.data), namesOf(recent.data)]).toEqual([['ali', 'bea', 'cem'], ['ali', 'bea']]);
    expect(readRecords()).toHaveLength(3);
  });

  it('reads the directory again once the list is 15 minutes old', async () => {
    directory(onePage(ALI));
    const recorder = setup();

    await recorder.callJson('jira_listUsers', {});
    clock += 14 * 60_000;
    await recorder.callJson('jira_listUsers', {});
    expect(listCalls()).toHaveLength(1);
    clock += 2 * 60_000;
    expect((await recorder.callJson('jira_listUsers', {})).data.asOf).toBe('2026-12-08T12:16:00.000Z');
    expect(listCalls()).toHaveLength(2);
  });
});

describe('jira_listUsers when Jira refuses reads', () => {
  it('tries a user again, then counts them as not read and leaves them out of the day filters', async () => {
    let beaFailures = 0;
    directory(onePage(ALI, BEA, DAN), (name) => {
      if (name === 'dan' || (name === 'bea' && beaFailures++ === 0)) throw apiError(500, 'Internal Server Error');
    });
    const recorder = setup();

    const result = await recorder.callJson('jira_listUsers', {});

    expect(result.data).toMatchObject({ accounts: 3, everSignedIn: 2, neverSignedIn: 0, notRead: 1 });
    expect(result.data.users[2]).toEqual({ name: 'dan', displayName: 'User dan', emailAddress: 'dan@example.com', active: true });
    expect(readRecords().filter((name) => name === 'dan')).toHaveLength(2);
    expect(namesOf((await recorder.callJson('jira_listUsers', { notSignedInForDays: 1 })).data)).toEqual(['bea']);
  });

  it('stops with Jira\'s error when every read fails, and carries on once it works', async () => {
    let expired = true;
    const many = Array.from({ length: 100 }, (_, i) => user(`u${i}`));
    directory(onePage(...many), () => {
      if (expired) throw apiError(401, 'Unauthorized');
    });
    const recorder = setup();

    const refused = await recorder.callJson('jira_listUsers', {});
    expect(refused.success).toBe(false);
    expect(refused.error).toContain('Unauthorized');
    expect(readRecords().length).toBeLessThan(40);

    expired = false;
    expect((await recorder.callJson('jira_listUsers', {})).data).toMatchObject({ accounts: 100, neverSignedIn: 100 });
    expect(listCalls()).toHaveLength(1);
  });

  it('pauses when Jira asks for fewer requests, and says to wait', async () => {
    let limited = true;
    directory(onePage(ALI, BEA), () => {
      if (limited) throw apiError(429, 'Too Many Requests');
    });
    const recorder = setup();

    expect((await recorder.callJson('jira_listUsers', {})).data.progress).toContain('Jira asked for fewer requests: wait a minute, then call jira_listUsers again');
    limited = false;
    expect((await recorder.callJson('jira_listUsers', {})).data).toMatchObject({ accounts: 2, everSignedIn: 2 });
  });
});

describe('jira_exportUsers', () => {
  let folder: string;
  const side = (enabled = true): AttachmentGatewaySide => ({ enabled, roots: [folder], maxBytes: 1024 });

  beforeEach(() => {
    folder = realpathSync.native(mkdtempSync(join(tmpdir(), 'mcp-dc-users-')));
  });

  afterEach(() => rmSync(folder, { recursive: true, force: true }));

  it('saves the matching users as an Excel file in the files folder, reusing what jira_listUsers read', async () => {
    directory(onePage(CEM, DAN, ALI, BEA));
    const recorder = setup(side());

    const listed = await recorder.callJson('jira_listUsers', { maxResults: 1 });
    expect(listed.data.more).toBe('Shows 1 of 4 users. For the whole list, jira_exportUsers saves it as an Excel file with the same filters.');
    const saved = await recorder.callJson('jira_exportUsers', { signedInWithinDays: 30 });

    expect(saved.data).toMatchObject({ accounts: 4, matching: 2, rows: 2 });
    expect(saved.data).not.toHaveProperty('users');
    expect(dirname(saved.data.savedPath)).toBe(folder);
    expect(basename(saved.data.savedPath)).toMatch(/^Jira users \d{4}-\d\d-\d\d\.xlsx$/);
    expect(readRecords()).toHaveLength(4);
  });

  it('never overwrites an earlier file', async () => {
    directory(onePage(ALI));
    const recorder = setup(side());

    await recorder.callJson('jira_exportUsers', {});
    const again = await recorder.callJson('jira_exportUsers', {});

    expect(again.data.savedPath).toMatch(/ \(2\)\.xlsx$/);
    expect(readdirSync(folder)).toHaveLength(2);
  });

  it('saves nothing until every user is read', async () => {
    directory(onePage(ALI, BEA, CEM, DAN), () => {
      clock += 15_000;
    });
    const recorder = setup(side());

    expect((await recorder.callJson('jira_exportUsers', {})).data).toMatchObject({ finished: false, progress: expect.stringContaining('Call jira_exportUsers again') });
    expect(readdirSync(folder)).toEqual([]);
    expect((await recorder.callJson('jira_exportUsers', {})).data.rows).toBe(4);
  });

  it('isn\'t offered, or pointed to, when saving files is off', async () => {
    directory(onePage(ALI, BEA));
    const recorder = setup(side(false));

    expect(recorder.registrar.registeredTools()).toEqual(['jira_listUsers']);
    expect((await recorder.callJson('jira_listUsers', { maxResults: 1 })).data.more).toBe('Shows 1 of 2 users.');
  });
});
