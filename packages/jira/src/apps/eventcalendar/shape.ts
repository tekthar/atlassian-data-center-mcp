import { asArray, asRecord } from '../../tools/context.js';

/*
 * The app names people by their Jira user key and display name, gives each participant's avatar link and reminders,
 * and lists the email addresses of participants from outside Jira with their answers. People are shown by display
 * name only, those from outside Jira only as a count, and avatars and reminders are left out. Version 1.0.6 always
 * gives recurrence, meeting room and external link as null, so they're left out too. A description is plain text.
 */
const text = (value: unknown): string | undefined =>
  (typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined);

const CALENDAR_KINDS: Record<number, string> = { 1: 'personal', 2: 'team' };
const ACCESS_LEVELS: Record<number, string> = {
  1: 'open: anyone can see it', 2: 'restricted: only its owner sees it', 3: 'open: anyone can see it and add events',
};
const ATTENDANCE: Record<number, string> = { 1: 'no response', 2: 'maybe', 3: 'not attending', 4: 'accepted' };

const nameOf = (person: unknown) => text(asRecord(person).name);
const labelOf = (labels: Record<number, string>, value: unknown) => (typeof value === 'number' ? labels[value] : undefined);

export const calendarUuidOf = (calendar: unknown) => text(asRecord(calendar).uuid);

export function calendarOf(value: unknown) {
  const calendar = asRecord(value);
  return {
    uuid: calendarUuidOf(calendar),
    name: text(calendar.name),
    kind: labelOf(CALENDAR_KINDS, calendar.type),
    access: labelOf(ACCESS_LEVELS, calendar.access_level),
    timezone: text(calendar.timezone),
    owner: nameOf(calendar.owner),
  };
}

/** The event's calendar by name, and by uuid only when it is one of the calendars the caller can see. */
function calendarRefOf(value: unknown, visible: ReadonlySet<string>) {
  const calendar = asRecord(value);
  const uuid = calendarUuidOf(calendar);
  return { uuid: uuid && visible.has(uuid) ? uuid : undefined, name: text(calendar.name) };
}

function participantOf(value: unknown) {
  const participant = asRecord(value);
  return {
    name: text(participant.name),
    attendance: labelOf(ATTENDANCE, participant.status),
    organizer: participant.is_organizer === true ? true : undefined,
  };
}

const when = (date: unknown, time: unknown) => [text(date), text(time)].filter(Boolean).join(' ') || undefined;

export function eventOf(value: unknown, visible: ReadonlySet<string>) {
  const event = asRecord(value);
  const outsiders = asArray(event.externalParticipants).length;
  return {
    uuid: text(event.uuid),
    title: text(event.name),
    type: text(asRecord(event.type).name),
    calendar: calendarRefOf(event.calendar, visible),
    allDay: typeof event.is_all_day === 'boolean' ? event.is_all_day : undefined,
    start: when(event.starting_date, event.starting_time),
    end: when(event.ending_date, event.ending_time),
    owner: nameOf(event.owner),
    description: text(event.description),
    url: text(event.url),
    participants: asArray(event.participants).map(participantOf),
    participantsFromOutsideJira: outsiders > 0 ? outsiders : undefined,
  };
}
