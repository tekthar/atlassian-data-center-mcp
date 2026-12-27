import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { JEMH_CATALOG } from '../../apps/jemh/catalog.js';
import { probeJemh } from '../../apps/jemh/client.js';
import { registerJemhReadTools } from '../../apps/jemh/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

/*
 * Jira lets the caller browse SUP-1 and SUP-2, and not SEC-4. Senders, recipients, subjects and mail addresses
 * appear only in the app's answers, never in the tools'.
 */
interface RequestOptions {
  method: string; url: string; path?: Record<string, unknown>; query?: Record<string, unknown>;
  body?: Record<string, unknown>;
}

const mockedRequest = request as jest.Mock;
const BASE = '/jemh/1.0';
const PROBE = `GET ${BASE}/api/auditing/search`;
const STATUS = `GET ${BASE}/public/status/processing`;
const PROFILES = `GET ${BASE}/public/profile/list`;
const LIST = `GET ${BASE}/ui2/auditing/incomingmail/list/{projectKey}`;
const PAGES = `GET ${BASE}/ui2/auditing/incomingmail/pages/{projectKey}`;
const SEARCH = 'POST /api/2/search';
const ISSUE = 'GET /api/2/issue/{issueIdOrKey}';
const PRIVATE_DATA = /@|example\.com|jane|Invoice overdue|Refund request|password/i;

const apiError = (status: number) => Object.assign(new Error(String(status)), { status });
const BROWSABLE: Record<string, { id: string; summary: string }> = {
  'SUP-1': { id: '10001', summary: 'Printer offline' }, 'SUP-2': { id: '10002', summary: 'VPN drops' },
};
const search = (options: RequestOptions) => {
  const wanted = String(options.body?.jql).match(/[A-Z]+-\d+/g) ?? [];
  const issues = wanted.filter((key) => BROWSABLE[key])
    .map((key) => ({ id: BROWSABLE[key].id, key, fields: { summary: BROWSABLE[key].summary } }));
  return { issues, total: issues.length };
};
const issue = (options: RequestOptions) => {
  const key = String(options.path?.issueIdOrKey).toUpperCase();
  if (!BROWSABLE[key]) throw apiError(404);
  return { id: BROWSABLE[key].id, key, fields: { summary: BROWSABLE[key].summary } };
};

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

const calls = (route: string) =>
  mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);

const mail = (id: number, fields: Record<string, unknown>) => ({
  id, date: '24/Dec/26 9:15 AM', from: 'jane.doe@example.com', subject: 'Invoice overdue', issue: null,
  status: 'PROCESSED', outcome: 'SUCCESS', createdIssues: [], commentedIssues: [], updatedIssues: [],
  preprocessed: false, forwarded: false, reprocessed: false, rejected: false, exception: null, project: 'SUP',
  disableReport: false, ...fields,
});

const MAILS = [
  mail(902, { issue: 'SUP-1', commentedIssues: ['SUP-1'], updatedIssues: ['SEC-4'] }),
  mail(901, { subject: 'Refund request', status: 'HOLD', outcome: 'REJECTED', rejected: true,
    exception: 'Sender jane.doe@example.com is not allowed to create issues' }),
  mail(900, { createdIssues: ['SUP-2'], preprocessed: true }),
];

