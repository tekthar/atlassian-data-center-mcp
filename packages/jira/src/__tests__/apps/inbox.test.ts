import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { INBOX_CATALOG } from '../../apps/inbox/catalog.js';
import { registerInboxReadTools } from '../../apps/inbox/read-tools.js';
import { registerInboxWriteTools } from '../../apps/inbox/write-tools.js';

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

const BASE = '/inbox/1.0';
const ISSUE = 'GET /api/2/issue/{issueIdOrKey}';

/** Answers `METHOD url` routes; a route holding a function is called with the options. */
function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return route;
  });
}

const sent = (method: string, url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions)
  .filter((options) => options.method === method && options.url === url);

function setup() {
  const recorder = createRecordingRegistrar();
  const context = { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 };
  registerInboxReadTools(recorder.registrar, context);
  registerInboxWriteTools(recorder.registrar, context);
  return recorder;
}

const card = (id: number, opened: boolean, extra: Record<string, unknown> = {}) => ({
  id, type: 'COMMENTED', opened, starred: false, reminder: false, approvalPending: false, jsd: false, inactive: false,
  actor: { userName: 'anna', displayName: 'Anna Berg', avatarUrl: 'https://jira.example.com/a.png' },
  issue: { key: 'PROJ-12', id: 10010, statusName: 'In Progress', iconUrl: 'x', statusCategoryKey: 'indeterminate' },
  header: '<b>Anna Berg</b> commented on <a href="/browse/PROJ-12">PROJ-12</a>',
  text: '<p>Can you check the &lt;login&gt; page?</p><p>Thanks &amp; regards</p>',
  timeAgo: '5 minutes ago', stats: { numComments: 1, numUpdates: 0, numWorkLogs: 0 }, approvalState: 'APPROVAL_NOT_AVAILABLE',
  ...extra,
});

const menu = (menuAction: string) => ({
  base: { menuAction, baseUrl: 'https://jira.example.com' }, page: 0, pageSize: 25,
  cards: [card(41, false), card(40, true, { type: 'ASSIGNED_TO_YOU', text: '' })],
  starredCards: [], reminderCards: [card(7, false, { type: 'REMINDER', reminder: true, text: 'Follow up with the vendor' })], approvalsCards: [],
});

