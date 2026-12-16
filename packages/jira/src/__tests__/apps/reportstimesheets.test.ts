import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { REPORTS_TIMESHEETS_CATALOG } from '../../apps/reportstimesheets/catalog.js';
import { probeReportsTimesheets } from '../../apps/reportstimesheets/client.js';
import { registerReportsTimesheetsReadTools } from '../../apps/reportstimesheets/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  query?: Record<string, unknown>;
}

const BASE = '/aio-jr/1.0';
const PING = `GET ${BASE}/public/ping`;
const ACCESS = `GET ${BASE}/admin-read/addOnPermissions`;
const SAVED = `GET ${BASE}/user/reports`;
const SHARED = `GET ${BASE}/user/reports/shared`;
const TEAMS = `GET ${BASE}/user/teams`;
const SHARED_TEAMS = `GET ${BASE}/user/teams/shared`;
const QUEUE = `GET ${BASE}/timesheet/approvalQueue`;
const BACKUP_QUEUE = `GET ${BASE}/timesheet/backUpApprovalQueue`;
const PAST = `GET ${BASE}/timesheet/pastApprovals`;
const MYSELF = 'GET /api/2/myself';
const MY_PERMISSIONS = 'GET /api/2/mypermissions';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

const calls = (route: string) => mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);
const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

