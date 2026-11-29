import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { registerServiceDeskRequestTools, SERVICE_DESK_REQUESTS_CATALOG } from '../../tools/service-desk-requests.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, string>;
  query?: Record<string, unknown>;
  body?: Record<string, unknown>;
  headers?: Record<string, string>;
}

const EXPERIMENTAL = { 'X-ExperimentalApi': 'opt-in' };
const notFound = Object.assign(new Error('Not Found'), { status: 404, statusText: 'Not Found', body: '' });
const forbidden = Object.assign(new Error('Forbidden'), {
  status: 403, statusText: 'Forbidden', body: { errorMessage: 'You do not have permission to view the SLA information' },
});

const callOptions = (index = 0) => mockedRequest.mock.calls[index][1] as RequestOptions;
const page = (values: unknown[], extra: Record<string, unknown> = {}) =>
  ({ size: values.length, start: 0, limit: 25, isLastPage: true, values, ...extra });
const when = (iso8601: string) => ({ iso8601, friendly: 'Today 9:00 AM', epochMillis: Date.parse(iso8601) });
const span = (millis: number, friendly: string) => ({ millis, friendly });
const user = (name: string) => ({ name, key: `JIRAUSER-${name}`, displayName: `${name} user`, emailAddress: `${name}@example.com`, active: true });

function setup(pageSize = 25) {
  const recorder = createRecordingRegistrar();
  registerServiceDeskRequestTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => pageSize });
  return recorder;
}

