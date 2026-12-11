import { htmlToPlainText } from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';

/*
 * Calendar for Jira sends a calendar's events as one list of five kinds: an ISSUE placed by the calendar's date
 * fields, a custom EVENT the app keeps, an IMPORTED event from an external calendar's feed, and a SPRINT or VERSION
 * from Jira. The shapes keep what the calendar shows. They leave out an imported event's attendees, whose addresses
 * come from outside Jira, colours and editing flags, and any issue a custom event links to that Jira won't show the
 * caller, which the app sends as an id and a placeholder; those are counted as hidden.
 */

const MAX_TEXT = 2000;

export const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')) as Partial<T>;

export function text(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  return value.length > MAX_TEXT ? `${value.slice(0, MAX_TEXT)}… (cut at ${MAX_TEXT} characters)` : value;
}

const plain = (value: unknown) => text(typeof value === 'string' && /<[a-z][^>]*>/i.test(value) ? htmlToPlainText(value) : value);
const nonEmpty = <T>(items: T[]) => (items.length ? items : undefined);
const onlyTrue = (value: unknown) => (value === true ? true : undefined);

/** A LocalDate as Jackson writes it: a string, or [year, month, day]. */
export function localDate(value: unknown): string | undefined {
  if (typeof value === 'string') return value || undefined;
  const parts = asArray(value).map(Number);
  if (parts.length < 3 || parts.some((part) => !Number.isFinite(part))) return undefined;
  const [year, month, day] = parts;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** A calendar as CalendarDto and its subclasses give it, with the caller's role on it. */
export function shapeCalendar(value: unknown) {
  const calendar = asRecord(value);
  return defined({
    id: calendar.id,
    name: text(calendar.name),
    type: text(calendar.type),
    yourRole: text(calendar.role),
    eventsEnabled: calendar.eventsEnabled,
    youCanManageEvents: onlyTrue(calendar.canManageEvents),
    showsVersions: onlyTrue(calendar.withVersion),
    valid: calendar.valid === false ? false : undefined,
    problem: text(calendar.invalidMessage),
    inYourList: typeof calendar.favorite === 'boolean' ? calendar.favorite : undefined,
    users: calendar.users,
  });
}

const userName = (value: unknown) => text(asRecord(value).displayName) ?? text(asRecord(value).name);

/** The issues a custom event links to that Jira shows the caller; the app sends the others with no key. */
function linkedIssues(value: unknown) {
  const issues = asArray(value).map(asRecord);
  const visible = issues.filter((issue) => text(issue.key));
  return {
    issues: nonEmpty(visible.map((issue) => defined({ key: text(issue.key), summary: text(issue.summary), status: text(asRecord(issue.status).name) }))),
    hiddenIssues: issues.length - visible.length || undefined,
  };
}

function sprintOf(event: Record<string, unknown>) {
  const sprint = asRecord(event.sprint);
  return {
    sprint: defined({ id: sprint.id, name: text(sprint.name), state: text(sprint.state), goal: plain(sprint.goal), completed: localDate(sprint.completeDate) }),
    boardId: event.boardId,
  };
}

function versionOf(event: Record<string, unknown>) {
  const version = asRecord(event.version);
  return {
    version: defined({
      id: text(version.id), name: text(version.name), description: text(version.description), projectId: version.projectId,
      released: onlyTrue(version.released), archived: onlyTrue(version.archived),
    }),
  };
}

const KIND_DETAILS: Record<string, (event: Record<string, unknown>) => Record<string, unknown>> = {
  ISSUE: (event) => ({ projectId: event.projectId }),
  EVENT: (event) => ({
    eventType: text(event.typeName), location: text(event.location), description: plain(event.description), recurring: onlyTrue(event.recurring),
    participants: nonEmpty(asArray(event.users).map(userName).filter(Boolean)), ...linkedIssues(event.issues),
  }),
  IMPORTED: (event) => ({ location: text(event.location), description: plain(event.description), url: text(event.eventUrl) }),
  SPRINT: sprintOf,
  VERSION: versionOf,
};

/** One event, whatever its kind, with what that kind adds. */
export function shapeEvent(value: unknown) {
  const event = asRecord(value);
  const details = KIND_DETAILS[String(event.type)];
  return defined({
    kind: text(event.type),
    id: event.id,
    calendarId: event.calendarId,
    calendar: text(event.calendarName),
    title: text(event.title),
    issueKey: text(event.issueKey),
    start: text(event.start),
    end: text(event.end),
    allDay: onlyTrue(event.allDay),
    ...(details ? details(event) : {}),
  });
}