function setup() {
  const recorder = createRecordingRegistrar();
  registerJemhReadTools(recorder.registrar, {
    instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}

describe('Enterprise Mail Handler for Jira tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(JEMH_CATALOG.tools).sort());
    expect(Object.values(JEMH_CATALOG.tools).every((tool) => tool.access === 'read')).toBe(true);
    expect(JEMH_CATALOG.toolsets.jemh_mail.default).toBe(false);
  });

  it('offers the status and profiles to Jira administrators only, and the mail audit to everyone', () => {
    expect(JEMH_CATALOG.tools.jemh_getStatus.anyOfPermissions).toEqual(['ADMINISTER', 'SYSTEM_ADMIN']);
    expect(JEMH_CATALOG.tools.jemh_listProfiles.anyOfPermissions).toEqual(['ADMINISTER', 'SYSTEM_ADMIN']);
    expect(JEMH_CATALOG.tools.jemh_listIncomingMail.anyOfPermissions).toBeUndefined();
  });

  it('detects the app by a 405 to GET on its one POST search route, and a 404 as not installed', async () => {
    routeRequests({ [PROBE]: apiError(405) });
    await expect(probeJemh(1000)).resolves.toBeUndefined();

    routeRequests({ [PROBE]: apiError(404) });
    await expect(probeJemh(1000)).rejects.toMatchObject({ status: 404 });
  });

  it('reads the processing status, with any mail address in an error replaced', async () => {
    routeRequests({
      [STATUS]: {
        lastMessageReceived: '24/Dec/26 9:15 AM', lastMessageReceivedError: null, messageReceivedInLastHour: true,
        lastMessageSent: '23/Dec/26 5:02 PM', lastMessageSentError: 'Relay denied for jane.doe@example.com',
        jemhEventListenerEnabled: true, daysSinceLastMessageReceived: 0, hoursSinceLastMessageReceived: 0,
        minutesSinceLastMessageReceived: 12, daysSinceLastMessageSent: 0, hoursSinceLastMessageSent: 16,
        minutesSinceLastMessageSent: 973, jiraOutboundMailServerDefined: true, jiraOutboundMailEnabled: false,
      },
    });

    const { data } = await setup().callJson('jemh_getStatus', {});

    expect(data).toEqual({
      lastMailReceived: '24/Dec/26 9:15 AM', sinceLastMailReceived: { days: 0, hours: 0, minutes: 12 },
      mailReceivedInLastHour: true, lastMailSent: '23/Dec/26 5:02 PM',
      sinceLastMailSent: { days: 0, hours: 16, minutes: 13 }, lastSendError: 'Relay denied for an email address',
      notificationListenerEnabled: true, jiraOutgoingMailServerDefined: true, jiraOutgoingMailEnabled: false,
    });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('lists the profiles by id, name and description', async () => {
    routeRequests({
      [PROFILES]: [
        { id: 1, name: 'Support inbox', desc: 'Mail to support@example.com becomes SUP issues' },
        { id: 2, name: 'Sales', desc: '' },
      ],
    });

    const { data } = await setup().callJson('jemh_listProfiles', {});

    expect(data).toEqual({
      total: 2,
      profiles: [
        { id: 1, name: 'Support inbox', description: 'Mail to an email address becomes SUP issues' },
        { id: 2, name: 'Sales' },
      ],
    });
  });

  it('explains a refusal to anyone JEMH doesn\'t count as its administrator', async () => {
    routeRequests({ [PROFILES]: apiError(401) });

    const result = await setup().call('jemh_listProfiles', {});

    expect(result.isError).toBe(true);
    expect(JSON.stringify(result.content))
      .toContain('JEMH refused this (401): JEMH answers only system administrators');
  });

  it('reads a project\'s mail newest first, without senders or subjects, naming only browsable issues', async () => {
    routeRequests({ [LIST]: MAILS, [PAGES]: 4, [SEARCH]: search });

    const { data } = await setup().callJson('jemh_listIncomingMail', { projectKey: 'sup' });

    expect(data).toEqual({
      projectKey: 'SUP', page: 1, pages: 4,
      mails: [
        { id: 902, received: '24/Dec/26 9:15 AM', project: 'SUP', status: 'PROCESSED', outcome: 'SUCCESS',
          issue: 'SUP-1', commentedIssues: ['SUP-1'], issuesHidden: 1 },
        { id: 901, received: '24/Dec/26 9:15 AM', project: 'SUP', status: 'HOLD', outcome: 'REJECTED', rejected: true,
          error: 'Sender an email address is not allowed to create issues' },
        { id: 900, received: '24/Dec/26 9:15 AM', project: 'SUP', status: 'PROCESSED', outcome: 'SUCCESS',
          createdIssues: ['SUP-2'], preprocessed: true },
      ],
    });
    expect(calls(LIST)[0][1].path).toEqual({ projectKey: 'SUP' });
    expect(calls(LIST)[0][1].query).toEqual({ orderBy: 'ID', sortBy: 'DESC', selectedPage: 1, rowsPerPage: 25 });
    expect(calls(SEARCH)[0][1].body).toMatchObject({ jql: 'key in (SUP-1, SEC-4, SUP-2)' });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
    expect(JSON.stringify(data)).not.toContain('SEC-4');
  });

  it('sends one filter as JEMH\'s search, with the days and page asked for', async () => {
    routeRequests({ [LIST]: [], [PAGES]: 0, [SEARCH]: search });

    await setup().callJson('jemh_listIncomingMail', {
      projectKey: 'SUP', outcome: 'REJECTED', fromDate: '2026-12-01', toDate: '2026-12-24', page: 2, limit: 10,
    });

    expect(calls(LIST)[0][1].query).toEqual({
      orderBy: 'OUTCOME', query: 'REJECTED', fromDate: '2026-12-01', toDate: '2026-12-24', sortBy: 'DESC',
      selectedPage: 2, rowsPerPage: 10,
    });
  });

  it('filters by an issue only once Jira shows it to the caller', async () => {
    routeRequests({ [LIST]: [MAILS[0]], [PAGES]: 1, [SEARCH]: search, [ISSUE]: issue });
    const tools = setup();

    await tools.callJson('jemh_listIncomingMail', { projectKey: 'SUP', issueKey: 'sup-1' });
    expect(calls(LIST)[0][1].query).toMatchObject({ orderBy: 'ISSUE_KEY', query: 'SUP-1' });

    mockedRequest.mockClear();
    const refused = await tools.call('jemh_listIncomingMail', { projectKey: 'SEC', issueKey: 'SEC-4' });
    expect(refused.isError).toBe(true);
    expect(JSON.stringify(refused.content)).toContain('Jira found no issue SEC-4, or you may not browse it.');
    expect(calls(LIST)).toHaveLength(0);
  });

  it('refuses more than one filter, before asking JEMH', async () => {
    routeRequests({ [LIST]: [], [PAGES]: 0 });

    const result = await setup().call('jemh_listIncomingMail', {
      projectKey: 'SUP', outcome: 'REJECTED', status: 'HOLD',
    });

    expect(result.isError).toBe(true);
    expect(JSON.stringify(result.content))
      .toContain('Filter by one of issueKey, outcome, status or profileId at a time.');
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('says when JEMH\'s audit of incoming mail is off, and when it refuses the project', async () => {
    const tools = setup();
    routeRequests({ [LIST]: apiError(423), [PAGES]: apiError(423) });
    const off = await tools.call('jemh_listIncomingMail', { projectKey: 'SUP' });
    expect(JSON.stringify(off.content)).toContain('JEMH keeps no audit of incoming mail');

    routeRequests({ [LIST]: apiError(401), [PAGES]: apiError(401) });
    const refused = await tools.call('jemh_listIncomingMail', { projectKey: 'SUP' });
    expect(refused.isError).toBe(true);
    expect(JSON.stringify(refused.content)).toContain('the project\'s administrators');
  });

  it('only ever sends GET requests to JEMH', async () => {
    routeRequests({ [STATUS]: {}, [PROFILES]: [], [LIST]: MAILS, [PAGES]: 1, [SEARCH]: search });
    const tools = setup();

    await tools.callJson('jemh_getStatus', {});
    await tools.callJson('jemh_listProfiles', {});
    await tools.callJson('jemh_listIncomingMail', { projectKey: 'SUP' });

    const appCalls = mockedRequest.mock.calls.filter((call) => String(call[1].url).startsWith(BASE));
    expect(appCalls.length).toBe(4);
    expect(appCalls.every((call) => call[1].method === 'GET')).toBe(true);
  });
});