function setup() {
  const recorder = createRecordingRegistrar();
  registerReportsTimesheetsReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const person = (username: string, displayName: string) => ({
  ID: 7, toType: 'USER', username, displayName, accountId: `JIRAUSER-${username}`, emailAddress: `${username}@example.com`,
  timeZone: 'Europe/Berlin', tz: 'CET', type: 'USER', key: username,
});

const report = (id: number, name: string) => ({
  id, name, description: 'Hours by project', category: 'Time', lastModified: Date.UTC(2026, 11, 1), selectedPageIndex: 0,
  publishedLink: 'secret-link-123', lastPublishedDate: Date.UTC(2026, 11, 2), owner: person('jsmith', 'Jane Smith'),
  sharedWithUsers: [person('alee', 'Ann Lee')], sharedWithTeams: [], accessCode: 'code-456', hasAccessCode: true,
  pages: [{ id: 1, name: 'Summary', baseJql: 'project = SEC', reportResults: { rows: [] } }], shareCanEdit: false,
  canned: false, readOnly: false, owned: true, shareCount: 1, subscribed: true, nextSendDate: Date.UTC(2026, 11, 20),
  autoPublish: false, lastRunStatus: 'SUCCESS', runCount: 3,
});

const timesheet = (id: number, status: string) => ({
  ID: id, startDate: '2026-12-01', endDate: '2026-12-07', statusDate: '2026-12-08', submitter: person('alee', 'Ann Lee'),
  approver: person('jsmith', 'Jane Smith'), history: '[{"comment":"Late"}]', lastUpdateDate: '2026-12-08', accountId: 'JIRAUSER-alee',
  total: 40, hasNextApprover: false, nextApprover: null, approvedBy: 'JIRAUSER-jsmith', status, timeZone: 'Europe/Berlin',
  timeData: '{"PROJ-1":3600}', rawData: '{"worklogs":[]}', mismatch: false,
});

const OPEN = { [ACCESS]: '{"aio_access_create":null,"aio_access_other_time":null}' };
const permissions = (admin: boolean) => ({ permissions: { ADMINISTER: { havePermission: admin }, SYSTEM_ADMIN: { havePermission: false } } });

describe('Reports and Timesheets tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(REPORTS_TIMESHEETS_CATALOG.tools).sort());
    expect(Object.values(REPORTS_TIMESHEETS_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(REPORTS_TIMESHEETS_CATALOG.toolsets.reportstimesheets_reports.default).toBe(false);
  });

  it('detects the app with its public ping', async () => {
    routeRequests({ [PING]: 'UP' });
    await expect(probeReportsTimesheets(1000)).resolves.toBe('UP');

    routeRequests({ [PING]: apiError(404) });
    await expect(probeReportsTimesheets(1000)).rejects.toMatchObject({ status: 404 });
    expect(mockedRequest.mock.calls.every((call) => call[1].method === 'GET')).toBe(true);
  });

  it('lists saved and shared reports without links, access codes, emails or page contents', async () => {
    routeRequests({ ...OPEN, [SAVED]: [report(11, 'Hours')], [SHARED]: [{ ...report(12, 'Team load'), owned: false, readOnly: true, publishedLink: null }] });

    const { data } = await setup().callJson('reportstimesheets_listReports');

    expect(data).toEqual({
      saved: [{
        id: 11, name: 'Hours', description: 'Hours by project', category: 'Time', owner: { name: 'jsmith', displayName: 'Jane Smith' },
        owned: true, readOnly: false, canned: false, pages: ['Summary'], lastModified: '2026-12-01T00:00:00.000Z', published: true,
        lastPublished: '2026-12-02T00:00:00.000Z', shareCount: 1, subscribed: true, nextSend: '2026-12-20T00:00:00.000Z',
        lastRunStatus: 'SUCCESS',
      }],
      sharedWithYou: [expect.objectContaining({ id: 12, name: 'Team load', owned: false, readOnly: true, published: false })],
    });
    expect(JSON.stringify(data)).not.toMatch(/secret-link|code-456|example\.com|Ann Lee|Europe|project = SEC/);
    expect(mockedRequest.mock.calls.map((call) => call[1].url)).toEqual(['/aio-jr/1.0/admin-read/addOnPermissions', '/aio-jr/1.0/user/reports', '/aio-jr/1.0/user/reports/shared']);
  });

  it('reads only the reports asked for', async () => {
    routeRequests({ ...OPEN, [SHARED]: [] });

    expect((await setup().callJson('reportstimesheets_listReports', { scope: 'shared' })).data).toEqual({ sharedWithYou: [] });
    expect(calls(SAVED)).toHaveLength(0);
  });

  it('lists teams with their members by name only', async () => {
    const team = {
      ID: 3, toType: 'TEAM', name: 'Platform', owner: person('jsmith', 'Jane Smith'), memberCount: 2, shareCanEdit: true,
      members: [person('alee', 'Ann Lee')], memberTeams: [{ ID: 4, name: 'Mobile' }], sharedWithUsers: [person('bkim', 'Bo Kim')],
    };
    routeRequests({ ...OPEN, [TEAMS]: [team], [SHARED_TEAMS]: [] });

    const { data } = await setup().callJson('reportstimesheets_listTeams');

    expect(data).toEqual({
      own: [{
        id: 3, name: 'Platform', owner: { name: 'jsmith', displayName: 'Jane Smith' }, memberCount: 2,
        members: [{ name: 'alee', displayName: 'Ann Lee' }], memberTeams: ['Mobile'], canEdit: true,
      }],
      sharedWithYou: [],
    });
    expect(JSON.stringify(data)).not.toMatch(/example\.com|Bo Kim|JIRAUSER/);
  });

  it('lists the timesheets waiting for approval, marking those waiting for the caller as a backup', async () => {
    routeRequests({ ...OPEN, [QUEUE]: [timesheet(21, 'PENDING_APPROVAL')], [BACKUP_QUEUE]: [timesheet(22, 'PENDING_APPROVAL')] });

    const { data } = await setup().callJson('reportstimesheets_listTimesheetApprovals');

    expect(data).toEqual({
      timesheets: [
        {
          id: 21, submitter: { name: 'alee', displayName: 'Ann Lee' }, from: '2026-12-01', to: '2026-12-07', status: 'PENDING_APPROVAL',
          statusDate: '2026-12-08', total: 40, approver: { name: 'jsmith', displayName: 'Jane Smith' }, hasNextApprover: false,
          lastUpdated: '2026-12-08',
        },
        expect.objectContaining({ id: 22, asBackupApprover: true }),
      ],
    });
    expect(JSON.stringify(data)).not.toMatch(/Late|PROJ-1|worklogs|example\.com|JIRAUSER/);
  });

  it('lists past approvals with the date they reach back to', async () => {
    routeRequests({ ...OPEN, [PAST]: { lockApprovedAfter: 30, cutOffEndDate: Date.UTC(2026, 10, 16), results: [timesheet(23, 'APPROVED')] } });

    const { data } = await setup().callJson('reportstimesheets_listTimesheetApprovals', { state: 'past' });

    expect(data).toEqual({ endingAfter: '2026-11-16T00:00:00.000Z', timesheets: [expect.objectContaining({ id: 23, status: 'APPROVED' })] });
    expect(calls(QUEUE)).toHaveLength(0);
  });

  it('refuses someone outside the groups the app is open to, before reading anything', async () => {
    routeRequests({
      [ACCESS]: { aio_access_create: ['reporting-users'], aio_access_other_time: null },
      [MY_PERMISSIONS]: permissions(false),
      [MYSELF]: { name: 'bkim', groups: { size: 1, items: [{ name: 'jira-software-users' }] } },
    });

    const result = await setup().callJson('reportstimesheets_listReports');

    expect(result.error).toContain('open only to Jira administrators and the groups its settings name');
    expect(calls(MYSELF)[0][1].query).toEqual({ expand: 'groups' });
    expect(calls(SAVED)).toHaveLength(0);
  });

  it('lets in members of those groups and Jira administrators', async () => {
    const access = { [ACCESS]: { aio_access_create: ['reporting-users'] }, [TEAMS]: [], [SHARED_TEAMS]: [] };
    routeRequests({ ...access, [MY_PERMISSIONS]: permissions(false), [MYSELF]: { groups: { items: [{ name: 'reporting-users' }] } } });
    expect((await setup().callJson('reportstimesheets_listTeams')).data).toEqual({ own: [], sharedWithYou: [] });

    mockedRequest.mockClear();
    routeRequests({ ...access, [MY_PERMISSIONS]: permissions(true) });
    expect((await setup().callJson('reportstimesheets_listTeams')).data).toEqual({ own: [], sharedWithYou: [] });
    expect(calls(MYSELF)).toHaveLength(0);
  });

  it('reports a page in place of data, such as the login page, in words', async () => {
    routeRequests({ [ACCESS]: '<html><body><h1>Log in</h1><p>Your session has expired.</p></body></html>' });

    const result = await setup().callJson('reportstimesheets_listTeams');

    expect(result.error).toContain('Reports and Timesheets answered with a page instead of the app\'s access settings: Log in');
    expect(result.error).not.toContain('<h1>');
  });

  it('explains a missing app and a refusal', async () => {
    routeRequests({ [ACCESS]: apiError(404) });
    expect((await setup().callJson('reportstimesheets_listReports')).error).toContain('Check that Reports and Timesheets is installed and enabled');

    routeRequests({ ...OPEN, [SAVED]: apiError(403) });
    expect((await setup().callJson('reportstimesheets_listReports', { scope: 'saved' })).error).toContain('Reports and Timesheets refused this (403)');
  });
});