describe('Inbox for Jira tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool in a toolset that is off by default, opening the inbox as a write', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(INBOX_CATALOG.tools).sort());
    expect(INBOX_CATALOG.toolsets.inbox_messages.default).toBe(false);
    expect(INBOX_CATALOG.tools.inbox_openInbox.access).toBe('write');
    expect(Object.keys(INBOX_CATALOG.tools).filter((name) => /message|notify/i.test(name) && name !== 'inbox_getIssueMessages')).toEqual([]);
  });

  it('counts unread messages', async () => {
    routeRequests({ [`GET ${BASE}/message/count/unread`]: { count: 3 } });

    expect((await setup().callJson('inbox_getUnreadCount')).data).toEqual({ unread: 3 });
  });

  it('opens the inbox, reading messages as plain text, and says it marked them all read', async () => {
    routeRequests({ [`GET ${BASE}/message/list/{page}`]: menu('MARK_AS_READ') });

    const { data } = await setup().callJson('inbox_openInbox', {});

    expect(sent('GET', `${BASE}/message/list/{page}`)[0].path).toEqual({ page: 0 });
    expect(data.messages[0]).toEqual({
      id: 41, type: 'COMMENTED', read: false, issueKey: 'PROJ-12', issueStatus: 'In Progress', from: 'Anna Berg', when: '5 minutes ago',
      header: 'Anna Berg commented on PROJ-12', text: 'Can you check the <login> page? Thanks & regards',
    });
    expect(data.messages[1]).not.toHaveProperty('text');
    expect(data).toMatchObject({ unreadBeforeOpening: 1, markedAllRead: true, pageSize: 25 });
    expect(data.reminders[0]).toMatchObject({ id: 7, reminder: true, text: 'Follow up with the vendor' });
  });

  it('says nothing was marked when the user keeps messages unread', async () => {
    routeRequests({ [`GET ${BASE}/message/list/{page}`]: menu('STAY_UNREAD') });

    const { data } = await setup().callJson('inbox_openInbox', { page: 2 });

    expect(sent('GET', `${BASE}/message/list/{page}`)[0].path).toEqual({ page: 2 });
    expect(data.markedAllRead).toBe(false);
  });

  it('reads one issue\'s messages by its id without marking them', async () => {
    routeRequests({ [ISSUE]: { id: '10010', key: 'PROJ-12' }, [`GET ${BASE}/message/inactive/{issueId}`]: { cards: [card(41, false)], watchEnabled: true } });

    const { data } = await setup().callJson('inbox_getIssueMessages', { issueKey: 'PROJ-12' });

    expect(sent('GET', `${BASE}/message/inactive/{issueId}`)[0].path).toEqual({ issueId: '10010' });
    expect(data).toMatchObject({ issueKey: 'PROJ-12', messages: [{ id: 41, read: false }] });
    expect(mockedRequest.mock.calls.map((call) => (call[1] as RequestOptions).method)).toEqual(['GET', 'GET']);
  });

  describe('inbox_markRead', () => {
    it('marks messages read one at a time and says Inbox now keeps messages unread on open', async () => {
      routeRequests({ [`POST ${BASE}/message/{id}/read`]: '' });

      const { data } = await setup().callJson('inbox_markRead', { messageIds: [41, 40] });

      expect(sent('POST', `${BASE}/message/{id}/read`).map((options) => [options.path, options.query]))
        .toEqual([[{ id: 41 }, { flag: true }], [{ id: 40 }, { flag: true }]]);
      expect(data).toEqual({ messageIds: [41, 40], read: true, stayUnreadOnOpen: true });
    });

    it('marks one unread', async () => {
      routeRequests({ [`POST ${BASE}/message/{id}/read`]: '' });

      await setup().callJson('inbox_markRead', { messageIds: [41], read: false });

      expect(sent('POST', `${BASE}/message/{id}/read`)[0].query).toEqual({ flag: false });
    });

    it('marks every message read', async () => {
      routeRequests({ [`POST ${BASE}/message/markallread`]: '' });

      expect((await setup().callJson('inbox_markRead', { all: true })).data).toEqual({ markedAllRead: true });
    });

    it.each([
      [{}, 'Give messageIds or all: true, not both.'],
      [{ all: true, messageIds: [1] }, 'Give messageIds or all: true, not both.'],
      [{ all: true, read: false }, 'Inbox can mark every message read, but not every message unread.'],
    ])('refuses %j', async (args, error) => {
      expect(await setup().callJson('inbox_markRead', args)).toEqual({ success: false, error });
      expect(mockedRequest).not.toHaveBeenCalled();
    });
  });

  describe('reminders', () => {
    it('sets a reminder in a while, in Inbox\'s own time expression', async () => {
      routeRequests({ [ISSUE]: { id: '10010', key: 'PROJ-12' }, [`POST ${BASE}/reminder/{issueId}`]: '' });

      const { data } = await setup().callJson('inbox_setReminder', { issueKey: 'PROJ-12', in: '3 d', text: 'Follow up' });

      expect(sent('POST', `${BASE}/reminder/{issueId}`)[0]).toMatchObject({ path: { issueId: '10010' }, query: { in: '3d', text: 'Follow up' } });
      expect(data).toEqual({ issueKey: 'PROJ-12', in: '3d', text: 'Follow up', set: true });
    });

    it('sets a reminder at a time, as epoch milliseconds', async () => {
      routeRequests({ [ISSUE]: { id: '10010', key: 'PROJ-12' }, [`POST ${BASE}/reminder/{issueId}`]: '' });
      const at = new Date(Date.now() + 86_400_000).toISOString();

      await setup().callJson('inbox_setReminder', { issueKey: 'PROJ-12', at });

      expect(sent('POST', `${BASE}/reminder/{issueId}`)[0].query).toEqual({ dateTime: Date.parse(at), text: '' });
    });

    it.each([
      [{ issueKey: 'PROJ-12' }, 'Give in (such as 2h or 3d) or at (an ISO date and time), not both.'],
      [{ issueKey: 'PROJ-12', in: '2h', at: '2030-01-01T09:00:00Z' }, 'Give in (such as 2h or 3d) or at (an ISO date and time), not both.'],
      [{ issueKey: 'PROJ-12', at: '2020-01-01T09:00:00Z' }, 'at is in the past.'],
    ])('refuses %j', async (args, error) => {
      expect(await setup().callJson('inbox_setReminder', args)).toEqual({ success: false, error });
      expect(mockedRequest).not.toHaveBeenCalled();
    });

    it('rejects a time expression Inbox can\'t read', async () => {
      await expect(setup().callJson('inbox_setReminder', { issueKey: 'PROJ-12', in: 'tomorrow' })).rejects.toThrow();
    });

    it('reads the pending reminder, with its due date', async () => {
      routeRequests({ [ISSUE]: { id: '10010', key: 'PROJ-12' }, [`GET ${BASE}/reminder/{issueId}`]: { ID: 5, issueId: 10010, userId: 3, text: 'Follow up', triggerDate: 1796112000000, triggered: false } });

      const { data } = await setup().callJson('inbox_getReminder', { issueKey: 'PROJ-12' });

      expect(data).toEqual({ issueKey: 'PROJ-12', reminder: { due: new Date(1796112000000).toISOString(), text: 'Follow up' } });
    });

    it('answers null when there is no reminder', async () => {
      routeRequests({ [ISSUE]: { id: '10010', key: 'PROJ-12' }, [`GET ${BASE}/reminder/{issueId}`]: '' });

      expect((await setup().callJson('inbox_getReminder', { issueKey: 'PROJ-12' })).data).toEqual({ issueKey: 'PROJ-12', reminder: null });
    });

    it('deletes the reminder', async () => {
      routeRequests({ [ISSUE]: { id: '10010', key: 'PROJ-12' }, [`DELETE ${BASE}/reminder/{issueId}`]: '' });

      expect((await setup().callJson('inbox_deleteReminder', { issueKey: 'PROJ-12' })).data).toEqual({ issueKey: 'PROJ-12', deleted: true });
    });
  });

  it('explains a 403 on a reminder', async () => {
    routeRequests({
      [ISSUE]: { id: '10010', key: 'PROJ-12' },
      [`POST ${BASE}/reminder/{issueId}`]: Object.assign(new Error('Forbidden'), { status: 403 }),
    });

    const result = await setup().callJson('inbox_setReminder', { issueKey: 'PROJ-12', in: '2h' });

    expect(result.success).toBe(false);
    expect(JSON.stringify(result)).toContain('Reminders need you to browse the issue');
  });
});
