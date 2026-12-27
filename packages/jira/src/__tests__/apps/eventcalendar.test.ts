import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { EVENT_CALENDAR_CATALOG } from '../../apps/eventcalendar/catalog.js';
import { probeEventCalendar } from '../../apps/eventcalendar/client.js';
import { registerEventCalendarReadTools } from '../../apps/eventcalendar/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  query?: Record<string, unknown>;
}

const TYPES = 'GET /secure/EventTypesGetAction.jspa';
const ALL = 'GET /secure/CalendarGetAllAction.jspa';
const EVENTS = 'GET /secure/CalendarGetEventsAction.jspa';
const EVENT = 'GET /secure/EventGetAction.jspa';
const MYSELF = 'GET /api/2/myself';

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
/** Jira types a web action's answer as a page, so the client gets it as text. */
const page = (value: unknown) => JSON.stringify(value);

function setup() {
  const recorder = createRecordingRegistrar();
  registerEventCalendarReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const calendar = (uuid: string, name: string, type: number, accessLevel: number, owner: string, key: string) => ({
  uuid, name, timezone: 'Europe/Berlin', access_level: accessLevel, type, is_isc: false, is_google: false, is_microsoft: false,
  color: '#0052cc', owner: { name: owner, jiraId: key }, projects: [], users: [], shared_with: [], groups: [],
});

const MINE = calendar('cal-me', 'Personal', 1, 2, 'Jane Smith', 'JIRAUSER10000');
const TEAM = calendar('cal-team', 'Platform team', 2, 3, 'Ben Wong', 'JIRAUSER10001');
const BENS = calendar('cal-ben', 'Ben\'s calendar', 1, 2, 'Ben Wong', 'JIRAUSER10001');
const CALENDARS = page({ status: true, items: [MINE, TEAM] });

const JANE = { id: 'JIRAUSER10000', jiraId: 'JIRAUSER10000', name: 'Jane Smith', status: 2, is_organizer: false, avatar: 'https://jira.example.com/avatar?u=jane', show_as: 1 };
const BEN = { id: 'JIRAUSER10001', jiraId: 'JIRAUSER10001', name: 'Ben Wong', status: 4, is_organizer: true, avatar: 'https://jira.example.com/avatar?u=ben', show_as: 1 };

function event(uuid: string, name: string, day: string, extra: Record<string, unknown> = {}) {
  return {
    uuid, icaluuid: `${uuid}@aldeva`, name, type: { id: 3, name: 'Regular event', color: '#4bce97' }, description: '',
    url: '', color: '', external_uri: null, is_ics: false, is_google: false, is_microsoft: false, is_all_day: false,
    starting_date: day, ending_date: day, starting_time: '09:00', ending_time: '10:00',
    owner: { id: 'JIRAUSER10001', name: 'Ben Wong' }, meeting_room: null, calendar: TEAM, participants: [BEN],
    externalParticipants: [], attendance: { JIRAUSER10001: 4 }, externalAttendance: {}, reminders: [],
    recurrence: { rrule: null, rdate: null, exdate: null, parent_id: null }, ...extra,
  };
}

const PLANNING = event('ev-1', 'Sprint planning', '2026-12-21', {
  description: 'Bring the roadmap', url: 'https://meet.example.com/planning', participants: [BEN, JANE],
  externalParticipants: ['guest@example.org'], attendance: { JIRAUSER10001: 4, JIRAUSER10000: 2 },
  externalAttendance: { 'guest@example.org': 1 }, reminders: [{ value: 15, interval: 'minutes', source: 'email' }],
});
const LEAVE = event('ev-2', 'Jane away', '2026-12-22', {
  type: { id: 8, name: 'Vacations', color: '#f5cd47' }, is_all_day: true, starting_time: '', ending_time: '',
  ending_date: '2026-12-31', owner: { id: 'JIRAUSER10000', name: 'Jane Smith' }, calendar: MINE, participants: [],
});
const INVITE = event('ev-3', 'One to one', '2026-12-21', {
  starting_time: '08:00', ending_time: '08:30', calendar: BENS, participants: [BEN, JANE],
});
const LAST_YEAR = event('ev-4', 'Retro', '2025-12-21');

describe('Event Calendar for Jira tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(EVENT_CALENDAR_CATALOG.tools).sort());
    expect(Object.values(EVENT_CALENDAR_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(EVENT_CALENDAR_CATALOG.toolsets.eventcalendar_events.default).toBe(false);
  });

  it('detects the app by reading its event types from the site, not /rest', async () => {
    routeRequests({ [TYPES]: page({ status: true, data: [{ id: 3, name: 'Regular event' }] }) });
    await expect(probeEventCalendar(1000)).resolves.toMatchObject({ status: true });
    expect(mockedRequest.mock.calls[0][0].BASE).toBe('https://jira.example.com');
    expect(mockedRequest.mock.calls[0][1].query).toEqual({ decorator: 'none' });

    routeRequests({ [TYPES]: apiError(404) });
    await expect(probeEventCalendar(1000)).rejects.toMatchObject({ status: 404 });

    routeRequests({ [TYPES]: '<html><body>Log in</body></html>' });
    await expect(probeEventCalendar(1000)).rejects.toThrow('Jira answered with a page rather than Event Calendar\'s data');
  });

  it('lists the calendars the app shows the caller, owners by display name only', async () => {
    routeRequests({ [ALL]: CALENDARS });

    const { data } = await setup().callJson('eventcalendar_listCalendars', {});

    expect(data).toEqual({ calendars: [
      { uuid: 'cal-me', name: 'Personal', kind: 'personal', access: 'restricted: only its owner sees it', timezone: 'Europe/Berlin', owner: 'Jane Smith' },
      { uuid: 'cal-team', name: 'Platform team', kind: 'team', access: 'open: anyone can see it and add events', timezone: 'Europe/Berlin', owner: 'Ben Wong' },
    ] });
    expect(calls(ALL)[0][1].query).toEqual({ decorator: 'none' });
    expect(JSON.stringify(data)).not.toMatch(/JIRAUSER|color/);

    const { data: found } = await setup().callJson('eventcalendar_listCalendars', { search: 'platform' });
    expect(found.calendars.map((entry: { uuid: string }) => entry.uuid)).toEqual(['cal-team']);
  });

  it('finds events in every calendar the caller can see, in order, without emails, avatars, reminders or user keys', async () => {
    routeRequests({ [ALL]: CALENDARS, [EVENTS]: page({ status: true, items: [LEAVE, PLANNING, LAST_YEAR, INVITE] }) });

    const { data } = await setup().callJson('eventcalendar_findEvents', { from: '2026-12-20', to: '2026-12-31' });

    expect(calls(EVENTS)[0][1].query).toEqual({ calendarUuids: '["cal-me","cal-team"]', decorator: 'none' });
    expect(data).toEqual({
      from: '2026-12-20', to: '2026-12-31', total: 3, startAt: 0,
      events: [
        {
          uuid: 'ev-3', title: 'One to one', type: 'Regular event', calendar: { name: 'Ben\'s calendar' }, allDay: false,
          start: '2026-12-21 08:00', end: '2026-12-21 08:30', owner: 'Ben Wong',
          participants: [{ name: 'Ben Wong', attendance: 'accepted', organizer: true }, { name: 'Jane Smith', attendance: 'maybe' }],
        },
        {
          uuid: 'ev-1', title: 'Sprint planning', type: 'Regular event', calendar: { uuid: 'cal-team', name: 'Platform team' },
          allDay: false, start: '2026-12-21 09:00', end: '2026-12-21 10:00', owner: 'Ben Wong', description: 'Bring the roadmap',
          url: 'https://meet.example.com/planning',
          participants: [{ name: 'Ben Wong', attendance: 'accepted', organizer: true }, { name: 'Jane Smith', attendance: 'maybe' }],
          participantsFromOutsideJira: 1,
        },
        {
          uuid: 'ev-2', title: 'Jane away', type: 'Vacations', calendar: { uuid: 'cal-me', name: 'Personal' }, allDay: true,
          start: '2026-12-22', end: '2026-12-31', owner: 'Jane Smith', participants: [],
        },
      ],
    });
    expect(JSON.stringify(data)).not.toMatch(/guest@|avatar|JIRAUSER|reminders|minutes|cal-ben|icaluuid/);
  });

  it('finds events from today for a month by default', async () => {
    jest.useFakeTimers({ doNotFake: ['setTimeout', 'clearTimeout', 'setImmediate', 'nextTick'] });
    jest.setSystemTime(new Date('2026-12-21T12:00:00Z'));
    try {
      routeRequests({ [ALL]: CALENDARS, [EVENTS]: page({ status: true, items: [PLANNING, LAST_YEAR] }) });
      const { data } = await setup().callJson('eventcalendar_findEvents', {});
      expect(data).toMatchObject({ from: '2026-12-21', to: '2027-01-21', total: 1 });
    } finally {
      jest.useRealTimers();
    }
  });

  it('filters by calendar, type and title, and pages', async () => {
    routeRequests({ [ALL]: CALENDARS, [EVENTS]: page({ status: true, items: [PLANNING, LEAVE] }) });

    const byType = await setup().callJson('eventcalendar_findEvents', {
      calendarUuids: ['cal-me', 'cal-me'], from: '2026-12-01', to: '2026-12-31', types: ['Vacations'],
    });
    expect(calls(EVENTS)[0][1].query.calendarUuids).toBe('["cal-me"]');
    expect(byType.data.events.map((entry: { uuid: string }) => entry.uuid)).toEqual(['ev-2']);

    const byTitle = await setup().callJson('eventcalendar_findEvents', { from: '2026-12-01', to: '2026-12-31', search: 'SPRINT' });
    expect(byTitle.data.events.map((entry: { uuid: string }) => entry.uuid)).toEqual(['ev-1']);

    const paged = await setup().callJson('eventcalendar_findEvents', { from: '2026-12-01', to: '2026-12-31', maxResults: 1 });
    expect(paged.data).toMatchObject({ total: 2, startAt: 0, nextStartAt: 1 });
  });

  it('asks the app for no events in a calendar it doesn\'t show the caller, and none when they see no calendar', async () => {
    routeRequests({ [ALL]: CALENDARS, [EVENTS]: page({ status: true, items: [INVITE] }) });

    const result = await setup().callJson('eventcalendar_findEvents', { calendarUuids: ['cal-team', 'cal-ben'] });

    expect(result.error).toContain('Calendar cal-ben was not found, or you may not see it.');
    expect(calls(EVENTS)).toHaveLength(0);

    routeRequests({ [ALL]: page({ status: true, items: [] }) });
    const { data } = await setup().callJson('eventcalendar_findEvents', { from: '2026-12-01', to: '2026-12-31' });
    expect(data).toEqual({ from: '2026-12-01', to: '2026-12-31', total: 0, startAt: 0, events: [] });

    const backwards = await setup().callJson('eventcalendar_findEvents', { from: '2026-12-31', to: '2026-12-01' });
    expect(backwards.error).toContain('to (2026-12-01) is before from (2026-12-31).');
  });

  it('reads an event in a calendar the caller can see without asking who they are', async () => {
    routeRequests({ [ALL]: CALENDARS, [EVENT]: page({ status: true, event: PLANNING }) });

    const { data } = await setup().callJson('eventcalendar_getEvent', { uuid: 'ev-1' });

    expect(data).toMatchObject({ uuid: 'ev-1', title: 'Sprint planning', calendar: { uuid: 'cal-team' }, participantsFromOutsideJira: 1 });
    expect(calls(EVENT)[0][1].query).toEqual({ uuid: 'ev-1', decorator: 'none' });
    expect(calls(MYSELF)).toHaveLength(0);
  });

  it('reads an event in someone else\'s calendar only when the caller is invited to it', async () => {
    routeRequests({ [ALL]: CALENDARS, [EVENT]: page({ status: true, event: INVITE }), [MYSELF]: { key: 'JIRAUSER10000', name: 'jane' } });
    const { data } = await setup().callJson('eventcalendar_getEvent', { uuid: 'ev-3' });
    expect(data).toMatchObject({ uuid: 'ev-3', title: 'One to one', calendar: { name: 'Ben\'s calendar' } });
    expect(data.calendar.uuid).toBeUndefined();

    const hidden = event('ev-5', 'Salary review', '2026-12-23', { calendar: BENS, description: 'Private notes' });
    routeRequests({ [ALL]: CALENDARS, [EVENT]: page({ status: true, event: hidden }), [MYSELF]: { key: 'JIRAUSER10000', name: 'jane' } });
    const result = await setup().callJson('eventcalendar_getEvent', { uuid: 'ev-5' });
    expect(result.error).toContain('Event ev-5 was not found, or you may not see it.');
    expect(JSON.stringify(result)).not.toMatch(/Salary|Private|Ben/);
  });

  it('explains an event the app doesn\'t have, a missing app, a page instead of data and other refusals', async () => {
    routeRequests({ [ALL]: CALENDARS, [EVENT]: page({ status: false, error: 'Event deleted' }) });
    expect((await setup().callJson('eventcalendar_getEvent', { uuid: 'ev-9' })).error).toContain('Event ev-9 was not found, or you may not see it.');

    routeRequests({ [ALL]: apiError(404) });
    expect((await setup().callJson('eventcalendar_listCalendars', {})).error).toContain('Check that Event Calendar for Jira is installed');

    routeRequests({ [ALL]: '<html>Log in</html>' });
    expect((await setup().callJson('eventcalendar_listCalendars', {})).error).toContain('Jira answered with a page rather than Event Calendar\'s data');

    routeRequests({ [ALL]: page({ status: false, error: 'license expired' }) });
    expect((await setup().callJson('eventcalendar_listCalendars', {})).error).toContain('Event Calendar for Jira could not answer: license expired.');
  });

  it('takes the app\'s answer when Jira types it as JSON', async () => {
    routeRequests({ [ALL]: { status: true, items: [TEAM] } });
    const { data } = await setup().callJson('eventcalendar_listCalendars', {});
    expect(data.calendars).toHaveLength(1);
  });

  it('calls nothing but GET', async () => {
    routeRequests({ [ALL]: CALENDARS, [EVENTS]: page({ status: true, items: [PLANNING] }), [EVENT]: page({ status: true, event: INVITE }), [MYSELF]: { key: 'JIRAUSER10000' } });

    await setup().callJson('eventcalendar_listCalendars', {});
    await setup().callJson('eventcalendar_findEvents', {});
    await setup().callJson('eventcalendar_getEvent', { uuid: 'ev-3' });

    expect(mockedRequest.mock.calls.every((call) => call[1].method === 'GET')).toBe(true);
  });
});
