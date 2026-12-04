import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { EXALATE_CATALOG } from '../../apps/exalate/catalog.js';
import { probeExalate } from '../../apps/exalate/client.js';
import { registerExalateReadTools } from '../../apps/exalate/read-tools.js';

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

const BASE = '/issuehub/4.0';
const ISSUE = 'GET /api/2/issue/{issueIdOrKey}';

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
  registerExalateReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

/** A v4 RelationValue as Exalate writes it, secrets and scripts included, to check none of them come back. */
const RELATION = {
  id: 3, name: 'jira-to-servicenow', description: 'Incidents', status: 'ACTIVE', proxyUsername: 'proxy', proxyPassword: 'p4ssw0rd',
  createProcessor: 'replica.summary = issue.summary', changeProcessor: 'issue.summary = replica.summary', dataFilter: 'replica.key = issue.key',
  remoteInstance: { id: 2, name: 'ServiceNow prod', url: 'https://snow.example.com', proxyPassword: 'p4ssw0rd', status: 'ACTIVE' },
};

const SECRETS = /p4ssw0rd|replica\.summary|proxyUsername|proxyPassword|Processor|dataFilter|communication/;

describe('Exalate tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(EXALATE_CATALOG.tools).sort());
    expect(Object.values(EXALATE_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(EXALATE_CATALOG.toolsets.exalate_sync.default).toBe(false);
  });

  it('detects Exalate with a route that answers any signed-in user and changes nothing', async () => {
    routeRequests({ [`GET ${BASE}/isauthenticated`]: '' });

    await probeExalate(1000);

    expect(sent(`${BASE}/isauthenticated`)).toHaveLength(1);
  });

  it('lists connections with their health, never their communication settings', async () => {
    routeRequests({
      [`GET ${BASE}/connections`]: {
        offset: 0, limit: 25, total: 1,
        results: [{
          id: 3, name: 'jira-to-servicenow', status: 'ACTIVE', invitationStatus: 'ACCEPTED', description: 'Incidents', isLocal: false,
          communication: { sendProtocol: 'HTTPS', remoteUrl: 'https://snow.example.com', proxyUsername: 'proxy', proxyPassword: 'p4ssw0rd' },
          stats: { hasErrors: true, issuesUnderSync: 42, commentsUnderSync: 310, attachmentsUnderSync: 7, lastIssueSynced: { id: '10010', key: 'SUP-12', entityType: 'issue', date: 1764000000000 } },
          mode: 'SCRIPT', hasRemoteAccess: true, isManagedRemotely: false, remoteIssueTrackerUrl: 'https://snow.example.com', remoteNodeType: 'servicenow',
        }],
      },
    });

    const { data } = await setup().callJson('exalate_getConnections', {});

    expect(sent(`${BASE}/connections`)[0].query).toEqual({ offset: 0, limit: 25 });
    expect(data).toEqual({
      total: 1, offset: 0, limit: 25,
      items: [{
        id: 3, name: 'jira-to-servicenow', description: 'Incidents', status: 'ACTIVE', invitationStatus: 'ACCEPTED', mode: 'SCRIPT',
        remoteNodeType: 'servicenow', remoteUrl: 'https://snow.example.com', isLocal: false, isManagedRemotely: false,
        hasErrors: true, issuesUnderSync: 42, commentsUnderSync: 310, attachmentsUnderSync: 7,
        lastIssueSynced: { key: 'SUP-12', date: new Date(1764000000000).toISOString() },
      }],
    });
    expect(JSON.stringify(data)).not.toMatch(SECRETS);
  });

  it('lists errors filtered by connection and issue, without stack traces or replicas', async () => {
    routeRequests({
      [`GET ${BASE}/errors`]: {
        offset: 0, limit: 10, total: 1,
        results: [{
          id: 91, errorEntityType: 'ISSUE', rootCauseErrorTypeName: 'Script error', creationTime: '2026-12-04 09:12:00', actType: 'INCOMING',
          rootCauseDetails: 'No such property: assignee for class: <b>Replica</b>', issueKey: { id: 10010, idStr: '10010', urn: 'SUP-12', entityType: 'issue' },
          remoteIssueKey: { urn: 'INC0010042' }, relation: { id: 3, name: 'jira-to-servicenow', status: 'ERROR', remoteInstance: { id: 2, name: 'ServiceNow prod', url: 'https://snow.example.com' } },
          instance: { id: 2, name: 'ServiceNow prod', url: 'https://snow.example.com' }, stackTrace: 'groovy.lang.MissingPropertyException at ...',
          syncRequestId: 501, trigger: { id: 4, jqlFilter: 'project = SUP', status: 'ACTIVE' }, remoteReplica: { summary: 'secret' },
        }],
      },
    });

    const { data } = await setup().callJson('exalate_getErrors', { connectionId: 3, issueKey: 'SUP-12', limit: 10 });

    expect(sent(`${BASE}/errors`)[0].query).toEqual({ offset: 0, limit: 10, connectionId: 3, localIssueKey: 'SUP-12' });
    expect(data.items[0]).toEqual({
      id: 91, type: 'Script error', on: 'ISSUE', action: 'INCOMING', created: '2026-12-04 09:12:00',
      details: 'No such property: assignee for class: Replica', issueKey: 'SUP-12', remoteIssueKey: 'INC0010042',
      connection: { id: 3, name: 'jira-to-servicenow', status: 'ERROR', remote: 'ServiceNow prod' },
      remoteInstance: 'ServiceNow prod', trigger: { id: 4, jql: 'project = SUP' }, syncRequestId: 501,
    });
    expect(JSON.stringify(data)).not.toMatch(/stackTrace|MissingPropertyException|secret/);
  });

  it('reads one error with its stack trace when asked, cut, and never the relation\'s secrets', async () => {
    routeRequests({
      [`GET ${BASE}/errors/{id}`]: {
        id: 91, errorEntityType: 'ISSUE', rootCauseErrorTypeName: 'Script error', creationTime: '2026-12-04 09:12:00',
        rootCauseDetails: 'No such property', issueKey: { urn: 'SUP-12' }, relation: RELATION,
        instance: { name: 'ServiceNow prod', url: 'https://snow.example.com', proxyPassword: 'p4ssw0rd' }, stackTrace: 'x'.repeat(5000),
      },
    });

    const plain = await setup().callJson('exalate_getError', { errorId: 91 });
    const withTrace = await setup().callJson('exalate_getError', { errorId: 91, withStackTrace: true });

    expect(sent(`${BASE}/errors/{id}`)[0].path).toEqual({ id: 91 });
    expect(plain.data).not.toHaveProperty('stackTrace');
    expect(withTrace.data.stackTrace).toMatch(/^x{4000}… \(cut at 4000 characters\)$/);
    expect(withTrace.data.connection).toEqual({ id: 3, name: 'jira-to-servicenow', status: 'ACTIVE', remote: 'ServiceNow prod' });
    expect(JSON.stringify(withTrace.data)).not.toMatch(SECRETS);
  });

  it('reads the outgoing and incoming sync queue, without replicas', async () => {
    routeRequests({
      [`GET ${BASE}/syncevents`]: { total: 1, results: [{ id: 7, eventNumber: 120, status: 'WAITING_FOR_REMOTE', relation: RELATION, localReplica: { summary: 'secret' } }] },
      [`GET ${BASE}/syncrequests`]: {
        total: 1,
        results: [{ id: 8, remoteEventNumber: 64, status: 'ERROR', localIssueKey: 'SUP-12', errorReason: 'Script error', errorResponseMessage: 'No such property', relation: RELATION, remoteReplica: { summary: 'secret' } }],
      },
    });

    const { data } = await setup().callJson('exalate_getSyncQueue', { issueKey: 'SUP-12' });

    expect(sent(`${BASE}/syncevents`)[0].query).toEqual({ offset: 0, limit: 25, localIssueKey: 'SUP-12' });
    expect(data.outgoing.items[0]).toEqual({ id: 7, eventNumber: 120, status: 'WAITING_FOR_REMOTE', connection: { id: 3, name: 'jira-to-servicenow', status: 'ACTIVE', remote: 'ServiceNow prod' } });
    expect(data.incoming.items[0]).toMatchObject({ id: 8, eventNumber: 64, status: 'ERROR', issueKey: 'SUP-12', errorReason: 'Script error', errorMessage: 'No such property' });
    expect(JSON.stringify(data)).not.toMatch(SECRETS);
    expect(JSON.stringify(data)).not.toMatch(/secret/);
  });

  it('reads only one direction of the queue when asked', async () => {
    routeRequests({ [`GET ${BASE}/syncrequests`]: { total: 0, results: [] } });

    const { data } = await setup().callJson('exalate_getSyncQueue', { direction: 'incoming' });

    expect(data).toEqual({ incoming: { total: 0, items: [] } });
    expect(sent(`${BASE}/syncevents`)).toHaveLength(0);
  });

  it('checks an issue\'s sync status after Jira lets the caller see the issue', async () => {
    routeRequests({
      [ISSUE]: { id: '10010', key: 'SUP-12' },
      [`GET ${BASE}/syncstatuses/{entityType}/id/{id}`]: {
        doesEntityExist: true, belongsToProject: true,
        statuses: [{ status: 'SYNCHRONIZED', connectionName: 'jira-to-servicenow', twinTraceId: 55, remoteUrl: 'https://snow.example.com/INC0010042', remoteSummary: 'Printer down', remoteIssueUrn: 'INC0010042' }],
      },
    });

    const { data } = await setup().callJson('exalate_getIssueSyncStatus', { issueKey: 'sup-12' });

    expect(sent(`${BASE}/syncstatuses/{entityType}/id/{id}`)[0].path).toEqual({ entityType: 'issue', id: '10010' });
    expect(data).toEqual({
      issueKey: 'SUP-12', synced: true,
      statuses: [{ status: 'SYNCHRONIZED', connection: 'jira-to-servicenow', twinTraceId: 55, remoteIssue: 'INC0010042', remoteSummary: 'Printer down', remoteUrl: 'https://snow.example.com/INC0010042' }],
    });
  });

  it('says an issue isn\'t synced when Exalate has no status for it, and stops at Jira\'s refusal', async () => {
    routeRequests({ [ISSUE]: { id: '10011' }, [`GET ${BASE}/syncstatuses/{entityType}/id/{id}`]: '' });
    expect((await setup().callJson('exalate_getIssueSyncStatus', { issueKey: 'SUP-13' })).data).toEqual({ issueKey: 'SUP-13', synced: false, statuses: [] });

    jest.resetAllMocks();
    routeRequests({ [ISSUE]: apiError(404) });
    const refused = await setup().callJson('exalate_getIssueSyncStatus', { issueKey: 'SUP-99' });
    expect(refused.success).toBe(false);
    expect(sent(`${BASE}/syncstatuses/{entityType}/id/{id}`)).toHaveLength(0);
  });

  it('lists triggers, filtered by connection and status, with only the connection\'s name', async () => {
    routeRequests({
      [`GET ${BASE}/triggers`]: [
        { id: 4, jqlFilter: 'project = SUP', entityType: { name: 'issue', label: 'Issue' }, notes: 'Incidents', relation: RELATION, status: 'ACTIVE' },
        { id: 5, jqlFilter: 'project = OPS', entityType: { name: 'issue' }, relation: { ...RELATION, id: 9, name: 'jira-to-jira' }, status: 'DEACTIVATED' },
        { id: 6, jqlFilter: 'project = SUP AND type = Bug', entityType: { name: 'issue' }, relation: RELATION, status: 'DEACTIVATED' },
      ],
    });
    const tools = setup();

    const { data } = await tools.callJson('exalate_getTriggers', { connectionId: 3, status: 'active' });
    const inactive = await tools.callJson('exalate_getTriggers', { status: 'inactive' });

    expect(data).toEqual([{
      id: 4, status: 'ACTIVE', entityType: 'issue', jql: 'project = SUP', notes: 'Incidents',
      connection: { id: 3, name: 'jira-to-servicenow', status: 'ACTIVE', remote: 'ServiceNow prod' },
    }]);
    expect((inactive.data as Array<{ id: number }>).map((trigger) => trigger.id)).toEqual([5, 6]);
    expect(JSON.stringify(data)).not.toMatch(SECRETS);
  });

  it('explains that Exalate answers administrators only', async () => {
    routeRequests({ [`GET ${BASE}/errors`]: apiError(403) });

    const result = await setup().callJson('exalate_getErrors', {});

    expect(result.success).toBe(false);
    expect(JSON.stringify(result)).toContain('answer Jira administrators only');
  });
});
