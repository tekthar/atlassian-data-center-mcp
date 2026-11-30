import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { TIME_TO_SLA_CATALOG } from '../../apps/timetosla/catalog.js';
import { registerTimeToSlaReadTools } from '../../apps/timetosla/read-tools.js';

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

const BASE = '/tts-api/1.0';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[options.url];
    if (route === undefined) throw new Error(`Unexpected request to ${options.url}`);
    if (route instanceof Error) throw route;
    return route;
  });
}

const sentTo = (url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.url === url);
const failure = (status: number, body?: unknown) => Object.assign(new Error(`Failed with ${status}`), { status, body });
/** A Time to SLA that doesn't serve /sla-configurations, so the older /sla routes are read. */
const LEGACY_ONLY = { [`${BASE}/sla-configurations`]: failure(404), [`${BASE}/sla-configurations/{slaId}`]: failure(404) };

function setup() {
  const recorder = createRecordingRegistrar();
  registerTimeToSlaReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

// Shaped like the answers in Appfire's REST API page for Time to SLA 12.
const ISSUE_SLA = {
  created: '2025-08-19T10:28:07.006981Z', issueSlaId: 5, issueKey: 'SUP-21', slaId: 1, slaKey: { id: 1 }, slaName: 'Time to first response',
  slaValueAsDurationString: '1d', workingCalendarName: '8x5 Calendar', slaValueType: 'SLA_VALUE', notMuchTime: 80, slaStatus: 'STILL',
  slaValue: 28800, endDate: null, targetDate: '2025-08-20T10:22:41.013Z', workingDuration: 24300, remainingDuration: 4500,
  overdueDuration: 0, pausedDuration: 0, elapsedPercentage: 84, inNonWorkingHours: false, inNonWorkingDays: false, inCriticalZone: true,
  synchronizing: false, businessDayHours: 8, started: true, startDate: '2025-08-19T10:22:41.013Z', finished: false, paused: false,
  indexedState: 'RUNNING',
};
const BREACHED = {
  ...ISSUE_SLA, issueSlaId: 2, issueKey: 'SUP-18', slaStatus: 'EXCEED', workingDuration: 954380, remainingDuration: 0,
  overdueDuration: 925580, elapsedPercentage: 3314, targetDate: '2025-06-24T14:00:00Z',
};
const MET = {
  ...ISSUE_SLA, issueSlaId: 1, issueKey: 'SUP-17', slaId: 2, slaName: 'Time to resolution', slaStatus: 'SUCCESS', workingDuration: 3247,
  remainingDuration: 25553, inCriticalZone: false, finished: true, endDate: '2025-08-14T12:17:25.361Z', indexedState: 'FINISHED',
};
const PAUSED = { ...ISSUE_SLA, issueKey: 'SUP-30', paused: true, inCriticalZone: false, pausedDuration: 7260, inNonWorkingHours: true };

describe('Time to SLA tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in toolsets that are off by default', () => {
    expect(Object.keys(TIME_TO_SLA_CATALOG.tools)).toHaveLength(5);
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(TIME_TO_SLA_CATALOG.tools).sort());
    expect(Object.values(TIME_TO_SLA_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(Object.values(TIME_TO_SLA_CATALOG.toolsets).every((toolset) => !toolset.default)).toBe(true);
  });

  it('gets an issue\'s SLAs with their state, goal, working time and deadline', async () => {
    routeRequests({ [`${BASE}/sla/issue/{issueKey}`]: [ISSUE_SLA, MET] });

    const result = await setup().callJson('tts_getIssueSlas', { issueKey: 'SUP-21' });

    expect(sentTo(`${BASE}/sla/issue/{issueKey}`)[0]).toMatchObject({ method: 'GET', path: { issueKey: 'SUP-21' }, query: { slaId: undefined } });
    expect(result.data).toEqual({
      issueKey: 'SUP-21',
      slas: [
        {
          issueKey: 'SUP-21', slaId: 1, sla: 'Time to first response', state: 'running', atRisk: true, goal: '1d', elapsed: '6h 45m',
          remaining: '1h 15m', elapsedPercent: 84, startedAt: '2025-08-19T10:22:41.013Z', deadline: '2025-08-20T10:22:41.013Z',
          calendar: '8x5 Calendar', businessDayHours: 8,
        },
        {
          issueKey: 'SUP-17', slaId: 2, sla: 'Time to resolution', state: 'met', finished: true, goal: '1d', elapsed: '54m',
          elapsedPercent: 84, startedAt: '2025-08-19T10:22:41.013Z', deadline: '2025-08-20T10:22:41.013Z',
          stoppedAt: '2025-08-14T12:17:25.361Z', calendar: '8x5 Calendar', businessDayHours: 8,
        },
      ],
    });
  });

  it('reports a breached SLA\'s overdue time and a paused one outside working hours', async () => {
    routeRequests({ [`${BASE}/sla/issue/{issueKey}`]: [BREACHED, PAUSED] });

    const { data } = await setup().callJson('tts_getIssueSlas', { issueKey: 'SUP-18' });

    expect(data.slas[0]).toMatchObject({ state: 'breached', elapsed: '265h 6m', overdue: '257h 6m' });
    expect(data.slas[0]).not.toHaveProperty('atRisk');
    expect(data.slas[0]).not.toHaveProperty('remaining');
    expect(data.slas[1]).toMatchObject({ state: 'paused', remaining: '1h 15m', pausedFor: '2h 1m', outsideWorkingTime: true });
  });

  it('reads one SLA answered alone, and an SLA without data as none', async () => {
    routeRequests({ [`${BASE}/sla/issue/{issueKey}`]: MET });
    const one = await setup().callJson('tts_getIssueSlas', { issueKey: 'SUP-17', slaId: 2 });
    expect(sentTo(`${BASE}/sla/issue/{issueKey}`)[0].query).toEqual({ slaId: 2 });
    expect(one.data.slas).toHaveLength(1);
    expect(one.data.slas[0]).toMatchObject({ slaId: 2, state: 'met' });

    routeRequests({ [`${BASE}/sla/issue/{issueKey}`]: '' });
    const none = await setup().callJson('tts_getIssueSlas', { issueKey: 'SUP-17', slaId: 3 });
    expect(none.data).toEqual({ issueKey: 'SUP-17', slas: [], note: expect.stringContaining('no SLA data') });
  });

  it('passes on why Time to SLA turned down an issue it does not know', async () => {
    routeRequests({ [`${BASE}/sla/issue/{issueKey}`]: failure(400, { message: 'Issue with given key "SUP-999" could not be found.' }) });

    const result = await setup().callJson('tts_getIssueSlas', { issueKey: 'SUP-999' });

    expect(result.error).toBe('Time to SLA did not accept this: Issue with given key "SUP-999" could not be found.');
  });

  it('refuses an issue key that is not one, before calling', async () => {
    await expect(setup().call('tts_getIssueSlas', { issueKey: 'SUP 21' })).rejects.toThrow();
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('finds the SLAs of the issues a JQL search finds, counted by state, a page at a time', async () => {
    routeRequests({
      [`${BASE}/sla/issue`]: { totalIssues: 250, pagesCount: 9, start: 100, niceStart: 101, end: 200, nextStart: 200, previousStart: 0, slas: [ISSUE_SLA, BREACHED, MET, PAUSED] },
    });

    const { data } = await setup().callJson('tts_findIssueSlas', { jql: 'project = SUP', index: 100, max: 100 });

    expect(sentTo(`${BASE}/sla/issue`)[0].query).toEqual({ jql: 'project = SUP', slaId: undefined, index: 100, max: 100 });
    expect(data).toMatchObject({ totalIssues: 250, index: 100, nextIndex: 200, byState: { running: 1, atRisk: 1, breached: 1, met: 1, paused: 1 } });
    expect(data.slas.map((sla: { issueKey: string }) => sla.issueKey)).toEqual(['SUP-21', 'SUP-18', 'SUP-17', 'SUP-30']);
  });

  it('keeps only the SLAs in the states asked for, and stops paging at the last page', async () => {
    routeRequests({ [`${BASE}/sla/issue`]: { totalIssues: 4, start: 0, end: 4, nextStart: 4, slas: [ISSUE_SLA, BREACHED, MET, PAUSED] } });

    const { data } = await setup().callJson('tts_findIssueSlas', { jql: 'project = SUP', slaId: 1, states: ['breached', 'atRisk'] });

    expect(sentTo(`${BASE}/sla/issue`)[0].query).toEqual({ jql: 'project = SUP', slaId: 1, index: 0, max: 50 });
    expect(data.slas.map((sla: { issueKey: string }) => sla.issueKey)).toEqual(['SUP-21', 'SUP-18']);
    expect(data.byState).toEqual({ running: 1, atRisk: 1, breached: 1, met: 1, paused: 1 });
    expect(data).not.toHaveProperty('nextIndex');
  });

  it('refuses more than 100 issues a page and an unknown state, before calling', async () => {
    await expect(setup().call('tts_findIssueSlas', { jql: 'project = SUP', max: 101 })).rejects.toThrow();
    await expect(setup().call('tts_findIssueSlas', { jql: 'project = SUP', states: ['late'] })).rejects.toThrow();
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('explains an SLA on an issue from its history, looking up the issue id', async () => {
    routeRequests({
      '/api/2/issue/{issueIdOrKey}': { id: '10101', key: 'SUP-18' },
      [`${BASE}/sla-history-new`]: {
        slaState: {
          deadline: '2025-06-24T14:00:00Z', remainingDuration: 0, overdueDuration: 3600, elapsedPercentage: 112, state: 'EXCEED',
          elapsedDuration: 32400, pausedDuration: 0, startTime: '2025-06-23T14:09:09.895Z', endTime: null,
          startCondition: 'Entered in \'In Progress\' status', endCondition: 'Public comment from jira-software-users',
          slaGoal: { durationGoal: 28800, nextBusinessDay: null, fixedGoal: null }, goalCondition: 'Remaining issues Duration=\'1d\'',
          slaGoalContext: { type: 'FIXED_DURATION', duration: '1d' }, nbdGoalDeadline: null,
        },
        calendarName: '8x5 Calendar',
        slaEventDtos: [
          { authorName: 'anna', authorAvatarUrl: 'http://jira/avatar', eventTime: '2025-06-23T14:09:07.675Z', stateType: null, eventType: 'ISSUE_CREATED', overallElapsed: null },
          { authorName: 'anna', eventTime: '2025-06-23T14:09:09.895Z', stateType: 'RUNNING', eventDuration: 0, eventType: 'START', overallElapsed: 0, overallPaused: 0, overallOverdue: 0, isBreached: false },
          { authorName: 'system', eventTime: '2025-06-24T14:00:00Z', stateType: 'RUNNING', eventType: 'BREACHED', overallElapsed: 28800, overallPaused: 0, overallOverdue: 0, isBreached: true },
        ],
        hoursOfBusinessDay: '8.00',
        issueKey: 'SUP-18',
      },
    });

    const result = await setup().callJson('tts_getIssueSlaHistory', { issueKey: 'SUP-18', slaId: 1 });

    expect(sentTo('/api/2/issue/{issueIdOrKey}')[0].path).toEqual({ issueIdOrKey: 'SUP-18' });
    expect(sentTo(`${BASE}/sla-history-new`)[0].query).toEqual({ issueId: '10101', slaId: 1 });
    expect(result.data).toEqual({
      issueKey: 'SUP-18', slaId: 1, state: 'breached',
      startCondition: 'Entered in \'In Progress\' status', stopCondition: 'Public comment from jira-software-users',
      goal: 'Remaining issues Duration=\'1d\'', startedAt: '2025-06-23T14:09:09.895Z', deadline: '2025-06-24T14:00:00Z',
      elapsed: '9h 0m', overdue: '1h 0m', elapsedPercent: 112, calendar: '8x5 Calendar', businessDayHours: 8,
      events: [
        { at: '2025-06-23T14:09:07.675Z', event: 'ISSUE_CREATED', by: 'anna' },
        { at: '2025-06-23T14:09:09.895Z', event: 'START', by: 'anna', clock: 'RUNNING', elapsed: '0s' },
        { at: '2025-06-24T14:00:00Z', event: 'BREACHED', by: 'system', clock: 'RUNNING', breached: true, elapsed: '8h 0m' },
      ],
    });
  });

  it('says an SLA has no history on an issue when Time to SLA answers null, rather than calling it running', async () => {
    routeRequests({ '/api/2/issue/{issueIdOrKey}': { id: '10101', key: 'SUP-21' }, [`${BASE}/sla-history-new`]: null });

    const result = await setup().callJson('tts_getIssueSlaHistory', { issueKey: 'SUP-21', slaId: 99 });

    expect(result.error).toBe("SLA 99 has no history on SUP-21: it doesn't apply to the issue, or there is no such SLA. tts_getIssueSlas lists the issue's SLAs.");
  });

  it('reads a running SLA whose clock was last paused as paused', async () => {
    routeRequests({
      '/api/2/issue/{issueIdOrKey}': { id: '10102', key: 'SUP-30' },
      [`${BASE}/sla-history-new`]: {
        slaState: { state: 'STILL', remainingDuration: 1800, elapsedDuration: 27000, pausedDuration: 600 },
        slaEventDtos: [{ eventType: 'START', stateType: 'RUNNING' }, { eventType: 'PAUSE', stateType: 'PAUSED' }, { eventType: 'ISSUE_CREATED', stateType: null }],
      },
    });

    const { data } = await setup().callJson('tts_getIssueSlaHistory', { issueKey: 'SUP-30', slaId: 1 });

    expect(data).toMatchObject({ state: 'paused', remaining: '30m', pausedFor: '10m' });
  });
});

const SLA_DEFINITIONS = [
  {
    id: 24, description: 'Urgent Handle', workflowName: 'Support Workflow', priorityId: '1', originStatusId: [1], targetStatusId: [3],
    slaValueAsTimeString: '20m', slaValueType: 'SLA_VALUE', jqlString: '', pauseSlaArray: [10002], resetSlaArray: [], projectIds: ['10000'],
    calendarId: 6, notMuchTime: '80', multipleTransition: true, onlyFirstExecution: false, empty: false,
  },
  {
    id: 26, description: 'Normal Resolve', workflowName: 'Support Workflow', originStatusId: [1], targetStatusId: [5, 6],
    slaValueAsTimeString: '4h', workingTimeId: 3, jqlString: 'priority != Blocker', pauseSlaArray: [], empty: false,
  },
  {
    id: 30, description: 'Due date', slaOriginType: 'DATE_CF', slaStartDateField: 10900, slaTargetType: 'COMMENT', targetCommentType: 'PUBLIC',
    targetCommentUsers: 'jira-servicedesk-users', slaValueType: 'NEGOTIATION_DATE', slaNegotiationDateIssueFieldKey: 'duedate', calendarId: -1,
  },
];
const STATUSES = [{ id: '1', name: 'Open' }, { id: '3', name: 'In Progress' }, { id: '5', name: 'Resolved' }, { id: '6', name: 'Closed' }, { id: '10002', name: 'Waiting for customer' }];

describe('Time to SLA configuration tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('lists the SLA definitions with their goals, the statuses that start, pause and stop them, projects and calendar', async () => {
    routeRequests({ ...LEGACY_ONLY, [`${BASE}/sla/allSlas`]: SLA_DEFINITIONS, '/api/2/status': STATUSES, '/api/2/project': [{ id: '10000', key: 'SUP', name: 'Support' }] });

    const { data } = await setup().callJson('tts_getSlaDefinitions', {});

    expect(data.total).toBe(3);
    expect(data.slas).toEqual([
      {
        id: 24, name: 'Urgent Handle', goal: '20m', goalType: 'SLA_VALUE', start: { statuses: ['Open'] }, pausedIn: ['Waiting for customer'],
        stop: { statuses: ['In Progress'] }, projects: ['SUP'], workflow: 'Support Workflow', priorityId: '1', calendarId: 6,
        atRiskFromPercent: 80, everyTransition: true, onlyFirstTime: false,
      },
      {
        id: 26, name: 'Normal Resolve', goal: '4h', start: { statuses: ['Open'] }, stop: { statuses: ['Resolved', 'Closed'] },
        workflow: 'Support Workflow', jql: 'priority != Blocker', calendarId: 3,
      },
      {
        id: 30, name: 'Due date', goalType: 'NEGOTIATION_DATE', goalField: 'duedate', start: { dateField: 'customfield_10900' },
        stop: { comment: 'PUBLIC', by: 'jira-servicedesk-users' }, calendar: '7x24',
      },
    ]);
  });

  it('finds SLA definitions by part of their name, and keeps ids Jira will not name', async () => {
    routeRequests({ ...LEGACY_ONLY, [`${BASE}/sla/allSlas`]: SLA_DEFINITIONS, '/api/2/status': failure(403), '/api/2/project': failure(403) });

    const { data } = await setup().callJson('tts_getSlaDefinitions', { name: 'urgent' });

    expect(data.total).toBe(1);
    expect(data.slas[0]).toMatchObject({ id: 24, start: { statuses: [1] }, pausedIn: [10002], projects: ['10000'] });
  });

  it('gets one SLA definition and does not look up projects it does not need', async () => {
    routeRequests({ ...LEGACY_ONLY, [`${BASE}/sla/{slaId}`]: SLA_DEFINITIONS[1], '/api/2/status': STATUSES });

    const { data } = await setup().callJson('tts_getSlaDefinitions', { slaId: 26 });

    expect(sentTo(`${BASE}/sla/{slaId}`)[0].path).toEqual({ slaId: 26 });
    expect(sentTo('/api/2/project')).toHaveLength(0);
    expect(data.slas[0]).toMatchObject({ id: 26, stop: { statuses: ['Resolved', 'Closed'] } });
  });

  it('reports a failure Time to SLA answers with success false', async () => {
    routeRequests({ ...LEGACY_ONLY, [`${BASE}/sla/{slaId}`]: { success: false, message: 'SLA not found: 99' }, '/api/2/status': STATUSES });

    const result = await setup().callJson('tts_getSlaDefinitions', { slaId: 99 });

    expect(result.error).toBe('Time to SLA could not answer: SLA not found: 99');
  });

  it('explains a refusal in terms of Time to SLA\'s own permissions', async () => {
    routeRequests({ ...LEGACY_ONLY, [`${BASE}/sla/allSlas`]: failure(401, '{"success":false,"message":"You are not authorized"}'), '/api/2/status': STATUSES });

    const result = await setup().callJson('tts_getSlaDefinitions', {});

    expect(result.error).toBe('Time to SLA refused this (401). It needs the View SLA permission. A Jira administrator grants it in Time to SLA\'s permission settings.');
  });

  // Shaped like Time to SLA 12.1.1's own answer on a live instance.
  const CONFIGURATIONS = [{
    id: 1, name: 'Time to first response', calculationMethod: 'ALL_CYCLES', enabled: true, projectIds: ['10000'], workflow: null, jql: null,
    criticalThresholdPercentage: 80, slaKey: { id: 1 },
    eventRules: [
      { id: 1, eventType: 'START', sourceType: 'DATE_TIME_FIELD', context: { type: 'DATE_TIME_FIELD', fieldId: 'created' } },
      { id: 2, eventType: 'STOP', sourceType: 'FIRST_COMMENT', context: { type: 'FIRST_COMMENT', visibility: 'PUBLIC', userFilterType: 'ALL', userFilterValue: null } },
      { id: 3, eventType: 'RESET', sourceType: 'CHANGE_HISTORY', context: { type: 'CHANGE_HISTORY', fieldKey: 'status', fieldChangeType: 'CHANGED_TO', values: ['1'] } },
    ],
    intervalRules: [{ id: 1, intervalType: 'PAUSE_ON', context: { type: 'FIELD_CONDITION', fieldKey: 'status', fieldValueCondition: 'ONE_OF', values: ['10002'] } }],
    goals: [
      { id: 1, calendarId: 6, goalType: 'FIXED_DURATION', context: { type: 'FIXED_DURATION', duration: '4h' }, priorityIdList: ['1'], enabled: true, jql: null },
      { id: 2, calendarId: null, goalType: 'FIXED_DURATION', context: { type: 'FIXED_DURATION', duration: '1d' }, priorityIdList: [], enabled: true, jql: null },
    ],
  }];
  const CONFIGURATION_NAMES = {
    '/api/2/status': STATUSES, '/api/2/project': [{ id: '10000', key: 'SUP' }], '/api/2/priority': [{ id: '1', name: 'Highest' }],
    [`${BASE}/calendars`]: [{ id: 6, name: '8x5 Calendar' }],
  };

  it('lists SLA definitions from /sla-configurations, with their rules, pauses and goals by name', async () => {
    routeRequests({ [`${BASE}/sla-configurations`]: CONFIGURATIONS, ...CONFIGURATION_NAMES });

    const result = await setup().callJson('tts_getSlaDefinitions', {});

    expect(sentTo(`${BASE}/sla/allSlas`)).toHaveLength(0);
    expect(result.data).toEqual({ total: 1, slas: [{
      id: 1, name: 'Time to first response', projects: ['SUP'],
      start: [{ dateField: 'created' }], stop: [{ comment: 'public' }],
      pause: [{ pausedWhile: { field: 'status', condition: 'ONE_OF', values: ['Waiting for customer'] } }],
      reset: [{ on: 'reset', field: 'status', change: 'CHANGED_TO', values: ['Open'] }],
      goals: [{ goal: '4h', calendar: '8x5 Calendar', priorities: ['Highest'] }, { goal: '1d', calendar: '7x24' }],
      cycle: 'ALL_CYCLES', atRiskFromPercent: 80,
    }] });
  });

  it('reads one SLA from /sla-configurations, and passes on the reason Time to SLA gives as a bare list', async () => {
    routeRequests({ [`${BASE}/sla-configurations/{slaId}`]: failure(400, ['Cannot get SLA with key: SlaKey[id=99]']), ...CONFIGURATION_NAMES });

    const result = await setup().callJson('tts_getSlaDefinitions', { slaId: 99 });

    expect(sentTo(`${BASE}/sla-configurations/{slaId}`)[0].path).toEqual({ slaId: 99 });
    expect(result.error).toBe('Time to SLA did not accept this: Cannot get SLA with key: SlaKey[id=99]');
  });

  it('explains a refusal of /sla-configurations without falling back', async () => {
    routeRequests({ [`${BASE}/sla-configurations`]: failure(401), ...CONFIGURATION_NAMES });

    const result = await setup().callJson('tts_getSlaDefinitions', {});

    expect(result.error).toContain('It needs the View SLA permission');
    expect(sentTo(`${BASE}/sla/allSlas`)).toHaveLength(0);
  });

  const BUSINESS_HOURS = { businessHours: [{ startHour: 8, startMinute: 0, endHour: 12, endMinute: 0 }, { startHour: 13, startMinute: 0, endHour: 17, endMinute: 30 }] };
  const CALENDAR = {
    id: 6, zoneType: 'CUSTOM', zoneId: 'America/New_York', name: '8x5 Calendar', businessDayType: 'CUSTOM', businessDayDuration: '8h', businessDayMinutes: 480,
    businessDays: { TUESDAY: BUSINESS_HOURS, FRIDAY: BUSINESS_HOURS, MONDAY: BUSINESS_HOURS, SATURDAY: { businessHours: [] } },
    holidays: {
      wholeDays: [
        { id: 123, name: 'Independence Day', date: '2018-07-04', recurrent: true, calendarId: 6, self: 'http://jira/rest/tts-api/1.0/holidays/wholeDays/123' },
        { id: 120, name: 'Martin Luther King Jr. Day', date: '2018-01-15', recurrent: false, calendarId: 6 },
      ],
      halfDays: [{ id: 130, name: 'Christmas Eve', date: '2018-12-24', recurrent: true, workingInterval: { startHour: 8, startMinute: 0, endHour: 12, endMinute: 0 } }],
    },
    sharedHolidays: { wholeDays: [{ id: 126, name: 'New Year', date: '2019-01-01', recurrent: true }], halfDays: [] },
    self: 'http://jira/rest/tts-api/1.0/calendars/6',
  };

  it('gets a calendar with its working hours by day and its holidays, shared ones included', async () => {
    routeRequests({ [`${BASE}/calendars/{calendarId}`]: CALENDAR });

    const { data } = await setup().callJson('tts_getCalendars', { calendarId: 6 });

    expect(sentTo(`${BASE}/calendars/{calendarId}`)[0]).toMatchObject({ path: { calendarId: 6 }, query: { shared: true } });
    expect(data).toEqual({
      id: 6, name: '8x5 Calendar', timeZone: 'America/New_York', businessDay: '8h',
      workingHours: { monday: '08:00-12:00, 13:00-17:30', tuesday: '08:00-12:00, 13:00-17:30', friday: '08:00-12:00, 13:00-17:30' },
      holidays: [
        { name: 'Martin Luther King Jr. Day', date: '2018-01-15' },
        { name: 'Independence Day', date: '2018-07-04', everyYear: true },
        { name: 'Christmas Eve', date: '2018-12-24', everyYear: true, halfDay: true, worked: '08:00-12:00' },
        { name: 'New Year', date: '2019-01-01', everyYear: true, shared: true },
      ],
    });
  });

  it('lists the calendars with their working hours and how many holidays each has', async () => {
    routeRequests({ [`${BASE}/calendars`]: [CALENDAR, { id: 7, name: '24x7', zoneId: 'UTC', businessDayType: 'AUTOMATIC', businessDayMinutes: 0 }] });

    const { data } = await setup().callJson('tts_getCalendars', {});

    expect(data.total).toBe(2);
    expect(data.calendars[0]).toMatchObject({ id: 6, name: '8x5 Calendar', holidayCount: 4 });
    expect(data.calendars[0]).not.toHaveProperty('holidays');
    expect(data.calendars[1]).toEqual({ id: 7, name: '24x7', timeZone: 'UTC', workingHours: {} });
  });

  it('explains a calendar it does not find', async () => {
    routeRequests({ [`${BASE}/calendars/{calendarId}`]: failure(404, { errorMessages: ['Calendar with ID 4 cannot be found'] }) });

    const result = await setup().callJson('tts_getCalendars', { calendarId: 4 });

    expect(result.error).toBe('Calendar 4 was not found (404). Check the id, and that Time to SLA is installed on this instance.');
  });
});
