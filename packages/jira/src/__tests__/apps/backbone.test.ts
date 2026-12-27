import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { BACKBONE_CATALOG } from '../../apps/backbone/catalog.js';
import { probeBackbone } from '../../apps/backbone/client.js';
import { registerBackboneReadTools } from '../../apps/backbone/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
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

const BASE = '/plugins/servlet/backbone-issue-sync/api/1';
const ISSUE = 'GET /api/2/issue/{issueIdOrKey}';
const SEARCH = 'POST /api/2/search';
const PAIRS = `GET ${BASE}/connectors/{connectorKey}/syncInformation`;

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

const calls = (method: string, url: string) =>
  mockedRequest.mock.calls.filter((call) => (call[1] as RequestOptions).method === method && (call[1] as RequestOptions).url === url);
const sent = (method: string, url: string) => calls(method, url).map((call) => call[1] as RequestOptions);
const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

function setup() {
  const recorder = createRecordingRegistrar();
  registerBackboneReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

/** A side as JaxbConnector gives it, with the connection, queues and notifications the tools leave out. */
const connector = (connectorKey: string, projectKey: string, baseUrl: string, extra: Record<string, unknown> = {}) => ({
  createdUser: 'admin', connectorKey, projectKey, lastSync: Date.UTC(2026, 11, 9, 8),
  connection: {
    application: { baseUrl, user: 'backbone-sync', proxy: { proxyUri: 'http://proxy:3128', username: 'proxyuser' } },
    connector: { sendQueue: { '@type': 'file', path: 'INT-16/SEND' }, receiveQueue: { '@type': 'file', path: 'INT-16/RECEIVE' } },
  },
  notificationConfig: { recipients: ['ops-lead@example.com'] },
  ...extra,
});

const SETTINGS = {
  sync: { outgoingJqls: [{ id: '1', jql: 'project = AP AND labels = partner' }], outgoingInterval: '5s', incomingInterval: '5s', automaticConflictResolution: false },
  advanced: { archivedMessagesPerIssue: 2 },
  issueTypeMappings: {
    outgoing: [{ id: 'o1', issueTypeIds: ['10001'], messageValue: 'Bug', enabled: true }],
    incoming: [{ id: 'i1', issueTypeId: '10001', messageValue: 'Defect', enabled: false }],
  },
  fieldMappings: [{ id: 'f1', fieldId: 'summary', messageFieldName: 'summary', fieldSynchMode: 'OUTIN', outgoingChangeMode: 'ONLY_LOCAL', issueTypeIds: [], enabled: true }],
  workflowMappings: [{ id: '##GLOBAL##' }],
};

const SYNC = {
  createdUser: 'admin', lastModifiedUser: 'anna', createdDate: '2026-11-10T11:07:10+0100', lastModifiedDate: '2026-12-01T09:00:00+0100',
  integrationKey: 'INT-16', summary: 'Agile Project <> Partner', description: 'Bugs to the partner', distributed: true, master: true,
  firstConnector: connector('AP-29', 'AP', 'https://jira.example.com', { configuration: SETTINGS }),
  secondConnector: connector('PB-30', 'PB', 'https://partner.example.com/jira'),
};

const STATUS = {
  status: 'RUNNING',
  firstConnector: {
    connectorKey: 'AP-29', startTime: Date.UTC(2026, 11, 1), online: true, reconnecting: false, incomingRouteStatus: 'STARTED', incomingProcessingStatus: 'IDLE',
    outgoingRouteStatus: 'STARTED', outgoingProcessingStatus: 'PROCESSING', outgoingDetails: '3 issues waiting', externalRouteStatus: 'STARTED', issueAndMessageErrors: 2,
  },
  secondConnector: { connectorKey: 'PB-30', online: false, incomingRouteStatus: 'STOPPED', outgoingRouteStatus: 'STOPPED', issueAndMessageErrors: 0, licenseError: 'License expired' },
};

const pair = (id: number, localIssueKey: string, remoteIssueKey: string) => ({
  id, connectorKey: 'AP-29', localIssueKey, remoteIssueKey, firstSyncDate: Date.UTC(2026, 10, 1), lastOutgoingChange: Date.UTC(2026, 11, 8),
  lastChangeSeen: Date.UTC(2026, 11, 8), outgoingMessageSequenceId: 4, lastIncomingChange: Date.UTC(2026, 11, 9), incomingMessageSequenceId: 3,
  incomingChangesIgnored: false, commentIdMapping: { 10100: '20200' }, attachmentIdMapping: {},
});

const PRIVATE = /backbone-sync|proxy|ops-lead|recipients|sendQueue|receiveQueue|INT-16\/SEND|commentIdMapping/;

describe('Backbone Work Sync tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(BACKBONE_CATALOG.tools).sort());
    expect(Object.values(BACKBONE_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(BACKBONE_CATALOG.toolsets.backbone_sync.default).toBe(false);
  });

  it('detects Backbone on its plugin servlet, outside /rest, with a route that changes nothing', async () => {
    routeRequests({ [`GET ${BASE}/backboneInfo`]: { name: 'Backbone Work Sync', version: '5.23.3' } });

    await probeBackbone(1000);

    const [config, options] = calls('GET', `${BASE}/backboneInfo`)[0];
    expect(config.BASE).toBe('https://jira.example.com');
    expect(options.url).toBe(`${BASE}/backboneInfo`);
    expect(OpenAPI.BASE).toBe('https://jira.example.com/rest');
  });

  it("lists a project's synchronizations with each side's project and Jira, never the connection or notifications", async () => {
    routeRequests({ [`GET ${BASE}/integrations`]: [SYNC] });

    const { data } = await setup().callJson('backbone_getSynchronizations', { projectKey: 'ap' });

    expect(sent('GET', `${BASE}/integrations`)[0].query).toEqual({ projectKey: 'AP' });
    expect(data).toEqual({
      total: 1,
      synchronizations: [{
        key: 'INT-16', name: 'Agile Project <> Partner', description: 'Bugs to the partner', distributed: true,
        sides: [
          { connectorKey: 'AP-29', projectKey: 'AP', jiraUrl: 'https://jira.example.com', lastSync: '2026-12-09T08:00:00.000Z' },
          { connectorKey: 'PB-30', projectKey: 'PB', jiraUrl: 'https://partner.example.com/jira', lastSync: '2026-12-09T08:00:00.000Z' },
        ],
        createdBy: 'admin', created: '2026-11-10T11:07:10+0100', lastModifiedBy: 'anna', lastModified: '2026-12-01T09:00:00+0100',
      }],
    });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE);
  });

  it('reads a synchronization with its status and settings', async () => {
    routeRequests({ [`GET ${BASE}/integrations/{integrationKey}`]: { ...SYNC, status: STATUS } });

    const { data } = await setup().callJson('backbone_getSynchronization', { synchronizationKey: 'INT-16' });

    expect(sent('GET', `${BASE}/integrations/{integrationKey}`)[0].path).toEqual({ integrationKey: 'INT-16' });
    expect(data.status).toEqual({
      state: 'RUNNING',
      sides: [
        {
          connectorKey: 'AP-29', online: true, startedAt: '2026-12-01T00:00:00.000Z', incoming: { route: 'STARTED', processing: 'IDLE' },
          outgoing: { route: 'STARTED', processing: 'PROCESSING', details: '3 issues waiting' }, issueAndMessageErrors: 2,
        },
        { connectorKey: 'PB-30', online: false, incoming: { route: 'STOPPED' }, outgoing: { route: 'STOPPED' }, issueAndMessageErrors: 0, licenseError: 'License expired' },
      ],
    });
    expect(data.sides[0].settings).toEqual({
      outgoingJql: ['project = AP AND labels = partner'], outgoingInterval: '5s', incomingInterval: '5s', automaticConflictResolution: false,
      outgoingIssueTypes: [{ issueTypeIds: ['10001'], sentAs: 'Bug' }],
      incomingIssueTypes: [{ receivedAs: 'Defect', issueTypeId: '10001', enabled: false }],
      fields: [{ fieldId: 'summary', messageField: 'summary', direction: 'OUTIN', outgoingChanges: 'ONLY_LOCAL' }],
    });
    expect(data.sides[1].settings).toBeUndefined();
    expect(JSON.stringify(data)).not.toMatch(PRIVATE);
  });

  it("lists a synchronization's configuration conflicts", async () => {
    routeRequests({
      [`GET ${BASE}/integrations/{integrationKey}/conflicts`]: [{ level: 'ERROR', path: 'firstConnector.configuration.fieldMappings[2]', message: 'Field customfield_10400 does not exist.' }],
    });

    const { data } = await setup().callJson('backbone_getConflicts', { synchronizationKey: 'INT-16' });

    expect(data).toEqual({
      synchronizationKey: 'INT-16', total: 1,
      conflicts: [{ level: 'ERROR', path: 'firstConnector.configuration.fieldMappings[2]', message: 'Field customfield_10400 does not exist.' }],
    });
  });

  it("finds an issue's twin through its project's synchronizations, after Jira lets the caller see the issue", async () => {
    routeRequests({
      [ISSUE]: { id: '10010', key: 'AP-1', fields: { project: { key: 'AP' } } },
      [`GET ${BASE}/integrations`]: [SYNC],
      [PAIRS]: (options: RequestOptions) => (options.path?.connectorKey === 'AP-29' ? [pair(1, 'AP-1', 'PB-7')] : []),
    });

    const { data } = await setup().callJson('backbone_getIssueSync', { issueKey: 'ap-1' });

    expect(sent('GET', '/api/2/issue/{issueIdOrKey}')[0].path).toEqual({ issueIdOrKey: 'ap-1' });
    expect(sent('GET', `${BASE}/integrations`)[0].query).toEqual({ projectKey: 'AP' });
    expect(sent('GET', `${BASE}/connectors/{connectorKey}/syncInformation`)).toEqual([
      expect.objectContaining({ path: { connectorKey: 'AP-29' }, query: { localIssueKey: 'AP-1' } }),
    ]);
    expect(data).toEqual({
      issueKey: 'AP-1', synced: true,
      pairs: [{
        synchronizationKey: 'INT-16', synchronization: 'Agile Project <> Partner', issueKey: 'AP-1', remoteIssueKey: 'PB-7',
        firstSynced: '2026-11-01T00:00:00.000Z', lastOutgoingChange: '2026-12-08T00:00:00.000Z', lastIncomingChange: '2026-12-09T00:00:00.000Z',
        partner: { connectorKey: 'PB-30', projectKey: 'PB', jiraUrl: 'https://partner.example.com/jira', lastSync: '2026-12-09T08:00:00.000Z' },
      }],
    });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE);
  });

  it("doesn't ask Backbone about an issue Jira won't show", async () => {
    routeRequests({ [ISSUE]: apiError(404) });

    const result = await setup().callJson('backbone_getIssueSync', { issueKey: 'AP-404' });

    expect(JSON.stringify(result)).toContain('Jira found no issue AP-404, or you may not browse it');
    expect(sent('GET', `${BASE}/integrations`)).toHaveLength(0);
  });

  it("lists this Jira's side's pairs a page at a time, leaving out the issues Jira won't show", async () => {
    routeRequests({
      [`GET ${BASE}/integrations/{integrationKey}`]: SYNC,
      [`GET ${BASE}/connectors/connectorOfInstance/{integrationKey}`]: 'AP-29',
      [PAIRS]: [pair(1, 'AP-1', 'PB-7'), pair(2, 'AP-2', 'PB-8'), pair(3, 'AP-3', 'PB-9'), pair(4, 'AP-4', 'PB-10')],
      [SEARCH]: { issues: [{ key: 'AP-2' }] },
    });

    const { data } = await setup().callJson('backbone_getSyncedIssues', { synchronizationKey: 'INT-16', startAt: 1, maxResults: 2 });

    expect(sent('GET', `${BASE}/connectors/{connectorKey}/syncInformation`)[0]).toMatchObject({ path: { connectorKey: 'AP-29' }, query: { remoteIssueKey: undefined } });
    expect(sent('POST', '/api/2/search')[0].body).toMatchObject({ jql: 'key in (AP-2, AP-3)', maxResults: 2, validateQuery: false });
    expect(data).toMatchObject({ synchronizationKey: 'INT-16', side: { connectorKey: 'AP-29', projectKey: 'AP' }, total: 4, startAt: 1, hidden: 1 });
    expect(data.pairs).toEqual([expect.objectContaining({ issueKey: 'AP-2', remoteIssueKey: 'PB-8' })]);
  });

  it("lists a named project's side and finds the pair of a remote issue", async () => {
    routeRequests({
      [`GET ${BASE}/integrations/{integrationKey}`]: SYNC,
      [PAIRS]: [{ ...pair(9, 'PB-8', 'AP-2'), connectorKey: 'PB-30' }],
      [SEARCH]: { issues: [{ key: 'PB-8' }] },
    });

    const { data } = await setup().callJson('backbone_getSyncedIssues', { synchronizationKey: 'INT-16', projectKey: 'pb', remoteIssueKey: 'ap-2' });

    expect(sent('GET', `${BASE}/connectors/connectorOfInstance/{integrationKey}`)).toHaveLength(0);
    expect(sent('GET', `${BASE}/connectors/{connectorKey}/syncInformation`)[0]).toMatchObject({ path: { connectorKey: 'PB-30' }, query: { remoteIssueKey: 'AP-2' } });
    expect(data.pairs).toEqual([expect.objectContaining({ issueKey: 'PB-8', remoteIssueKey: 'AP-2' })]);
    expect(data.hidden).toBeUndefined();
  });

  it('explains a project the synchronization does not sync, a missing synchronization and a refusal', async () => {
    routeRequests({
      [`GET ${BASE}/integrations/{integrationKey}`]: (options: RequestOptions) => {
        if (options.path?.integrationKey === 'INT-99') throw apiError(404);
        return SYNC;
      },
      [`GET ${BASE}/integrations`]: apiError(403),
    });

    const elsewhere = await setup().callJson('backbone_getSyncedIssues', { synchronizationKey: 'INT-16', projectKey: 'ZZ' });
    const missing = await setup().callJson('backbone_getSynchronization', { synchronizationKey: 'INT-99' });
    const refused = await setup().callJson('backbone_getSynchronizations', {});

    expect(JSON.stringify(elsewhere)).toContain("doesn't sync project ZZ");
    expect(JSON.stringify(missing)).toContain('Synchronization INT-99 was not found');
    expect(JSON.stringify(refused)).toContain('administrators of a synchronized project');
  });
});
