import { IssueService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callCalendarForJira } from './client.js';
import { MAX_DAYS } from './schemas.js';
import { defined, shapeCalendar, shapeEvent, text } from './shape.js';

/*
 * GET /calendar/forUser is left alone: when the caller's list is empty it adds the calendars set as defaults for
 * their groups, so reading it can change the list. The picker at /calendar/picker lists the same calendars, and every
 * other one the caller may see, 50 to a page, without changing anything.
 */

const PAGE_SIZE = 50;
const DEFAULT_EVENTS = 200;
const DAY_MS = 86_400_000;

export interface CalendarListArgs { query?: string; mine?: boolean; page?: number }

export async function getCalendars({ query, mine, page = 0 }: CalendarListArgs) {
  const result = asRecord(await callCalendarForJira({
    method: 'GET', url: '/calendar/picker', query: { query, page, onlyAdded: mine === true, withPopularity: true },
  }, 'The calendar list'));
  return defined({
    total: result.total, page, pageSize: PAGE_SIZE, hasMore: result.hasNext === true ? true : undefined,
    calendars: asArray(result.items).map(shapeCalendar),
  });
}

export async function getCalendar(calendarId: number) {
  return shapeCalendar(await callCalendarForJira({
    method: 'GET', url: '/calendar/view/{calendarId}', path: { calendarId },
  }, `Calendar ${calendarId}`));
}

/** How many days `start` to `end` covers, refusing a date the calendar couldn't read, such as 2026-02-30. */
function daysBetween(start: string, end: string): number {
  const [from, to] = [start, end].map((day) => {
    const time = Date.parse(`${day}T00:00:00Z`);
    if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== day) throw new Error(`${day} is not a date.`);
    return time;
  });
  const days = Math.round((to - from) / DAY_MS) + 1;
  if (days < 1) throw new Error('end must not be before start.');
  if (days > MAX_DAYS) throw new Error(`Ask for at most ${MAX_DAYS} days at a time.`);
  return days;
}

const startOf = (event: unknown) => String(asRecord(event).startUtc ?? asRecord(event).start ?? '');

export interface EventArgs { calendarId: number; start: string; end: string; maxResults?: number }

/** The events on a calendar from the first day to the end of the last, earliest first. */
export async function getEvents({ calendarId, start, end, maxResults = DEFAULT_EVENTS }: EventArgs) {
  const days = daysBetween(start, end);
  const response = asRecord(await callCalendarForJira({
    method: 'GET', url: '/calendar/events/{calendarId}', path: { calendarId }, query: { start, end, filterJoinType: 'AND' },
  }, `Calendar ${calendarId}`));
  if (response.successful === false) throw new Error(`Calendar for Jira couldn't load the events: ${text(response.error) ?? 'it gave no reason'}.`);
  const events = [...asArray(response.events)].sort((left, right) => startOf(left).localeCompare(startOf(right)));
  const warnings = asArray(response.warnings).map(text).filter(Boolean);
  return defined({
    calendarId, start, end, days, total: events.length,
    truncated: events.length > maxResults ? true : undefined,
    warnings: warnings.length ? warnings : undefined,
    events: events.slice(0, maxResults).map(shapeEvent),
  });
}

/** The issue's id and key as Jira shows them to the caller; Jira answers 404 for one they may not browse. */
async function browseIssue(issueKey: string): Promise<{ id: string; key: string }> {
  try {
    const issue = asRecord(await IssueService.getIssue1(issueKey, undefined, 'summary'));
    return { id: String(issue.id), key: String(issue.key ?? issueKey).toUpperCase() };
  } catch (error) {
    if (asRecord(error).status === 404) throw new Error(`Jira found no issue ${issueKey.toUpperCase()}, or you may not browse it.`);
    throw error;
  }
}

/** The issue's own dates on the calendars the caller may see, and the custom events linked to it. */
export async function getIssueEvents(issueKey: string) {
  const issue = await browseIssue(issueKey);
  const glance = asRecord(await callCalendarForJira({
    method: 'GET', url: '/calendar/events/byIssue', query: { issueId: issue.id },
  }, `Issue ${issue.key}`));
  return {
    issueKey: issue.key,
    upcoming: asArray(glance.upcomingEvents).map(shapeEvent),
    past: asArray(glance.pastEvents).map(shapeEvent),
  };
}
