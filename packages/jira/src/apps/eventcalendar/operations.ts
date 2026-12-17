import { MyselfService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callEventCalendar } from './client.js';
import { DEFAULT_DAYS, DEFAULT_EVENTS, type EVENT_TYPES } from './schemas.js';
import { calendarOf, calendarUuidOf, eventOf } from './shape.js';

/*
 * The app's list of calendars keeps to the ones it shows the caller: their personal calendar, the team calendars they
 * own and restricted to themselves, and the open ones. Its actions that read a calendar's events or one event by uuid
 * check nothing, so events are only asked for in calendars from that list, and an event read by uuid is shown only
 * when its calendar is in it or the caller is among its participants, as the app's own calendar view does.
 */

const contains = (value: unknown, search: string | undefined) =>
  !search || (typeof value === 'string' && value.toLowerCase().includes(search.toLowerCase()));

/** GET CalendarGetAllAction, the calendars the app shows the caller. */
async function visibleCalendars(): Promise<Record<string, unknown>[]> {
  const answer = await callEventCalendar('CalendarGetAllAction', undefined, 'The calendars were not found.');
  return asArray(answer.items).map(asRecord);
}

const uuidsOf = (calendars: Record<string, unknown>[]) =>
  new Set(calendars.map(calendarUuidOf).filter((uuid): uuid is string => uuid !== undefined));

export async function listCalendars({ search }: { search?: string }) {
  const calendars = (await visibleCalendars()).filter((calendar) => contains(calendar.name, search));
  return { calendars: calendars.map(calendarOf) };
}

export interface FindEventsArgs {
  calendarUuids?: string[];
  from?: string;
  to?: string;
  types?: typeof EVENT_TYPES[number][];
  search?: string;
  startAt?: number;
  maxResults?: number;
}

const today = () => new Date().toISOString().slice(0, 10);
const daysAfter = (day: string, days: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** The calendars asked for, each of which must be one the caller can see, or all of those. */
function chosenUuids(visible: ReadonlySet<string>, asked: string[] | undefined): string[] {
  if (!asked) return [...visible];
  const unknown = asked.find((uuid) => !visible.has(uuid));
  if (unknown) throw new Error(`Calendar ${unknown} was not found, or you may not see it.`);
  return [...new Set(asked)];
}

/** Whether the event is one to show for the days and filters asked for. Dates are YYYY-MM-DD, so they sort as text. */
function wanted(event: Record<string, unknown>, args: FindEventsArgs, from: string, to: string): boolean {
  const start = String(event.starting_date ?? '');
  const end = String(event.ending_date ?? start);
  const type = asRecord(event.type).name;
  return start <= to && end >= from && contains(event.name, args.search)
    && (!args.types || args.types.some((wantedType) => wantedType === type));
}

const startOf = (event: Record<string, unknown>) => `${String(event.starting_date ?? '')} ${String(event.starting_time ?? '')}`;

export async function findEvents(args: FindEventsArgs) {
  const { startAt = 0, maxResults = DEFAULT_EVENTS } = args;
  const from = args.from ?? today();
  const to = args.to ?? daysAfter(from, DEFAULT_DAYS);
  if (to < from) throw new Error(`to (${to}) is before from (${from}).`);
  const visible = uuidsOf(await visibleCalendars());
  const uuids = chosenUuids(visible, args.calendarUuids);
  if (uuids.length === 0) return { from, to, total: 0, startAt, events: [] };
  const answer = await callEventCalendar('CalendarGetEventsAction', { calendarUuids: JSON.stringify(uuids) },
    'The calendars were not found.');
  const events = asArray(answer.items).map(asRecord).filter((event) => wanted(event, args, from, to))
    .sort((a, b) => startOf(a).localeCompare(startOf(b)));
  const page = events.slice(startAt, startAt + maxResults);
  const next = startAt + page.length;
  return {
    from, to, total: events.length, startAt,
    events: page.map((event) => eventOf(event, visible)),
    nextStartAt: next < events.length ? next : undefined,
  };
}

/** Whether the caller is among the event's participants, by the Jira user key the app names them by. */
async function isParticipant(event: Record<string, unknown>): Promise<boolean> {
  const key = asRecord(await MyselfService.getUser()).key;
  return typeof key === 'string' && asArray(event.participants).some((person) => asRecord(person).id === key);
}

export async function getEvent({ uuid }: { uuid: string }) {
  const notFound = `Event ${uuid} was not found, or you may not see it.`;
  const [answer, calendars] = await Promise.all([
    callEventCalendar('EventGetAction', { uuid }, notFound), visibleCalendars(),
  ]);
  const event = asRecord(answer.event);
  const visible = uuidsOf(calendars);
  const calendarUuid = calendarUuidOf(event.calendar);
  if (!(calendarUuid && visible.has(calendarUuid)) && !(await isParticipant(event))) throw new Error(notFound);
  return eventOf(event, visible);
}
