import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { CALENDAR_FOR_JIRA_CATALOG } from '../../apps/calendarforjira/catalog.js';
import { probeCalendarForJira } from '../../apps/calendarforjira/client.js';
import { registerCalendarForJiraReadTools } from '../../apps/calendarforjira/read-tools.js';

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

const BASE = '/doitbetter-calendar/1.0';
const ISSUE = 'GET /api/2/issue/{issueIdOrKey}';
const EVENTS = `GET ${BASE}/calendar/events/{calendarId}`;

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
  registerCalendarForJiraReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const calendar = (id: number, name: string, extra: Record<string, unknown> = {}) => ({
  id, name, color: '#2684FF', type: 'JQL', withVersion: false, valid: true, eventsEnabled: true, canManageEvents: false,
  exportable: true, googleSyncEnabled: false, eventManagerRole: 'ADMIN', exportDisabled: false, ...extra,
});

const base = (type: string, id: string, start: string, extra: Record<string, unknown> = {}) => ({
  id, originalId: id, type, calendarId: 7, allDay: true, color: '#36B37E', start, end: start, startUtc: `${start}T00:00:00Z`,
  endUtc: `${start}T00:00:00Z`, durationEditable: true, startEditable: true, ...extra,
});

const ISSUE_EVENT = base('ISSUE', 'issue-10010', '2026-12-09', {
  title: 'Ship the release', issueKey: 'AP-1', projectId: 10000, displayFields: { assignee: 'anna' }, displayUserEventFieldsAsText: false,
});
const CUSTOM_EVENT = base('EVENT', '42', '2026-12-03', {
  title: 'Release review', allDay: false, start: '2026-12-03T10:00:00+01:00', end: '2026-12-03T11:00:00+01:00', startUtc: '2026-12-03T09:00:00Z',
  icon: 'meeting', typeName: 'Meeting', editable: true, location: 'Room 4', description: '<p>Agenda: <b>go/no-go</b></p>', recurring: true,
  users: [{ key: 'JIRAUSER10100', name: 'anna', displayName: 'Anna Admin', active: true, avatarUrls: { '48x48': 'https://jira.example.com/avatar/anna' } }],
  issues: [
    { id: 10010, projectId: 10000, key: 'AP-1', summary: 'Ship the release', status: { id: '3', name: 'In Progress' } },
    { id: 10099, summary: 'Issue is not available' },
  ],
});
const IMPORTED_EVENT = base('IMPORTED', 'ext-1', '2026-12-05', {
  title: 'Partner sync', description: 'Weekly', location: 'Video call', eventUrl: 'https://calendar.example.com/e/1',
  attendees: [{ name: 'Pat Partner', address: 'mailto:pat@partner.example.com', role: 'REQ-PARTICIPANT', status: 'ACCEPTED' }],
});
const SPRINT_EVENT = base('SPRINT', 'sprint-5', '2026-12-01', {
  title: 'Sprint 5', end: '2026-12-14', boardId: 3,
  sprint: { id: 5, state: 'active', name: 'Sprint 5', goal: 'Release 2.0', startDate: [2026, 12, 1], endDate: [2026, 12, 14] },
});
const VERSION_EVENT = base('VERSION', 'version-10200', '2026-12-15', {
  title: '2.0', version: { id: '10200', name: '2.0', description: 'Major release', projectId: 10000, archived: false, released: false, releaseDate: '2026-12-15' },
});

const PRIVATE = /pat@partner|mailto|attendees|avatar|JIRAUSER10100|#2684FF|#36B37E|displayFields|Issue is not available/;

