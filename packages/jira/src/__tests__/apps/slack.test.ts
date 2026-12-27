import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { SLACK_CATALOG } from '../../apps/slack/catalog.js';
import { probeSlack } from '../../apps/slack/client.js';
import { registerSlackReadTools } from '../../apps/slack/read-tools.js';
import { slackText, slackTime } from '../../apps/slack/shape.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

/*
 * Jira lets the caller browse TEAM-1 and answers 404 for SEC-4. Slack ids (T…, C…, D…, U…, B…), Slack user
 * names, avatars, Jira user keys and email addresses appear only in the app's answers, never in the tools'.
 */
interface RequestOptions { method: string; url: string; path?: Record<string, unknown> }

const mockedRequest = request as jest.Mock;
const BASE = '/slack/1.0';
const INFO = `GET ${BASE}/info`;
const MENTIONS = `GET ${BASE}/issue-mentions/{issueKey}`;
const PANEL = `GET ${BASE}/issuepanel/data/{issueKey}`;
const CONNECTION = `GET ${BASE}/connection`;
const ISSUE = 'GET /api/2/issue/{issueIdOrKey}';
const PRIVATE_DATA = /\b[TCDUB]0[A-Z0-9]{5,}\b|JIRAUSER|jane\.doe|avatar|a1b2c3|example\.com|hooks|xoxb/i;

const apiError = (status: number) => Object.assign(new Error(String(status)), { status });
const issue = (options: RequestOptions) => {
  if (String(options.path?.issueIdOrKey).toUpperCase() !== 'TEAM-1') throw apiError(404);
  return { id: '10001', key: 'TEAM-1', fields: { summary: 'Checkout fails on Safari' } };
};

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

const urls = () => mockedRequest.mock.calls.map((call) => `${call[1].method} ${call[1].url}`);

const author = (displayName: string, bot = false) => ({
  id: 'U0JANE42', name: 'jane.doe', teamId: 'T0ACME01', bot, displayName, avatarHash: 'a1b2c3',
  icon: 'https://avatars.example.com/jane.png', key: { teamId: 'T0ACME01', userId: 'U0JANE42' },
});
const channel = (conversation: Record<string, unknown>) => ({
  key: { userId: 'JIRAUSER10', teamId: 'T0ACME01', channelId: 'C0PAY001' },
  teamName: 'Acme', conversation: { id: 'C0PAY001', topic: { value: 'Payments' }, ...conversation },
});
const mention = (ts: string, text: string, conversation: Record<string, unknown>, by = author('Jane Doe')) => ({
  message: { teamId: 'T0ACME01', channelId: 'C0PAY001', text, user: 'U0JANE42', ts },
  channel: channel(conversation), user: by, localizedMessageDate: '24/Dec/26 10:00 AM',
});

const MENTION_LIST = [
  mention('1798106400.000100',
    'Seen on <https://shop.example.com/cart|the cart> too, ask <mailto:jane.doe@example.com|jane.doe@example.com>',
    { name: 'payments', private: false }),
  mention('1798192800.000200', '<!here> TEAM-1 is fixed in <#C0REL001|release> &amp; deployed, thanks <@U0RAVI07|ravi>',
    { name: 'payments-oncall', private: true }, author('Deploy bot', true)),
  mention('1798020000.000300', 'Can you look at TEAM-1? Call <tel:+15550100|555-0100>', { im: true, user: 'U0RAVI07' }),
];

const WORKSPACES = {
  workspaces: [
    { teamName: 'Acme', teamId: 'T0ACME01', appConfigurationUrl: 'https://api.slack.com/apps/A0APP001',
      botUserId: 'U0BOT001', botUserName: 'jira', connectionError: null },
    { teamName: 'Acme Partners', teamId: 'T0PART02', botUserId: 'U0BOT002', connectionError: 'invalid_auth' },
  ],
};