describe('jira service desk request tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, off by default and out of the gateway', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(SERVICE_DESK_REQUESTS_CATALOG.tools).sort());
    expect(SERVICE_DESK_REQUESTS_CATALOG.toolsets.jira_service_desk_requests).toMatchObject({ default: false, gateway: false });
  });

  describe('jira_searchCustomerRequests', () => {
    it('maps the filters to JSM\'s names and reads the summary from the request field values', async () => {
      mockedRequest.mockResolvedValue(page([{
        issueId: '10010', issueKey: 'SUP-12', serviceDeskId: '4', requestTypeId: '23', createdDate: when('2026-11-28T09:00:00+0000'),
        reporter: user('alice'), currentStatus: { status: 'Waiting for support' },
        requestFieldValues: [{ fieldId: 'description', value: 'Since 9am' }, { fieldId: 'summary', value: 'Cannot log in' }],
        _links: { web: 'https://jira.example.com/servicedesk/customer/portal/4/SUP-12' },
      }]));

      const result = await setup(10).callJson('jira_searchCustomerRequests', {
        searchTerm: 'log in', status: 'open', ownership: 'participated', serviceDeskId: '4', requestTypeId: '23',
      });

      expect(callOptions()).toMatchObject({
        method: 'GET', url: '/servicedeskapi/request',
        query: {
          searchTerm: 'log in', requestStatus: 'OPEN_REQUESTS', requestOwnership: 'PARTICIPATED_REQUESTS',
          serviceDeskId: '4', requestTypeId: '23', start: 0, limit: 10,
        },
      });
      expect(result.data.requests).toEqual([expect.objectContaining({
        issueKey: 'SUP-12', summary: 'Cannot log in', currentStatus: 'Waiting for support', createdDate: '2026-11-28T09:00:00+0000',
      })]);
      expect(result.data.isLastPage).toBe(true);
    });

    it('sends no filters it was not given', async () => {
      mockedRequest.mockResolvedValue(page([]));

      await setup().callJson('jira_searchCustomerRequests', { limit: 5, start: 5 });

      const query = callOptions().query ?? {};
      expect(Object.entries(query).filter(([, value]) => value !== undefined)).toEqual([['start', 5], ['limit', 5]]);
    });

    it('refuses a request type without its service desk', async () => {
      const result = await setup().callJson('jira_searchCustomerRequests', { requestTypeId: '23' });

      expect(result).toEqual({ success: false, error: 'requestTypeId needs serviceDeskId as well.' });
      expect(mockedRequest).not.toHaveBeenCalled();
    });
  });

  describe('jira_getRequestSlas', () => {
    it('shows each goal\'s ongoing cycle and completed cycles as readable times', async () => {
      mockedRequest.mockResolvedValue(page([
        {
          name: 'Time to resolution',
          completedCycles: [],
          ongoingCycle: {
            startTime: when('2026-11-28T09:00:00+0000'), breachTime: when('2026-11-29T09:00:00+0000'),
            breached: false, paused: false, withinCalendarHours: true,
            goalDuration: span(86400000, '24h'), elapsedTime: span(3600000, '1h'), remainingTime: span(82800000, '23h'),
          },
        },
        {
          name: 'Time to first response',
          completedCycles: [{
            startTime: when('2026-11-28T09:00:00+0000'), stopTime: when('2026-11-28T13:00:00+0000'), breachTime: when('2026-11-28T11:00:00+0000'),
            breached: true, goalDuration: span(7200000, '2h'), elapsedTime: span(14400000, '4h'), remainingTime: span(-7200000, '-2h'),
          }],
        },
      ]));

      const result = await setup().callJson('jira_getRequestSlas', { issueKey: 'SUP-12' });

      expect(callOptions()).toMatchObject({ method: 'GET', url: '/servicedeskapi/request/{issueIdOrKey}/sla', path: { issueIdOrKey: 'SUP-12' } });
      expect(result.data.slas[0]).toEqual({
        name: 'Time to resolution',
        ongoing: {
          breached: false, paused: false, withinCalendarHours: true, goal: '24h', elapsed: '1h', remaining: '23h',
          started: '2026-11-28T09:00:00+0000', breachTime: '2026-11-29T09:00:00+0000',
        },
        completed: [],
      });
      expect(result.data.slas[1].ongoing).toBeUndefined();
      expect(result.data.slas[1].completed[0]).toMatchObject({ breached: true, remaining: '-2h', stopped: '2026-11-28T13:00:00+0000' });
    });

    it('passes on JSM\'s reason when a customer asks for SLAs', async () => {
      mockedRequest.mockRejectedValue(forbidden);

      const result = await setup().callJson('jira_getRequestSlas', { issueKey: 'SUP-12' });

      expect(result.success).toBe(false);
      expect(JSON.stringify(result)).toContain('permission to view the SLA');
    });

    it('says the request or JSM is missing on a 404', async () => {
      mockedRequest.mockRejectedValue(notFound);

      const result = await setup().callJson('jira_getRequestSlas', { issueKey: 'SUP-404' });

      expect(result.error).toContain('Request SUP-404 was not found (404)');
    });

    it('rejects something that is not an issue key', async () => {
      await expect(setup().callJson('jira_getRequestSlas', { issueKey: 'SUP' })).rejects.toThrow();
      expect(mockedRequest).not.toHaveBeenCalled();
    });
  });

  describe('comments', () => {
    it('marks each comment public or internal', async () => {
      mockedRequest.mockResolvedValue(page([
        { id: '1', body: 'We are on it', public: true, author: user('agent'), created: when('2026-11-28T10:00:00+0000') },
        { id: '2', body: 'Looks like LDAP', public: false, author: user('agent'), created: when('2026-11-28T10:05:00+0000') },
      ]));

      const result = await setup().callJson('jira_getRequestComments', { issueKey: 'SUP-12' });

      expect(callOptions().query).toEqual({ public: true, internal: true, start: 0, limit: 25 });
      expect(result.data.comments).toEqual([
        { id: '1', visibility: 'public', author: 'agent user', created: '2026-11-28T10:00:00+0000', body: 'We are on it' },
        { id: '2', visibility: 'internal', author: 'agent user', created: '2026-11-28T10:05:00+0000', body: 'Looks like LDAP' },
      ]);
    });

    it.each([
      ['public', { public: true, internal: false }],
      ['internal', { public: false, internal: true }],
    ])('asks for %s comments only', async (visibility, flags) => {
      mockedRequest.mockResolvedValue(page([]));

      await setup().callJson('jira_getRequestComments', { issueKey: 'SUP-12', visibility });

      expect(callOptions().query).toMatchObject(flags);
    });

    it.each([[true, 'public'], [false, 'internal']])('adds a comment with public: %s', async (isPublic, visibility) => {
      mockedRequest.mockResolvedValue({ id: '3', body: 'Done', public: isPublic, author: user('agent'), created: when('2026-11-28T11:00:00+0000') });

      const result = await setup().callJson('jira_addRequestComment', { issueKey: 'SUP-12', body: 'Done', public: isPublic });

      expect(callOptions()).toMatchObject({ method: 'POST', url: '/servicedeskapi/request/{issueIdOrKey}/comment', body: { body: 'Done', public: isPublic } });
      expect(result.data.visibility).toBe(visibility);
    });

    it('will not guess whether a comment is public', async () => {
      await expect(setup().callJson('jira_addRequestComment', { issueKey: 'SUP-12', body: 'Done' })).rejects.toThrow();
      expect(mockedRequest).not.toHaveBeenCalled();
    });
  });

  describe('approvals', () => {
    const approval = {
      id: '7', name: 'Manager approval', finalDecision: 'pending', canAnswerApproval: true, createdDate: when('2026-11-28T09:00:00+0000'),
      approvers: [{ approver: user('bob'), approverDecision: 'pending' }],
    };

    it('lists approvals with each approver\'s decision, opting in to the experimental API', async () => {
      mockedRequest.mockResolvedValue(page([approval]));

      const result = await setup().callJson('jira_getRequestApprovals', { issueKey: 'SUP-12' });

      expect(callOptions()).toMatchObject({ url: '/servicedeskapi/request/{issueIdOrKey}/approval', headers: EXPERIMENTAL });
      expect(result.data.approvals).toEqual([{
        id: '7', name: 'Manager approval', finalDecision: 'pending', canAnswerApproval: true,
        approvers: [{ approver: 'bob user', decision: 'pending' }], created: '2026-11-28T09:00:00+0000',
      }]);
    });

    it('answers an approval with the decision', async () => {
      mockedRequest.mockResolvedValue({ ...approval, finalDecision: 'approved', canAnswerApproval: false });

      const result = await setup().callJson('jira_answerApproval', { issueKey: 'SUP-12', approvalId: '7', decision: 'approve' });

      expect(callOptions()).toMatchObject({
        method: 'POST', url: '/servicedeskapi/request/{issueIdOrKey}/approval/{approvalId}',
        path: { issueIdOrKey: 'SUP-12', approvalId: '7' }, body: { decision: 'approve' }, headers: EXPERIMENTAL,
      });
      expect(result.data.finalDecision).toBe('approved');
    });
  });

  describe('participants', () => {
    it('lists participants', async () => {
      mockedRequest.mockResolvedValue(page([user('carol')]));

      const result = await setup().callJson('jira_getRequestParticipants', { issueKey: 'SUP-12' });

      expect(callOptions()).toMatchObject({ method: 'GET', url: '/servicedeskapi/request/{issueIdOrKey}/participant' });
      expect(result.data.participants[0]).toMatchObject({ name: 'carol', displayName: 'carol user' });
    });

    it('adds, then removes, and returns the participants JSM reports last', async () => {
      mockedRequest.mockResolvedValueOnce(page([user('carol'), user('dave')])).mockResolvedValueOnce(page([user('dave')]));

      const result = await setup().callJson('jira_updateRequestParticipants', { issueKey: 'SUP-12', add: ['dave'], remove: ['carol'] });

      expect(callOptions(0)).toMatchObject({ method: 'POST', body: { usernames: ['dave'] } });
      expect(callOptions(1)).toMatchObject({ method: 'DELETE', body: { usernames: ['carol'] } });
      expect(result.data.participants.map((entry: { name: string }) => entry.name)).toEqual(['dave']);
    });

    it('needs someone to add or remove', async () => {
      const result = await setup().callJson('jira_updateRequestParticipants', { issueKey: 'SUP-12', add: [] });

      expect(result).toEqual({ success: false, error: 'Name at least one username to add or remove.' });
      expect(mockedRequest).not.toHaveBeenCalled();
    });
  });

  describe('customer transitions', () => {
    it('lists them with the experimental header', async () => {
      mockedRequest.mockResolvedValue(page([{ id: '851', name: 'Resolve this issue', _links: {} }]));

      const result = await setup().callJson('jira_getCustomerTransitions', { issueKey: 'SUP-12' });

      expect(callOptions()).toMatchObject({ url: '/servicedeskapi/request/{issueIdOrKey}/transition', headers: EXPERIMENTAL });
      expect(result.data.transitions).toEqual([{ id: '851', name: 'Resolve this issue' }]);
    });

    it('performs one with a comment', async () => {
      mockedRequest.mockResolvedValue(undefined);

      const result = await setup().callJson('jira_performCustomerTransition', { issueKey: 'SUP-12', transitionId: '851', comment: 'Works now' });

      expect(callOptions()).toMatchObject({
        method: 'POST', url: '/servicedeskapi/request/{issueIdOrKey}/transition', headers: EXPERIMENTAL,
        body: { id: '851', additionalComment: { body: 'Works now' } },
      });
      expect(result.data).toEqual({ issueKey: 'SUP-12', transitionId: '851', done: true });
    });

    it('sends no comment when none is given', async () => {
      mockedRequest.mockResolvedValue(undefined);

      await setup().callJson('jira_performCustomerTransition', { issueKey: 'SUP-12', transitionId: '851' });

      expect(callOptions().body).toEqual({ id: '851' });
    });
  });

  describe('jira_getOrganizations', () => {
    it.each([
      [{}, '/servicedeskapi/organization', undefined],
      [{ serviceDeskId: '4' }, '/servicedeskapi/servicedesk/{serviceDeskId}/organization', { serviceDeskId: '4' }],
    ])('lists organizations for %j', async (args, url, path) => {
      mockedRequest.mockResolvedValue(page([{ id: '1', name: 'Acme', _links: {} }]));

      const result = await setup().callJson('jira_getOrganizations', args);

      expect(callOptions()).toMatchObject({ method: 'GET', url, headers: EXPERIMENTAL, query: { start: 0, limit: 25 } });
      expect(callOptions().path).toEqual(path);
      expect(result.data.organizations).toEqual([{ id: '1', name: 'Acme' }]);
    });

    it('lists one organization\'s customers', async () => {
      mockedRequest.mockResolvedValue(page([user('erin')]));

      const result = await setup().callJson('jira_getOrganizations', { organizationId: '1' });

      expect(callOptions()).toMatchObject({ url: '/servicedeskapi/organization/{organizationId}/user', path: { organizationId: '1' } });
      expect(result.data).toMatchObject({ organizationId: '1', customers: [expect.objectContaining({ name: 'erin' })] });
    });
  });
});
