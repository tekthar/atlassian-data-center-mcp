import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { CMJ_CATALOG } from '../../apps/cmj/catalog.js';
import { probeCmj } from '../../apps/cmj/client.js';
import { registerCmjReadTools } from '../../apps/cmj/read-tools.js';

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

const API = '/configuration-manager/api/1.7';
const ADMIN = '/configuration-manager/1.0';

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
  registerCmjReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

/** Snapshot metadata as GetSnapshotsMetadataResponse writes it, after Appfire's own example. */
const SNAPSHOTS = {
  snapshotsMetadata: [
    {
      id: 1, name: 'Snapshot Metadata', creationDate: 1740665506800, type: 'Project', jiraVersion: '10.4.1', serverId: 'B6X1-2ZQ9',
      licenseSEN: 'SEN-123456', objectCount: 66, issueCount: 1, hasAttachmentFiles: false, checkCustomFieldValues: false,
      includeProjectFilters: false, includeAllFilters: false, isWithIssues: true, isRecreatable: true, snapshotStatus: 'SUCCESSFUL',
      includeProjectAutomationRules: true, includeGlobalAutomationRules: true, filter: "issuetype in ('Bug')",
      snapshotProjects: ['HSP', 'MKY'], snapshotAppData: [{ appId: 'com.example.app', includeGlobalConfiguration: false }],
    },
    {
      id: 2, name: 'data.zip', creationDate: 1740665507207, type: 'System', jiraVersion: '10.4.1', serverId: 'B6X1-2ZQ9',
      licenseSEN: 'SEN-123456', objectCount: 102, issueCount: 0, includeAllFilters: true, includeAllBoards: true,
      includeAllDashboards: true, includeGlobalAppData: true, isRecreatable: true, snapshotStatus: 'SUCCESSFUL', includeAllAutomationRules: true,
    },
  ],
};

/** The audit log as CMJ's EMF audit model is written by emfjson-jackson. */
const AUDIT_LOG = {
  sEcho: '1',
  iTotalRecords: 3,
  iTotalDisplayRecords: 3,
  auditEntries: [
    {
      eClass: 'http://www.botronsoft.com/jira/rollout/ui#//audit/AuditEntry', id: 12, message: 'Deployed snapshot <b>Release 4.2</b> to project HSP',
      type: 'Project Snapshot Deploy', severity: 'WARNING', date: 1764504000000, user: { displayName: 'Ada Admin', username: 'ada' },
    },
    { id: 11, message: 'Created snapshot Release 4.2', type: 'Project Snapshot Create', severity: 'INFO', date: '2026-11-30T09:00:00', user: { username: 'ada' } },
  ],
};