const panel = (dedicatedChannel: unknown, userCanAccessChannel: boolean) => ({
  isProjectAdmin: false, isAdmin: false, isLoggedIn: true, projectKey: 'TEAM', issueKey: 'TEAM-1',
  dedicatedChannel, canAssignChannel: false, userCanAccessChannel,
  notConfirmedLinks: [{ teamName: 'Acme Partners', teamId: 'T0PART02', botUserId: 'U0BOT002' }],
});
const DEDICATED = { issueId: 10001, name: 'inc-team-1', teamId: 'T0ACME01', channelId: 'C0INC001', key: 'C0INC001',
  privateChannel: true, creator: 'JIRAUSER10' };

function setup() {
  const recorder = createRecordingRegistrar();
  registerSlackReadTools(recorder.registrar, {
    instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}

describe('Slack for Jira tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(SLACK_CATALOG.tools).sort());
    expect(Object.values(SLACK_CATALOG.tools).every((tool) => tool.access === 'read')).toBe(true);
    expect(SLACK_CATALOG.toolsets.slack_issues.default).toBe(false);
  });

  it('detects the app by its version, which it gives anyone', async () => {
    routeRequests({ [INFO]: { name: 'Slack for Jira Data Center', version: '5.0.4' } });
    await expect(probeSlack(1000)).resolves.toEqual({ name: 'Slack for Jira Data Center', version: '5.0.4' });

    routeRequests({ [INFO]: apiError(404) });
    await expect(probeSlack(1000)).rejects.toMatchObject({ status: 404 });
  });

  it('reads the messages that mention an issue, newest first, as plain text and by Slack display name', async () => {
    routeRequests({ [ISSUE]: issue, [MENTIONS]: MENTION_LIST });

    const { data } = await setup().callJson('slack_getIssueMentions', { issueKey: 'team-1' });

    expect(data).toEqual({
      issueKey: 'TEAM-1', summary: 'Checkout fails on Safari', total: 3,
      mentions: [
        { workspace: 'Acme', channel: 'payments-oncall', privateChannel: true, author: 'Deploy bot', bot: true,
          postedAt: '2026-12-25T10:00:00.000Z', text: '@here TEAM-1 is fixed in #release & deployed, thanks @ravi' },
        { workspace: 'Acme', channel: 'payments', author: 'Jane Doe', postedAt: '2026-12-24T10:00:00.000Z',
          text: 'Seen on the cart (https://shop.example.com/cart) too, ask an email address' },
        { workspace: 'Acme', directMessage: true, author: 'Jane Doe', postedAt: '2026-12-23T10:00:00.000Z',
          text: 'Can you look at TEAM-1? Call a phone number' },
      ],
    });
    const appCall = mockedRequest.mock.calls.find((call) => call[1].url.startsWith(BASE));
    expect(appCall?.[1].path).toEqual({ issueKey: 'TEAM-1' });
    expect(JSON.stringify(data).replace('shop.example.com', '')).not.toMatch(PRIVATE_DATA);
  });

  it('gives only the newest messages asked for, and counts the rest', async () => {
    routeRequests({ [ISSUE]: issue, [MENTIONS]: MENTION_LIST });

    const { data } = await setup().callJson('slack_getIssueMentions', { issueKey: 'TEAM-1', limit: 1 });

    expect(data).toMatchObject({ total: 3, mentionsNotListed: 2, mentions: [{ channel: 'payments-oncall' }] });
  });

  it('refuses an issue Jira doesn\'t let the caller browse before asking the app', async () => {
    routeRequests({ [ISSUE]: issue, [MENTIONS]: MENTION_LIST, [PANEL]: panel(DEDICATED, true) });
    const tools = setup();

    for (const tool of ['slack_getIssueMentions', 'slack_getIssueChannel']) {
      const result = await tools.call(tool, { issueKey: 'SEC-4' });
      expect(result.isError).toBe(true);
      expect(JSON.stringify(result.content)).toContain('Jira found no issue SEC-4, or you may not browse it.');
    }
    expect(urls().every((url) => url === ISSUE)).toBe(true);
  });

  it('names a private dedicated channel only when the caller\'s own Slack account can open it', async () => {
    routeRequests({ [ISSUE]: issue, [PANEL]: panel(DEDICATED, true), [CONNECTION]: WORKSPACES });
    const tools = setup();

    const open = (await tools.callJson('slack_getIssueChannel', { issueKey: 'TEAM-1' })).data;
    expect(open).toEqual({
      issueKey: 'TEAM-1', summary: 'Checkout fails on Safari',
      dedicatedChannel: { workspace: 'Acme', name: 'inc-team-1', privateChannel: true, youCanOpen: true },
      workspacesYouHaveNotLinked: ['Acme Partners'],
    });

    routeRequests({ [ISSUE]: issue, [PANEL]: panel(DEDICATED, false), [CONNECTION]: WORKSPACES });
    const closed = (await tools.callJson('slack_getIssueChannel', { issueKey: 'TEAM-1' })).data;
    expect(closed).toMatchObject({
      dedicatedChannel: { workspace: 'Acme', privateChannel: true, nameHidden: true, youCanOpen: false },
    });
    expect(JSON.stringify(closed)).not.toContain('inc-team-1');
    expect(JSON.stringify([open, closed])).not.toMatch(PRIVATE_DATA);
  });

  it('names a public dedicated channel, and says when an issue has none', async () => {
    const publicChannel = panel({ ...DEDICATED, privateChannel: false }, false);
    routeRequests({ [ISSUE]: issue, [PANEL]: publicChannel, [CONNECTION]: WORKSPACES });
    const tools = setup();
    expect((await tools.callJson('slack_getIssueChannel', { issueKey: 'TEAM-1' })).data).toMatchObject({
      dedicatedChannel: { workspace: 'Acme', name: 'inc-team-1', youCanOpen: false },
    });

    const noChannel = { ...panel(null, false), notConfirmedLinks: [] };
    routeRequests({ [ISSUE]: issue, [PANEL]: noChannel, [CONNECTION]: WORKSPACES });
    expect((await tools.callJson('slack_getIssueChannel', { issueKey: 'TEAM-1' })).data).toEqual({
      issueKey: 'TEAM-1', summary: 'Checkout fails on Safari', noDedicatedChannel: true,
    });
  });

  it('lists the linked workspaces by name, with any connection error, and nothing else', async () => {
    routeRequests({ [CONNECTION]: WORKSPACES });

    const { data } = await setup().callJson('slack_listWorkspaces', {});

    expect(data).toEqual({
      total: 2, workspaces: [{ name: 'Acme' }, { name: 'Acme Partners', connectionError: 'invalid_auth' }],
    });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('sends only GET requests to the app', async () => {
    routeRequests({
      [ISSUE]: issue, [MENTIONS]: MENTION_LIST, [PANEL]: panel(DEDICATED, true), [CONNECTION]: WORKSPACES,
    });
    const tools = setup();
    await tools.callJson('slack_getIssueMentions', { issueKey: 'TEAM-1' });
    await tools.callJson('slack_getIssueChannel', { issueKey: 'TEAM-1' });
    await tools.callJson('slack_listWorkspaces', {});

    expect(mockedRequest.mock.calls.every((call) => call[1].method === 'GET')).toBe(true);
  });

  it('turns Slack\'s markup into plain text and its timestamps into times', () => {
    expect(slackText('<https://a.example.com>, <https://b.example.com|b>, <#C0X|general>, <#C0Y>, <@U0Z>')).toBe(
      'https://a.example.com, b (https://b.example.com), #general, #a channel, @someone');
    expect(slackText('<!subteam^S0QA01|@qa> and <!channel>: 1 &lt; 2 &amp;&amp; 3 &gt; 2'))
      .toBe('@qa and @channel: 1 < 2 && 3 > 2');
    expect(slackText('   ')).toBeUndefined();
    expect(slackTime('1798106400.000100')).toBe('2026-12-24T10:00:00.000Z');
    expect(slackTime('soon')).toBeUndefined();
  });
});