describe('Calendar for Jira tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(CALENDAR_FOR_JIRA_CATALOG.tools).sort());
    expect(Object.values(CALENDAR_FOR_JIRA_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(CALENDAR_FOR_JIRA_CATALOG.toolsets.calendarforjira_calendars.default).toBe(false);
  });

  it('detects Calendar for Jira under /rest with a route that changes nothing', async () => {
    routeRequests({ [`GET ${BASE}/timeZone/regions`]: [{ value: 'Europe', label: 'Europe' }] });

    await probeCalendarForJira(1000);

    const [config, options] = calls('GET', `${BASE}/timeZone/regions`)[0];
    expect(config.BASE).toBe('https://jira.example.com/rest');
    expect(options.url).toBe(`${BASE}/timeZone/regions`);
  });

  it('lists the calendars the caller may see through the picker, never the list that adds default calendars', async () => {
    routeRequests({
      [`GET ${BASE}/calendar/picker`]: { hasNext: true, total: 51, pages: 2, items: [calendar(7, 'Releases', { users: 12 }), calendar(8, 'Holidays', { type: 'EXTERNAL', valid: false, invalidMessage: 'Feed unreachable' })] },
    });

    const { data } = await setup().callJson('calendarforjira_getCalendars', { query: 'rel', mine: true });

    expect(sent('GET', `${BASE}/calendar/picker`)[0].query).toEqual({ query: 'rel', page: 0, onlyAdded: true, withPopularity: true });
    expect(data).toEqual({
      total: 51, page: 0, pageSize: 50, hasMore: true,
      calendars: [
        { id: 7, name: 'Releases', type: 'JQL', eventsEnabled: true, users: 12 },
        { id: 8, name: 'Holidays', type: 'EXTERNAL', eventsEnabled: true, valid: false, problem: 'Feed unreachable' },
      ],
    });
    expect(mockedRequest.mock.calls.some((call) => (call[1] as RequestOptions).url.includes('forUser'))).toBe(false);
  });

  it("reads a calendar with the caller's role on it", async () => {
    routeRequests({
      [`GET ${BASE}/calendar/view/{calendarId}`]: { ...calendar(7, 'Releases', { canManageEvents: true, withVersion: true }), enabled: true, role: 'ADMIN', favorite: false, users: 12 },
    });

    const { data } = await setup().callJson('calendarforjira_getCalendar', { calendarId: 7 });

    expect(sent('GET', `${BASE}/calendar/view/{calendarId}`)[0].path).toEqual({ calendarId: 7 });
    expect(data).toEqual({
      id: 7, name: 'Releases', type: 'JQL', yourRole: 'ADMIN', eventsEnabled: true, youCanManageEvents: true, showsVersions: true, inYourList: false, users: 12,
    });
  });

  it('lists every kind of event earliest first, leaving out attendees, colours and linked issues the caller may not browse', async () => {
    routeRequests({ [EVENTS]: { successful: true, events: [ISSUE_EVENT, CUSTOM_EVENT, IMPORTED_EVENT, SPRINT_EVENT, VERSION_EVENT], warnings: ['Only the first 1000 issues are shown'] } });

    const { data } = await setup().callJson('calendarforjira_getEvents', { calendarId: 7, start: '2026-12-01', end: '2026-12-31' });

    expect(sent('GET', `${BASE}/calendar/events/{calendarId}`)[0]).toMatchObject({ path: { calendarId: 7 }, query: { start: '2026-12-01', end: '2026-12-31', filterJoinType: 'AND' } });
    expect(data).toMatchObject({ calendarId: 7, start: '2026-12-01', end: '2026-12-31', days: 31, total: 5, warnings: ['Only the first 1000 issues are shown'] });
    expect(data.events.map((event: { id: string }) => event.id)).toEqual(['sprint-5', '42', 'ext-1', 'issue-10010', 'version-10200']);
    expect(data.events).toEqual([
      {
        kind: 'SPRINT', id: 'sprint-5', calendarId: 7, title: 'Sprint 5', start: '2026-12-01', end: '2026-12-14', allDay: true,
        sprint: { id: 5, name: 'Sprint 5', state: 'active', goal: 'Release 2.0' }, boardId: 3,
      },
      {
        kind: 'EVENT', id: '42', calendarId: 7, title: 'Release review', start: '2026-12-03T10:00:00+01:00', end: '2026-12-03T11:00:00+01:00',
        eventType: 'Meeting', location: 'Room 4', description: 'Agenda: go/no-go', recurring: true, participants: ['Anna Admin'],
        issues: [{ key: 'AP-1', summary: 'Ship the release', status: 'In Progress' }], hiddenIssues: 1,
      },
      {
        kind: 'IMPORTED', id: 'ext-1', calendarId: 7, title: 'Partner sync', start: '2026-12-05', end: '2026-12-05', allDay: true,
        location: 'Video call', description: 'Weekly', url: 'https://calendar.example.com/e/1',
      },
      { kind: 'ISSUE', id: 'issue-10010', calendarId: 7, title: 'Ship the release', issueKey: 'AP-1', start: '2026-12-09', end: '2026-12-09', allDay: true, projectId: 10000 },
      {
        kind: 'VERSION', id: 'version-10200', calendarId: 7, title: '2.0', start: '2026-12-15', end: '2026-12-15', allDay: true,
        version: { id: '10200', name: '2.0', description: 'Major release', projectId: 10000 },
      },
    ]);
    expect(JSON.stringify(data)).not.toMatch(PRIVATE);
  });

  it('gives the earliest events up to maxResults and says the rest were cut', async () => {
    routeRequests({ [EVENTS]: { successful: true, events: [VERSION_EVENT, ISSUE_EVENT, SPRINT_EVENT], warnings: [] } });

    const { data } = await setup().callJson('calendarforjira_getEvents', { calendarId: 7, start: '2026-12-01', end: '2026-12-31', maxResults: 2 });

    expect(data).toMatchObject({ total: 3, truncated: true });
    expect(data.events.map((event: { id: string }) => event.id)).toEqual(['sprint-5', 'issue-10010']);
    expect(data.warnings).toBeUndefined();
  });

  it('refuses a range the calendar could not read before asking it', async () => {
    routeRequests({});
    const tools = setup();

    const backwards = await tools.callJson('calendarforjira_getEvents', { calendarId: 7, start: '2026-12-31', end: '2026-12-01' });
    const tooLong = await tools.callJson('calendarforjira_getEvents', { calendarId: 7, start: '2026-01-01', end: '2027-01-02' });
    const notADay = await tools.callJson('calendarforjira_getEvents', { calendarId: 7, start: '2026-02-30', end: '2026-03-02' });

    expect(JSON.stringify(backwards)).toContain('end must not be before start');
    expect(JSON.stringify(tooLong)).toContain('at most 366 days');
    expect(JSON.stringify(notADay)).toContain('2026-02-30 is not a date');
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it("passes on the calendar's own reason when it can't load the events", async () => {
    routeRequests({ [EVENTS]: { successful: false, events: [], warnings: [], error: 'The filter no longer exists' } });

    const result = await setup().callJson('calendarforjira_getEvents', { calendarId: 7, start: '2026-12-01', end: '2026-12-31' });

    expect(JSON.stringify(result)).toContain("couldn't load the events: The filter no longer exists");
  });

  it("finds an issue's events after Jira lets the caller see the issue", async () => {
    routeRequests({
      [ISSUE]: { id: '10010', key: 'AP-1', fields: { summary: 'Ship the release' } },
      [`GET ${BASE}/calendar/events/byIssue`]: {
        upcomingEvents: [{ ...ISSUE_EVENT, calendarName: 'Releases', zonedStart: [2026, 12, 9], timeString: 'All day' }],
        pastEvents: [{ ...CUSTOM_EVENT, calendarName: 'Team', issues: undefined }],
      },
    });

    const { data } = await setup().callJson('calendarforjira_getIssueEvents', { issueKey: 'ap-1' });

    expect(sent('GET', '/api/2/issue/{issueIdOrKey}')[0].path).toEqual({ issueIdOrKey: 'ap-1' });
    expect(sent('GET', `${BASE}/calendar/events/byIssue`)[0].query).toEqual({ issueId: '10010' });
    expect(data.issueKey).toBe('AP-1');
    expect(data.upcoming).toEqual([expect.objectContaining({ kind: 'ISSUE', calendar: 'Releases', issueKey: 'AP-1', start: '2026-12-09' })]);
    expect(data.past).toEqual([expect.objectContaining({ kind: 'EVENT', calendar: 'Team', title: 'Release review', participants: ['Anna Admin'] })]);
    expect(JSON.stringify(data)).not.toMatch(PRIVATE);
  });

  it("doesn't ask the calendar about an issue Jira won't show", async () => {
    routeRequests({ [ISSUE]: apiError(404) });

    const result = await setup().callJson('calendarforjira_getIssueEvents', { issueKey: 'AP-404' });

    expect(JSON.stringify(result)).toContain('Jira found no issue AP-404, or you may not browse it');
    expect(sent('GET', `${BASE}/calendar/events/byIssue`)).toHaveLength(0);
  });

  it('explains a calendar the caller may not see and a missing Calendar Users permission', async () => {
    routeRequests({ [`GET ${BASE}/calendar/view/{calendarId}`]: apiError(404), [`GET ${BASE}/calendar/picker`]: apiError(401) });

    const missing = await setup().callJson('calendarforjira_getCalendar', { calendarId: 99 });
    const refused = await setup().callJson('calendarforjira_getCalendars', {});

    expect(JSON.stringify(missing)).toContain("Calendar 99 was not found (404), or isn't shared with you");
    expect(JSON.stringify(refused)).toContain('Calendar Users global permission');
  });
});
