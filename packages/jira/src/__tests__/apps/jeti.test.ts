import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { JETI_CATALOG } from '../../apps/jeti/catalog.js';
import { registerJetiReadTools } from '../../apps/jeti/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  query?: Record<string, unknown>;
}

const BASE = '/jeti/1.0';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return route;
  });
}

const sent = (url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.url === url);
const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

function setup() {
  const recorder = createRecordingRegistrar();
  registerJetiReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const OUTGOING = {
  issueId: 10010, subject: 'Re: [SUP-12] Cannot log in', format: 'html',
  body: '<p>Hello Anna,</p><p>We reset your password &amp; unlocked the account.</p>',
  to: 'anna@customer.example', cc: '', bcc: null, from: 'support@example.com', attachments: 'steps.pdf',
  actorUserKey: 'JIRAUSER10100', type: 'OUTGOING', source: 'OPERATION', date: 'Mon Nov 30 09:12:00 UTC 2026',
};
const INCOMING = {
  issueId: 10010, subject: 'Re: [SUP-12] Cannot log in', format: 'text', body: 'Thanks, it works now.',
  to: 'support@example.com', from: 'anna@customer.example', type: 'INCOMING_COMMENT', source: '-', date: 'Mon Nov 30 10:02:00 UTC 2026',
};

describe('Email This Issue tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(JETI_CATALOG.tools).sort());
    expect(Object.values(JETI_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(JETI_CATALOG.toolsets.jeti_emails.default).toBe(false);
  });

  it('reads an issue\'s emails as plain text, with dates in the app\'s format and the issue key in capitals', async () => {
    routeRequests({ [`GET ${BASE}/email/query`]: [OUTGOING, INCOMING] });

    const { data } = await setup().callJson('jeti_getIssueEmails', { issueKey: 'sup-12', from: '2026-11-01', to: '2026-11-30' });

    expect(sent(`${BASE}/email/query`)[0].query).toEqual({ issueKey: 'SUP-12', from: '01/11/2026', to: '30/11/2026', limit: 20 });
    expect(data.issueKey).toBe('SUP-12');
    expect(data.count).toBe(2);
    expect(data.limitReached).toBeUndefined();
    expect(data.emails[0]).toEqual({
      type: 'OUTGOING', source: 'OPERATION', date: 'Mon Nov 30 09:12:00 UTC 2026', from: 'support@example.com', to: 'anna@customer.example',
      subject: 'Re: [SUP-12] Cannot log in', text: 'Hello Anna, We reset your password & unlocked the account.',
      attachments: 'steps.pdf', senderKey: 'JIRAUSER10100',
    });
    expect(data.emails[1]).toMatchObject({ type: 'INCOMING_COMMENT', from: 'anna@customer.example', text: 'Thanks, it works now.' });
  });

  it('passes the kind and way of sending on, cuts long text, and says when the limit was reached', async () => {
    routeRequests({ [`GET ${BASE}/email/query`]: [{ ...INCOMING, body: 'x'.repeat(50) }] });

    const { data } = await setup().callJson('jeti_getIssueEmails', { issueKey: 'SUP-12', type: 'OUTGOING', source: 'WORKFLOW', limit: 1, bodyChars: 10 });

    expect(sent(`${BASE}/email/query`)[0].query).toEqual({ issueKey: 'SUP-12', type: 'OUTGOING', source: 'WORKFLOW', limit: 1 });
    expect(data.emails[0]).toMatchObject({ text: 'xxxxxxxxxx', textTruncated: true });
    expect(data.limitReached).toBe(true);
  });

  it('leaves the text out when asked', async () => {
    routeRequests({ [`GET ${BASE}/email/query`]: [OUTGOING] });

    const { data } = await setup().callJson('jeti_getIssueEmails', { issueKey: 'SUP-12', bodyChars: 0 });

    expect(data.emails[0]).not.toHaveProperty('text');
    expect(data.emails[0].subject).toBe('Re: [SUP-12] Cannot log in');
  });

  it.each([
    [{ issueKey: 'SUP-12', from: '2026-12-01', to: '2026-11-01' }, 'from is after to.'],
  ])('refuses %j before calling the app', async (args, error) => {
    expect(await setup().callJson('jeti_getIssueEmails', args)).toEqual({ success: false, error });
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('rejects a date that isn\'t YYYY-MM-DD and an unknown kind', async () => {
    await expect(setup().callJson('jeti_getIssueEmails', { issueKey: 'SUP-12', from: '30/11/2026' })).rejects.toThrow();
    await expect(setup().callJson('jeti_getIssueEmails', { issueKey: 'SUP-12', type: 'SENT' })).rejects.toThrow();
  });

  it('explains a refusal as a missing issue or Email This Issue\'s own permission', async () => {
    routeRequests({ [`GET ${BASE}/email/query`]: apiError(403) });

    const result = await setup().callJson('jeti_getIssueEmails', { issueKey: 'SUP-404' });

    expect(result.success).toBe(false);
    expect(JSON.stringify(result)).toContain('Issue SUP-404 may not exist');
  });

  it('explains a 401 as the app\'s license', async () => {
    routeRequests({ [`GET ${BASE}/email/stat`]: apiError(401) });

    expect(JSON.stringify(await setup().callJson('jeti_countIssueEmails', { issueKey: 'SUP-12' }))).toContain('license');
  });

  it('counts an issue\'s emails', async () => {
    routeRequests({ [`GET ${BASE}/email/stat`]: 7 });

    const { data } = await setup().callJson('jeti_countIssueEmails', { issueKey: 'sup-12' });

    expect(sent(`${BASE}/email/stat`)[0].query).toEqual({ issueKey: 'SUP-12' });
    expect(data).toEqual({ issueKey: 'SUP-12', emails: 7 });
  });

  it('lists the templates for an issue, the primary one first, without their bodies', async () => {
    routeRequests({
      [`GET ${BASE}/email/template`]: [
        { id: 3, name: 'Customer reply', description: 'Default reply', subject: 'Re: $!issue.summary', html: '<p>$body</p>', text: '$body', labels: 'support', theme: 'DEFAULT' },
        { id: 5, name: 'Resolution notice', subject: 'Resolved: $!issue.key', html: '<p>Done</p>', labels: 'support,closing' },
      ],
    });

    const { data } = await setup().callJson('jeti_getEmailTemplates', { issueKey: 'SUP-12' });

    expect(sent(`${BASE}/email/template`)[0].query).toEqual({ issueIdOrKey: 'SUP-12' });
    expect(data.templates).toEqual([
      { id: 3, name: 'Customer reply', primary: true, description: 'Default reply', subject: 'Re: $!issue.summary', labels: 'support' },
      { id: 5, name: 'Resolution notice', subject: 'Resolved: $!issue.key', labels: 'support,closing' },
    ]);
  });

  it('lists the sender addresses with the preselected one and where each is set', async () => {
    routeRequests({
      [`GET ${BASE}/email/from`]: {
        outgoingConnectionAvailable: true,
        fromAddresses: [
          { fromAddress: 'support@example.com', sourceConfiguration: 'JETI_OUTGOING_SETTING', selected: true },
          { fromAddress: 'jira@example.com', sourceConfiguration: 'JIRA_OUTGOING_SETTING', selected: false },
          { fromAddress: 'team@example.com', sourceConfiguration: 'SOMETHING_NEW' },
        ],
      },
    });

    const { data } = await setup().callJson('jeti_getFromAddresses', { issueKey: 'SUP-12' });

    expect(sent(`${BASE}/email/from`)[0].query).toEqual({ issueIdOrKey: 'SUP-12' });
    expect(data).toEqual({
      issueKey: 'SUP-12',
      outgoingConnectionAvailable: true,
      addresses: [
        { address: 'support@example.com', preselected: true, setIn: 'an Email This Issue outgoing connection' },
        { address: 'jira@example.com', setIn: 'Jira\'s outgoing mail server' },
        { address: 'team@example.com', setIn: 'SOMETHING_NEW' },
      ],
    });
  });

  it('only ever reads', async () => {
    routeRequests({ [`GET ${BASE}/email/query`]: [], [`GET ${BASE}/email/stat`]: 0, [`GET ${BASE}/email/template`]: [], [`GET ${BASE}/email/from`]: {} });
    const recorder = setup();

    await recorder.callJson('jeti_getIssueEmails', { issueKey: 'SUP-12' });
    await recorder.callJson('jeti_countIssueEmails', { issueKey: 'SUP-12' });
    await recorder.callJson('jeti_getEmailTemplates', { issueKey: 'SUP-12' });
    await recorder.callJson('jeti_getFromAddresses', { issueKey: 'SUP-12' });

    expect(mockedRequest.mock.calls.map((call) => (call[1] as RequestOptions).method)).toEqual(['GET', 'GET', 'GET', 'GET']);
  });
});
