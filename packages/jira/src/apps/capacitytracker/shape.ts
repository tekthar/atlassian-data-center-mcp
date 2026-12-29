import { asArray, asRecord } from '../../tools/context.js';
import { issueKeyOf, type Shown } from '../issue-access.js';
import type { People } from '../people.js';

/*
 * The app names people by Jira user key: in a report's rows, in a template's settings, and as whoever created or last
 * changed a template or a multi-project report. A row also carries the person's username, avatar and time zone, and
 * the row of issues nobody is assigned is keyed "Unassigned Tasks". A row lists the person's remaining issues by key
 * and summary, with the seconds left on each, and the days they still work as FullDay or HalfDay. The tools give
 * people by display name only, and an issue's summary from Jira's search rather than from the app.
 */
type Json = Record<string, unknown>;

export const UNASSIGNED = 'Unassigned Tasks';
export const MAX_ISSUES = 50;

export const defined = <T extends Json>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as Partial<T>;

export function text(value: unknown, max = 200): string | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  const trimmed = String(value).trim();
  if (!trimmed) return undefined;
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
}

export const texts = (value: unknown, max = 60) => {
  const listed = asArray(value).map((item) => text(item, max)).filter((item): item is string => item !== undefined);
  return listed.length > 0 ? listed : undefined;
};

/** A finite number, to two decimal places. */
export const amount = (value: unknown) =>
  (typeof value === 'number' && Number.isFinite(value) ? Math.round(value * 100) / 100 : undefined);

/** A positive whole id, as text. */
export const idOf = (value: unknown) => {
  const typed = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  return typeof typed === 'number' && Number.isSafeInteger(typed) && typed > 0 ? String(typed) : undefined;
};

/** An enum's name as words, from `names`; a name it doesn't list in lower case. */
export const named = (names: ReadonlyMap<string, string>, value: unknown) => {
  const typed = text(value, 40);
  return typed ? names.get(typed) ?? typed.toLowerCase() : undefined;
};

export const PLANNED_BY = new Map([['Sprint', 'sprints'], ['Version', 'versions']]);
export const MODES = new Map([['Hours', 'hours'], ['StoryPoints', 'story points']]);

export const authorRefs = (value: unknown) => [text(asRecord(value).createdBy, 255),
  text(asRecord(value).lastUpdatedBy, 255)].filter((ref): ref is string => ref !== undefined);

/** Who created and last changed a template or a report, by display name, and when, as the app keeps the time. */
export const authorsOf = (value: Json, people: People) => {
  const by = (ref: unknown) => { const typed = text(ref, 255); return typed ? people.get(typed) : undefined; };
  return {
    createdBy: by(value.createdBy), createdAt: text(value.createdAt, 40),
    lastUpdatedBy: by(value.lastUpdatedBy), lastUpdatedAt: text(value.lastUpdatedAt, 40),
  };
};

/** A sprint or version: its id, name, state and dates as the app gives them. */
export const workPeriodOf = (value: unknown) => {
  const period = asRecord(value);
  return defined({
    id: idOf(period.id), name: text(period.name), state: text(period.state, 40)?.toLowerCase(),
    start: text(period.startDate, 40), end: text(period.endDate, 40),
  });
};

/** A remaining issue, only when Jira's search finds it for the caller. */
function issueOf(value: unknown, shown: Shown) {
  const item = asRecord(value);
  const key = issueKeyOf(item.key);
  const issue = key ? shown.get(key) : undefined;
  if (!issue) return undefined;
  const seconds = amount(item.remainingSeconds);
  return defined({
    issueKey: issue.key, summary: issue.summary, status: text(item.statusName, 100),
    issueType: text(item.issueTypeName, 100), storyPoints: amount(item.storyPoints),
    remainingHours: seconds === undefined ? undefined : amount(seconds / 3600),
  });
}

/** The days a person still works, a half day counting a half. */
const workingDays = (value: unknown) => (Array.isArray(value)
  ? value.reduce<number>((sum, day) => sum + (text(asRecord(day).durationType, 20) === 'HalfDay' ? 0.5 : 1), 0)
  : undefined);

export const rowRef = (value: unknown) => text(asRecord(value).accountId, 255);
export const itemKeys = (value: unknown) => asArray(asRecord(value).items).map((item) => asRecord(item).key);

/** A person's row by display name, or the unassigned issues' row; nothing for someone Jira doesn't show. */
export function rowOf(value: unknown, people: People, shown: Shown) {
  const row = asRecord(value);
  const ref = rowRef(row);
  const unassigned = ref === UNASSIGNED;
  const person = ref && !unassigned ? people.get(ref) : undefined;
  if (!unassigned && !person) return undefined;
  const items = asArray(row.items);
  const issues = items.map((item) => issueOf(item, shown)).filter((issue) => issue !== undefined);
  const listed = issues.slice(0, MAX_ISSUES);
  return defined({
    person, unassigned: unassigned || undefined,
    remainingCapacity: unassigned ? undefined : amount(row.remainingCapacity),
    remainingHoursAssigned: amount(row.remainingHoursAssigned), remainingStoryPoints: amount(row.remainingStoryPoints),
    remainingWorkingDays: unassigned ? undefined : workingDays(row.remainingWorkingDays),
    issues: listed.length > 0 ? listed : undefined, issuesHidden: items.length - issues.length || undefined,
    issuesNotListed: issues.length - listed.length || undefined,
  });
}
