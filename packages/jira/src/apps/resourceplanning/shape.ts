import { htmlToPlainText } from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';

/*
 * Resource Planning writes its beans with Gson, named by their fields. Days are strings as YYYY-MM-DD, people are
 * Jira usernames, and a planned task's `hour` is the hours planned for it. Every shape here names the fields it keeps:
 * colours and the planner's row positions are left out.
 */

const MAX_TEXT = 2000;
const MAX_HOLIDAYS = 200;

type JsonRecord = Record<string, unknown>;

export const defined = <T extends JsonRecord>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')) as Partial<T>;

export const scalar = (value: unknown) =>
  (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? value : undefined);

/** Text, as plain text, cut at `max` characters. */
export function text(value: unknown, max = MAX_TEXT): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const plain = htmlToPlainText(value);
  if (!plain) return undefined;
  return plain.length > max ? `${plain.slice(0, max)}… (cut at ${max} characters)` : plain;
}

const onlyIf = (value: unknown) => (value === true ? true : undefined);
const names = (value: unknown) => {
  const list = asArray(value).map(scalar).filter((entry) => entry !== undefined);
  return list.length ? list : undefined;
};

export function describeTeam(value: unknown) {
  const team = asRecord(value);
  return defined({
    id: scalar(team.id),
    name: text(team.name, 300),
    owner: scalar(team.owner),
    members: names(team.members),
    capacity: scalar(team.capacity),
    holidayCalendarId: scalar(team.holidayCalendarId),
    capacityProfileId: scalar(team.dailyCapacityId),
    created: scalar(team.createdAt),
    updated: scalar(team.updatedAt),
  });
}

function describeRecurrence(value: unknown) {
  const pattern = asRecord(value);
  if (!pattern.recurrenceType) return undefined;
  return defined({
    type: scalar(pattern.recurrenceType),
    starts: scalar(pattern.recurrenceStartDate),
    ends: scalar(pattern.recurrenceEndDate),
    occurrences: scalar(pattern.occurrenceCount),
  });
}

/** A planned task: who works on which issue, from when to when, for how many hours. */
export function describeTask(value: unknown) {
  const task = asRecord(value);
  return defined({
    id: scalar(task.id),
    issueKey: scalar(task.issueKey),
    projectKey: scalar(task.projectKey),
    assignee: scalar(task.assignee),
    resourceType: scalar(task.resourceType),
    type: scalar(task.type),
    start: scalar(task.startDate),
    end: scalar(task.endDate),
    hours: scalar(task.hour),
    recurrence: describeRecurrence(task.recurringPattern),
  });
}

/** A change to an issue's plan; the task before and after, when the app records them. */
export function describePlanChange(value: unknown) {
  const change = asRecord(value);
  const meta = asRecord(change.logMeta);
  const tasks = asArray(meta.tasks).map(describeTask);
  return defined({
    action: scalar(change.action),
    by: scalar(change.actor),
    at: scalar(change.createdAt),
    day: scalar(meta.date),
    task: meta.task ? describeTask(meta.task) : undefined,
    tasks: tasks.length ? tasks : undefined,
    recurrence: describeRecurrence(meta.recurringPattern),
  });
}

export function describeNote(value: unknown) {
  const note = asRecord(value);
  return defined({
    id: scalar(note.id),
    note: text(note.note),
    by: scalar(note.creator),
    created: scalar(note.createdAt),
    updated: scalar(note.updatedAt),
    edited: onlyIf(note.isEdited),
  });
}

export function describeTimeOff(value: unknown, leaveTypes: Map<string, string>) {
  const entry = asRecord(value);
  const key = scalar(entry.leaveType);
  return defined({
    id: scalar(entry.timeoffId),
    person: scalar(entry.assignee),
    day: scalar(entry.date),
    hours: scalar(entry.hour),
    leaveType: key === undefined ? undefined : leaveTypes.get(String(key)) ?? key,
  });
}

function describeHoliday(value: unknown) {
  const holiday = asRecord(value);
  const half = holiday.morning === true && holiday.afternoon !== true ? 'morning'
    : holiday.afternoon === true && holiday.morning !== true ? 'afternoon' : undefined;
  return defined({ day: scalar(holiday.date), name: text(holiday.name, 300), everyYear: onlyIf(holiday.repeat), halfDay: half });
}

/** Who a calendar or capacity profile applies to: people by username and teams by id. */
const assigned = (entry: JsonRecord) => ({
  isDefault: onlyIf(entry.isDefault),
  members: names(entry.members),
  teams: names(asArray(entry.teams).map((team) => scalar(team) ?? asRecord(team).id)),
});

export function describeHolidayCalendar(value: unknown) {
  const calendar = asRecord(value);
  const holidays = asArray(calendar.holidays);
  return defined({
    id: scalar(calendar.id),
    name: text(calendar.name, 300),
    description: text(calendar.description, 1000),
    ...assigned(calendar),
    holidayCount: holidays.length,
    holidays: holidays.length ? holidays.slice(0, MAX_HOLIDAYS).map(describeHoliday) : undefined,
  });
}

export function describeCapacityProfile(value: unknown) {
  const profile = asRecord(value);
  return defined({
    id: scalar(profile.id),
    name: text(profile.name, 300),
    description: text(profile.description, 1000),
    ...assigned(profile),
    hoursByWeekday: names(profile.dailyCapacity),
  });
}