describe('Configuration Manager for Jira tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(CMJ_CATALOG.tools).sort());
    expect(Object.values(CMJ_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(CMJ_CATALOG.toolsets.cmj_configuration.default).toBe(false);
  });

  describe('cmj_getSnapshots', () => {
    it('lists snapshots newest first, with what each includes, and never the server id or license', async () => {
      routeRequests({ [`GET ${API}/snapshots`]: SNAPSHOTS });

      const result = await setup().callJson('cmj_getSnapshots', {});

      expect(result.data).toMatchObject({ total: 2, matching: 2 });
      expect(result.data.snapshots.map((snapshot: { id: number }) => snapshot.id)).toEqual([2, 1]);
      expect(result.data.snapshots[1]).toEqual({
        id: 1, name: 'Snapshot Metadata', type: 'Project', status: 'SUCCESSFUL', created: new Date(1740665506800).toISOString(),
        jiraVersion: '10.4.1', objects: 66, issues: 1, projects: ['HSP', 'MKY'], issueFilter: "issuetype in ('Bug')",
        includes: ['project automation rules', 'global automation rules'], apps: ['com.example.app'], recreatable: true,
      });
      expect(result.data.snapshots[0].includes).toEqual(['all filters', 'all boards', 'all dashboards', 'all automation rules', 'global app data']);
      expect(JSON.stringify(result)).not.toMatch(/B6X1|SEN-123456|serverId|licenseSEN/);
    });

    it('keeps only a project\'s, a type\'s or a name\'s snapshots, and cuts at the limit', async () => {
      routeRequests({ [`GET ${API}/snapshots`]: SNAPSHOTS });

      const byProject = await setup().callJson('cmj_getSnapshots', { projectKey: 'mky' });
      const byType = await setup().callJson('cmj_getSnapshots', { type: 'system' });
      const limited = await setup().callJson('cmj_getSnapshots', { limit: 1 });

      expect(byProject.data.snapshots.map((snapshot: { id: number }) => snapshot.id)).toEqual([1]);
      expect(byType.data).toMatchObject({ matching: 1, snapshots: [{ id: 2 }] });
      expect(limited.data).toMatchObject({ matching: 2, more: true });
      expect(limited.data.snapshots).toHaveLength(1);
    });

    it('matches a project key whole, digits and all', async () => {
      routeRequests({ [`GET ${API}/snapshots`]: { snapshotsMetadata: [{ id: 3, snapshotProjects: ['AB1'] }, { id: 4, snapshotProjects: ['AB2'] }] } });

      const result = await setup().callJson('cmj_getSnapshots', { projectKey: 'ab2' });

      expect(result.data.snapshots.map((snapshot: { id: number }) => snapshot.id)).toEqual([4]);
    });

    it('explains a refusal for someone who isn\'t a Jira administrator', async () => {
      routeRequests({ [`GET ${API}/snapshots`]: apiError(403) });

      const result = await setup().callJson('cmj_getSnapshots', {});

      expect(result.success).toBe(false);
      expect(JSON.stringify(result)).toContain('answers Jira administrators only');
    });
  });

  describe('cmj_getAuditLog', () => {
    it('reads a page newest first, sending the sort and paging CMJ needs, with messages as plain text', async () => {
      routeRequests({ [`GET ${ADMIN}/audit`]: AUDIT_LOG });

      const result = await setup().callJson('cmj_getAuditLog', { limit: 2 });

      expect(sent(`${ADMIN}/audit`)[0].query).toEqual({ sEcho: '1', iDisplayStart: 0, iDisplayLength: 2, sortColumn: 'date', sSortDir_0: 'desc' });
      expect(result.data).toEqual({
        total: 3,
        start: 0,
        nextStart: 2,
        entries: [
          {
            id: 12, date: new Date(1764504000000).toISOString(), type: 'Project Snapshot Deploy', severity: 'WARNING',
            user: { displayName: 'Ada Admin', username: 'ada' }, message: 'Deployed snapshot Release 4.2 to project HSP',
          },
          { id: 11, date: '2026-11-30T09:00:00', type: 'Project Snapshot Create', severity: 'INFO', user: { username: 'ada' }, message: 'Created snapshot Release 4.2' },
        ],
      });
    });

    it('sorts by severity in either direction, from a later start, with no next page on the last one', async () => {
      routeRequests({ [`GET ${ADMIN}/audit`]: { ...AUDIT_LOG, auditEntries: [AUDIT_LOG.auditEntries[0]] } });

      const result = await setup().callJson('cmj_getAuditLog', { sortBy: 'severity', order: 'asc', start: 2, limit: 10 });

      expect(sent(`${ADMIN}/audit`)[0].query).toMatchObject({ iDisplayStart: 2, iDisplayLength: 10, sortColumn: 'severity', sSortDir_0: 'asc' });
      expect(result.data.nextStart).toBeUndefined();
    });
  });

  describe('cmj_getAuditLogEntry', () => {
    it('reads an entry with its details, searching their messages', async () => {
      routeRequests({
        [`GET ${ADMIN}/audit/{id}`]: {
          ...AUDIT_LOG.auditEntries[0], iTotalRecords: 40, iTotalDisplayRecords: 2,
          detailEntries: [
            { message: 'Workflow &quot;Bug flow&quot; was modified', severity: 'INFO', date: 1764504001000 },
            { message: 'Workflow scheme <i>HSP</i> could not be matched', severity: 'WARNING', date: 1764504002000 },
          ],
        },
      });

      const result = await setup().callJson('cmj_getAuditLogEntry', { entryId: 12, search: 'workflow' });

      expect(sent(`${ADMIN}/audit/{id}`)[0]).toMatchObject({
        path: { id: 12 },
        query: { sEcho: '1', sSearch: 'workflow', iDisplayStart: 0, iDisplayLength: 100, sortColumn: 'date', sSortDir_0: 'asc' },
      });
      expect(result.data).toMatchObject({ id: 12, severity: 'WARNING', detailsTotal: 40, detailsMatching: 2, start: 0 });
      expect(result.data.details).toEqual([
        { date: new Date(1764504001000).toISOString(), severity: 'INFO', message: 'Workflow "Bug flow" was modified' },
        { date: new Date(1764504002000).toISOString(), severity: 'WARNING', message: 'Workflow scheme HSP could not be matched' },
      ]);
    });

    it('pages the details and leaves the search out when none is given', async () => {
      routeRequests({ [`GET ${ADMIN}/audit/{id}`]: { id: 11, iTotalRecords: 150, iTotalDisplayRecords: 150, detailEntries: [{ message: 'Step' }] } });

      const result = await setup().callJson('cmj_getAuditLogEntry', { entryId: 11, start: 100, limit: 1, order: 'desc' });

      expect(sent(`${ADMIN}/audit/{id}`)[0].query).toEqual({ sEcho: '1', iDisplayStart: 100, iDisplayLength: 1, sortColumn: 'date', sSortDir_0: 'desc' });
      expect(result.data).toMatchObject({ detailsTotal: 150, nextStart: 101 });
      expect(result.data).not.toHaveProperty('detailsMatching');
    });

    it('says an unknown entry was not found', async () => {
      routeRequests({ [`GET ${ADMIN}/audit/{id}`]: apiError(404) });

      const result = await setup().callJson('cmj_getAuditLogEntry', { entryId: 999 });

      expect(JSON.stringify(result)).toContain('Audit log entry 999 was not found (404)');
    });
  });

  it('reads a deployment\'s status with the reason it failed', async () => {
    routeRequests({ [`GET ${API}/deployments/{id}`]: { id: 7, status: 'failed', reason: 'Some explanation of the failure' } });

    const result = await setup().callJson('cmj_getDeploymentStatus', { deploymentId: 7 });

    expect(sent(`${API}/deployments/{id}`)[0].path).toEqual({ id: 7 });
    expect(result.data).toEqual({ id: 7, status: 'failed', reason: 'Some explanation of the failure' });
  });

  describe('detection', () => {
    it('finds CMJ when the snapshot list answers', async () => {
      routeRequests({ [`GET ${API}/snapshots`]: SNAPSHOTS });

      await expect(probeCmj(1000)).resolves.toEqual(SNAPSHOTS);
    });

    it.each([401, 403])('leaves CMJ out without a warning when it refuses with %i, as it does anyone but an administrator', async (status) => {
      routeRequests({ [`GET ${API}/snapshots`]: apiError(status) });

      await expect(probeCmj(1000)).rejects.toMatchObject({ status: 404 });
    });

    it('passes any other failure on, so detection warns about it', async () => {
      routeRequests({ [`GET ${API}/snapshots`]: apiError(500) });

      await expect(probeCmj(1000)).rejects.toMatchObject({ status: 500 });
    });
  });
});
