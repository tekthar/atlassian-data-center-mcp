import { asArray, asRecord } from '../../tools/context.js';
import { shortText } from '../mail-text.js';
import type { People } from '../people.js';

/*
 * Planyway writes dates as days (2027-01-31) or as times (2027-01-31T09:00:00.000Z); anything else is left out. Parts
 * name the person each is planned for by Jira user key or username, approvals by username; the tools give display
 * names only. An approval's id is built from its author's username and period, so it is left out.
 */
export type Json = Record<string, unknown>;

export const defined = <T extends Json>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as Partial<T>;
export const positive = (value: number) => (value > 0 ? value : undefined);
export const nonEmpty = <T>(items: T[]) => (items.length > 0 ? items : undefined);

const DAY_OR_TIME = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;
const flag = (value: unknown) => (typeof value === 'boolean' ? value : undefined);
const count = (value: unknown) =>
  (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined);

/** A day or time as Planyway wrote it; nothing for anything else. */
export const dayOf = (value: unknown) =>
  (typeof value === 'string' && DAY_OR_TIME.test(value.trim()) ? value.trim() : undefined);

/** An issue's planned dates from its `planywayDates` property; nothing when it has none. */
export function datesOf(value: unknown) {
  const dates = asRecord(value);
  const shaped = defined({
    start: dayOf(dates.start), end: dayOf(dates.end), days: count(dates.days), allDay: flag(dates.isAllDay),
    rolledUpStart: dayOf(dates.rolledUpStart), rolledUpEnd: dayOf(dates.rolledUpEnd),
  });
  return Object.keys(shaped).length > 0 ? shaped : undefined;
}

/** The people an issue's parts are planned for, by the reference Planyway keeps. */
export const assigneesOf = (parts: unknown[]) => parts.map((part) => asRecord(part).assigneeId)
  .filter((ref): ref is string => typeof ref === 'string' && ref.trim().length > 0).map((ref) => ref.trim());

/** A part as the tools give it: its dates, planned time and whether it is done, and who it is planned for. */
export function partOf(value: unknown, people: People) {
  const part = asRecord(value);
  const ref = typeof part.assigneeId === 'string' ? part.assigneeId.trim() : '';
  return defined({
    startDate: dayOf(part.startDate), endDate: dayOf(part.endDate), completed: flag(part.isCompleted),
    plannedMinutes: count(part.plannedTimeMinutes), plannedTimeMode: shortText(part.plannedTimeMode, 40),
    plannedFor: people.get(ref), plannedForHidden: ref && !people.has(ref) ? true : undefined,
  });
}

/** An epic's or a project's milestone: its name, its date and whether it is done. */
export const milestoneOf = (value: unknown) => {
  const milestone = asRecord(value);
  return defined({
    name: shortText(milestone.title ?? milestone.name, 300), date: dayOf(milestone.end ?? milestone.date),
    allDay: flag(milestone.isAllDay), completed: flag(milestone.isCompleted),
  });
};

/** The rows of a list the app gave, as records. */
export const rowsOf = (value: unknown): Json[] => asArray(value).map(asRecord);

/** A timesheet approval: its period, status, approved time, comment and dates, with people by display name. */
export function approvalOf(row: Json, people: People) {
  const name = (value: unknown) => (typeof value === 'string' ? people.get(value) : undefined);
  const hidden = (value: unknown) => (typeof value === 'string' && value && !people.has(value) ? true : undefined);
  return defined({
    periodStart: dayOf(row.periodStart), periodEnd: dayOf(row.periodEnd), status: shortText(row.status, 20),
    approvedSeconds: count(row.approvedSeconds), comment: shortText(row.comment, 2000),
    submittedBy: name(row.accountId), submittedByHidden: hidden(row.accountId),
    approver: name(row.approverId), approverHidden: hidden(row.approverId),
    submitted: dayOf(row.createdAt), updated: dayOf(row.updatedAt),
  });
}
