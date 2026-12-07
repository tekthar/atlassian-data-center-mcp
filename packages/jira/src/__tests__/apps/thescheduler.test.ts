import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { THE_SCHEDULER_CATALOG } from '../../apps/thescheduler/catalog.js';
import { probeTheScheduler } from '../../apps/thescheduler/client.js';
import { registerTheSchedulerReadTools } from '../../apps/thescheduler/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
  body?: unknown;
}

const BASE = '/thescheduler/1.0';
const PROJECT = 'GET /api/2/project/{projectIdOrKey}';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

const sent = (method: string, url: string) =>
  mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.method === method && options.url === url);
const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

function setup() {
  const recorder = createRecordingRegistrar();
  registerTheSchedulerReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const CALENDAR = {
  id: 3, name: 'Poland holidays', calendarType: 'GLOBAL', projectId: null, calendarDaysOfWeekOff: ['SATURDAY', 'SUNDAY'],
  calendarDates: [{ id: 1, date: '2026-12-25', description: 'Christmas' }, { id: 2, date: '2026-12-26', description: '<b>Boxing</b> Day' }],
};

const TRIGGER = {
  id: 8, triggerType: 'CRON', triggerExpression: '0 0 9 ? * MON', triggerExpressionSummary: 'At 09:00 every Monday', cronExpression: '0 0 9 ? * MON',
  timeZone: 'Europe/Warsaw', timeZoneFormatted: '(GMT+01:00) Warsaw', intervalType: null, startDate: Date.UTC(2026, 0, 5), endDate: null,
  startDateFormatted: '05/Jan/26', nextFireTime: Date.UTC(2026, 11, 7, 8), nextFireTimeFormatted: '07/Dec/26 9:00 AM', skipScheduledExecutionAfterManual: true,
};

/** A scheduled issue as ScheduledIssueMinBean writes it, with the avatars and permission flags the tools leave out. */
const minBean = (extra: Record<string, unknown> = {}) => ({
  id: 42, name: 'Weekly backup check', description: 'Checks the <i>backups</i>', state: 'ACTIVE', disabled: false,
  projectId: 10000, projectKey: 'OPS', projectName: 'Operations', projectAvatarUrl: 'https://jira/avatar/1',
  issueTypeId: 10002, issueTypeName: 'Task', issueTypeIcon: 'https://jira/icon/task', summary: 'Check backups for week ${week}', priorityName: 'High', priorityIcon: 'https://jira/p',
  owner: 'anna', ownerUserKey: 'JIRAUSER10000', ownerFullName: 'Anna Nowak', ownerAvatar: 'https://jira/a',
  assignee: 'piotr', assigneeFullName: 'Piotr Kowal', assigneeAvatar: 'https://jira/b', reporter: 'anna', reporterFullName: 'Anna Nowak',
  createdBy: 'anna', createdByFullName: 'Anna Nowak', createdAt: Date.UTC(2026, 0, 2, 10), modifiedBy: 'piotr', modifiedByFullName: 'Piotr Kowal', modifiedAt: Date.UTC(2026, 10, 3, 12),
  prevFireTime: Date.UTC(2026, 10, 30, 8), nextFireTime: Date.UTC(2026, 11, 7, 8), fireCount: 47, lastExecutionStatusResult: 'CREATE_ISSUE',
  triggers: [TRIGGER], calendar: CALENDAR, hasClonePermission: true, hasManagePermission: true, hasSharePermission: false,
  validationResult: { valid: true, errors: {}, errorMessages: [] }, createAsSubtask: false, subtasksCount: 0,
  ...extra,
});

const fullBean = (extra: Record<string, unknown> = {}) => minBean({
  issueDescription: { field: '<p>Run the <b>restore</b> test</p>', renderedCorrectly: true },
  labels: ['ops', 'backup'], initialStatus: { id: '1', name: 'To Do', color: 'blue-gray' },
  fields: [{ id: 1, fieldName: 'summary', fieldClassName: 'SummarySystemField' }],
  params: [{ id: 1, paramName: 'summary', paramValue: 'Check backups for week ${week}' }, { id: 2, paramName: 'customfield_10100', paramValue: 'Nightly' }, { id: 3, paramName: 'labels', paramValue: '' }],
  increasePriority: true, createWhenResolution: true, createWhenPriorityHasMaxValue: false,
  createLinked: 'PREVIOUS', createLinkedType: '10003', createLinkedTypeDescription: 'relates to', createLinkedDirection: 'OUTWARD',
  dueDate: '3d', dueDateType: 'RELATIVE', dueDateIsSkipNonBusinessDays: true, dueDateIsSkipCalendarDays: false,
  scheduledIssueShareBean: { everyone: false, lead: true, roles: ['Administrators'], users: [{ key: 'JIRAUSER10001', name: 'piotr', displayName: 'Piotr Kowal', avatarUrl: 'https://jira/b' }], groups: ['ops-team'] },
  ...extra,
});

const run = (id: number, extra: Record<string, unknown> = {}) => ({
  id, scheduledJobId: 42, scheduledJobName: 'Weekly backup check', issueId: '20000', issueKey: `OPS-${id}`, projectId: 10000, projectKey: 'OPS', projectName: 'Operations', projectAvatarId: 10400,
  issueTypeName: 'Task', issueTypeIcon: 'https://jira/icon', issueStatusName: 'Done', issueStatusColor: 'green', issueSummary: 'Check backups for week 48',
  firedAt: '30/Nov/26 9:00 AM', firedAtTimestamp: Date.UTC(2026, 10, 30, 8), createdTimestamp: Date.UTC(2026, 10, 30, 8, 0, 2),
  executionType: 'SCHEDULED', executionResult: 'CREATE_ISSUE', firedByUserName: 'anna', firedByFullName: 'Anna Nowak', firedByAvatar: 'https://jira/a',
  userHasAccess: true, errorMessage: null, errorStacktrace: null, disabledSI: false,
  createdIssues: [{ issueId: 20000, issueKey: `OPS-${id}`, issueSummary: 'Check backups for week 48' }, { issueId: 20001, issueKey: 'OPS-900', issueSummary: 'Restore one file', issueTypeName: 'Sub-task', issueStatusName: 'To Do' }],
  ...extra,
});

const FAILED_RUN = run(7, {
  issueKey: null, issueSummary: null, issueStatusName: null, createdIssues: [], executionResult: 'FAILED', executionType: 'WORKFLOW',
  transitionSource: { issueKey: 'OPS-3', issueTypeName: 'Bug' }, errorMessage: 'Field <b>Component</b> is required', errorStacktrace: 'java.lang.IllegalStateException: at pl.com.tt.Secret.run(Secret.java:12)',
});

const upcoming = (at: number, extra: Record<string, unknown> = {}) => ({
  scheduledJobId: 42, scheduledJobName: 'Weekly backup check', projectKey: 'OPS', issueTypeName: 'Task', issueTypeIcon: 'https://jira/icon', issueSummary: 'Check backups for week 49',
  issueDescription: '<p>long</p>', priorityName: 'High', assigneeDisplayName: 'Piotr Kowal', reporterDisplayName: 'Anna Nowak', executionTimeString: '07/Dec/26 9:00 AM',
  executionTimestamp: at, executionType: 'SCHEDULED', executionResult: 'CREATE_ISSUE', userHasAccess: true, dueDate: '10/Dec/26', ...extra,
});

describe('The Scheduler tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(THE_SCHEDULER_CATALOG.tools).sort());
    expect(Object.values(THE_SCHEDULER_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(THE_SCHEDULER_CATALOG.toolsets.thescheduler_schedules.default).toBe(false);
  });

  it('detects the app with GET /users/user-timezone, which reads only', async () => {
    routeRequests({ [`GET ${BASE}/users/user-timezone`]: { formattedTimeZone: '(GMT+01:00) Warsaw', timeZoneId: 'Europe/Warsaw' } });

    await probeTheScheduler(1000);

    expect(sent('GET', `${BASE}/users/user-timezone`)).toHaveLength(1);
  });

  it('lists the projects whose scheduled issues you may browse', async () => {
    routeRequests({ [`GET ${BASE}/project/permissions/browse`]: [{ id: 10000, key: 'OPS', name: 'Operations', avatar: 'https://jira/avatar/1' }] });

    const { data } = await setup().callJson('thescheduler_getProjects', {});

    expect(data).toEqual({ total: 1, projects: [{ id: 10000, key: 'OPS', name: 'Operations' }] });
  });

  it("lists a project's scheduled issues by its key, leaving avatars and permission flags out", async () => {
    const invalid = minBean({ id: 43, name: 'Old report', state: 'INVALID', triggers: [], calendar: null, validationResult: { valid: false, errors: { owner: 'The owner is inactive' }, errorMessages: ['Issue type <i>Report</i> is missing'] } });
    routeRequests({ [PROJECT]: { id: '10000', key: 'OPS' }, [`GET ${BASE}/scheduled-issue/project/{projectId}`]: { data: [minBean(), invalid], total: 5 } });

    const { data } = await setup().callJson('thescheduler_getScheduledIssues', { projectKey: 'OPS', maxResults: 2 });

    expect(sent('GET', `${BASE}/scheduled-issue/project/{projectId}`)[0]).toMatchObject({ path: { projectId: 10000 }, query: { offset: 0, limit: 2, min: true } });
    expect(JSON.stringify(data)).not.toMatch(/https:\/\/jira|Permission|JIRAUSER/);
    expect(data).toMatchObject({ project: 'OPS', total: 5, startAt: 0, moreAvailable: true });
    expect(data.scheduledIssues[0]).toEqual({
      id: 42, name: 'Weekly backup check', description: 'Checks the backups', state: 'ACTIVE', project: 'OPS', issueType: 'Task', summary: 'Check backups for week ${week}', priority: 'High',
      assignee: { username: 'piotr', displayName: 'Piotr Kowal' }, reporter: { username: 'anna', displayName: 'Anna Nowak' }, owner: { username: 'anna', displayName: 'Anna Nowak' },
      triggers: [{ type: 'CRON', summary: 'At 09:00 every Monday', cron: '0 0 9 ? * MON', timeZone: 'Europe/Warsaw', starts: '2026-01-05T00:00:00.000Z', nextRun: '2026-12-07T08:00:00.000Z', skipsNextRunAfterManualRun: true }],
      calendar: 'Poland holidays', nextRun: '2026-12-07T08:00:00.000Z', lastRun: '2026-11-30T08:00:00.000Z', runCount: 47, lastResult: 'CREATE_ISSUE',
    });
    expect(data.scheduledIssues[1].problems).toEqual(['Issue type Report is missing', 'The owner is inactive']);
  });

  it("lists every project's scheduled issues without a project, a page at a time", async () => {
    routeRequests({ [`GET ${BASE}/scheduled-issue`]: { data: [minBean()], total: 1 } });

    const { data } = await setup().callJson('thescheduler_getScheduledIssues', { startAt: 0 });

    expect(sent('GET', `${BASE}/scheduled-issue`)[0].query).toEqual({ offset: 0, limit: 50, min: true });
    expect(data).toMatchObject({ total: 1, startAt: 0 });
    expect(data.moreAvailable).toBeUndefined();
  });

  it('reads one scheduled issue in full, with the fields it sets, its calendar and sharing', async () => {
    routeRequests({ [`GET ${BASE}/scheduled-issue/{scheduledIssueId}`]: fullBean() });

    const { data } = await setup().callJson('thescheduler_getScheduledIssue', { scheduledIssueId: 42 });

    expect(sent('GET', `${BASE}/scheduled-issue/{scheduledIssueId}`)[0].path).toEqual({ scheduledIssueId: 42 });
    expect(JSON.stringify(data)).not.toMatch(/https:\/\/jira|Permission|SummarySystemField/);
    expect(data).toMatchObject({
      id: 42, issueDescription: 'Run the restore test', labels: ['ops', 'backup'], initialStatus: 'To Do',
      dueDate: { value: '3d', type: 'RELATIVE', skipsNonBusinessDays: true },
      increasesPriority: { newIssueWhenResolved: true },
      linksToPrevious: { mode: 'PREVIOUS', linkType: 'relates to', direction: 'OUTWARD' },
      fieldValues: [{ field: 'summary', value: 'Check backups for week ${week}' }, { field: 'customfield_10100', value: 'Nightly' }],
      calendar: { id: 3, name: 'Poland holidays', scope: 'GLOBAL', weekdaysOff: ['SATURDAY', 'SUNDAY'], datesOff: [{ date: '2026-12-25', description: 'Christmas' }, { date: '2026-12-26', description: 'Boxing Day' }], datesOffCount: 2 },
      sharedWith: { projectLead: true, roles: ['Administrators'], groups: ['ops-team'], users: [{ username: 'piotr', displayName: 'Piotr Kowal' }] },
      created: '2026-01-02T10:00:00.000Z', createdBy: { username: 'anna', displayName: 'Anna Nowak' }, modified: '2026-11-03T12:00:00.000Z',
    });
  });

  it('sees upcoming runs for a project, up to a day, and for one scheduled issue', async () => {
    routeRequests({
      [PROJECT]: { id: '10000', key: 'OPS' },
      [`GET ${BASE}/execution/upcoming/amount-limit`]: { entries: [upcoming(Date.UTC(2026, 11, 7, 8)), upcoming(Date.UTC(2026, 11, 14, 8))], limitReached: false },
      [`GET ${BASE}/execution/upcoming/date-limit`]: { entries: [upcoming(Date.UTC(2026, 11, 7, 8))], limitReached: true },
      [`POST ${BASE}/execution/upcoming/amount-limit/selected`]: { entries: [upcoming(Date.UTC(2026, 11, 7, 8), { executionResult: 'CALENDAR_DAY_OFF' })] },
    });

    const project = await setup().callJson('thescheduler_getUpcomingRuns', { projectKey: 'OPS', maxResults: 5 });
    expect(sent('GET', `${BASE}/execution/upcoming/amount-limit`)[0].query).toEqual({ projectId: 10000, limit: 5 });
    expect(project.data).toEqual({
      project: 'OPS', total: 2,
      runs: [
        { at: '2026-12-07T08:00:00.000Z', scheduledIssue: { id: 42, name: 'Weekly backup check' }, project: 'OPS', issueType: 'Task', summary: 'Check backups for week 49', priority: 'High', assignee: 'Piotr Kowal', reporter: 'Anna Nowak', dueDate: '10/Dec/26', trigger: 'SCHEDULED', expectedResult: 'CREATE_ISSUE' },
        expect.objectContaining({ at: '2026-12-14T08:00:00.000Z' }),
      ],
    });

    const untilDay = await setup().callJson('thescheduler_getUpcomingRuns', { until: '2026-12-31' });
    expect(sent('GET', `${BASE}/execution/upcoming/date-limit`)[0].query).toEqual({ date: '2026-12-31', projectId: undefined });
    expect(untilDay.data).toMatchObject({ until: '2026-12-31', total: 1, moreAvailable: true });

    const one = await setup().callJson('thescheduler_getUpcomingRuns', { scheduledIssueId: 42, projectKey: 'OPS' });
    expect(sent('POST', `${BASE}/execution/upcoming/amount-limit/selected`)[0]).toMatchObject({ body: [42], query: { limit: 20 } });
    expect(one.data.runs[0].expectedResult).toBe('CALENDAR_DAY_OFF');
    expect(sent('GET', '/api/2/project/{projectIdOrKey}')).toHaveLength(1);
  });

  it("reads a project's run history, leaving stack traces out and keeping subtasks", async () => {
    routeRequests({ [PROJECT]: { id: '10000', key: 'OPS' }, [`GET ${BASE}/execution/history/amount-limit`]: { entries: [run(950), FAILED_RUN], limitReached: false } });

    const { data } = await setup().callJson('thescheduler_getRunHistory', { projectKey: 'OPS' });

    expect(sent('GET', `${BASE}/execution/history/amount-limit`)[0].query).toEqual({ projectId: 10000, limit: 20 });
    expect(JSON.stringify(data)).not.toMatch(/Secret|IllegalState|https:\/\/jira/);
    expect(data.runs).toEqual([
      {
        id: 950, at: '2026-11-30T08:00:00.000Z', scheduledIssue: { id: 42, name: 'Weekly backup check' }, trigger: 'SCHEDULED', result: 'CREATE_ISSUE', ranBy: { username: 'anna', displayName: 'Anna Nowak' },
        project: 'OPS', issueKey: 'OPS-950', issueSummary: 'Check backups for week 48', issueType: 'Task', issueStatus: 'Done', issueCreated: '2026-11-30T08:00:02.000Z',
        alsoCreated: [{ key: 'OPS-900', summary: 'Restore one file', type: 'Sub-task', status: 'To Do' }],
      },
      {
        id: 7, at: '2026-11-30T08:00:00.000Z', scheduledIssue: { id: 42, name: 'Weekly backup check' }, trigger: 'WORKFLOW', result: 'FAILED', ranBy: { username: 'anna', displayName: 'Anna Nowak' },
        triggeredByIssue: 'OPS-3', project: 'OPS', issueType: 'Task', issueCreated: '2026-11-30T08:00:02.000Z', error: 'Field Component is required',
      },
    ]);
  });

  it('reads failed runs since a day through the failed-run routes, and for one scheduled issue keeps only its failures', async () => {
    routeRequests({
      [PROJECT]: { id: '10000', key: 'OPS' },
      [`GET ${BASE}/execution/history/failed/date-limit/project/{projectId}`]: { entries: [FAILED_RUN], limitReached: false },
      [`GET ${BASE}/execution/history/failed/amount-limit`]: { entries: [FAILED_RUN] },
      [`POST ${BASE}/execution/history/selected/amount-limit`]: { entries: [run(950), FAILED_RUN, run(8, { executionResult: 'INCOMPLETE' })] },
      [`POST ${BASE}/execution/history/selected/date-limit`]: { entries: [run(950)] },
    });

    await setup().callJson('thescheduler_getRunHistory', { projectKey: 'OPS', failedOnly: true, since: '2026-11-01' });
    expect(sent('GET', `${BASE}/execution/history/failed/date-limit/project/{projectId}`)[0]).toMatchObject({ path: { projectId: 10000 }, query: { dateSince: Date.UTC(2026, 10, 1) } });

    await setup().callJson('thescheduler_getRunHistory', { failedOnly: true, maxResults: 3 });
    expect(sent('GET', `${BASE}/execution/history/failed/amount-limit`)[0].query).toEqual({ limit: 3 });

    const one = await setup().callJson('thescheduler_getRunHistory', { scheduledIssueId: 42, failedOnly: true });
    expect(sent('POST', `${BASE}/execution/history/selected/amount-limit`)[0]).toMatchObject({ body: [42], query: { limit: 20 } });
    expect(one.data).toMatchObject({ scheduledIssueId: 42, failedOnly: true, total: 2 });
    expect(one.data.runs.map((entry: { result: string }) => entry.result)).toEqual(['FAILED', 'INCOMPLETE']);

    await setup().callJson('thescheduler_getRunHistory', { scheduledIssueId: 42, since: '2026-11-01' });
    expect(sent('POST', `${BASE}/execution/history/selected/date-limit`)[0]).toMatchObject({ body: [42], query: { date: '2026-11-01' } });
  });

  it('explains a missing scheduled issue and a refusal', async () => {
    routeRequests({ [`GET ${BASE}/scheduled-issue/{scheduledIssueId}`]: apiError(404), [`GET ${BASE}/execution/history/amount-limit`]: apiError(403) });

    const missing = await setup().callJson('thescheduler_getScheduledIssue', { scheduledIssueId: 99 });
    const refused = await setup().callJson('thescheduler_getRunHistory', {});

    expect(JSON.stringify(missing)).toContain('Scheduled issue 99 was not found');
    expect(JSON.stringify(refused)).toContain('needs a Jira administrator');
  });
});
