import { htmlToPlainText } from '@atlassian-dc-mcp/common';
import { asArray, asRecord } from '../../tools/context.js';

/*
 * AIO Tests writes ids as `ID` and pages as { items, startAt, maxResults, isLast }. People are Jira user keys
 * (`ownedByID`, `executedByID`, ...), and requirements, defects and tasks are Jira issue ids. AIO documents its dates
 * as epoch seconds, while the Data Center beans hold java.util.Date, which Jackson writes as milliseconds, so both
 * are read. Every shape here names the fields it keeps; attachments are only counted.
 */

export const MAX_TEXT = 2000;
const SECONDS_BEFORE = 1e11;

type JsonRecord = Record<string, unknown>;

export const defined = <T extends JsonRecord>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')) as Partial<T>;

/** Text, as plain text, cut at `max` characters. */
export function text(value: unknown, max = MAX_TEXT): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const plain = htmlToPlainText(value);
  if (!plain) return undefined;
  return plain.length > max ? `${plain.slice(0, max)}… (cut at ${max} characters)` : plain;
}

/** A date as epoch seconds or milliseconds becomes ISO; a string is passed on as it came. */
export function isoTime(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return new Date(value < SECONDS_BEFORE ? value * 1000 : value).toISOString();
  return typeof value === 'string' && value ? value : undefined;
}

export const scalar = (value: unknown) =>
  (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? value : undefined);

/** The name of a status, priority, type or folder. */
export const nameOf = (value: unknown) => text(asRecord(value).name, 200);

/** Ids or names as a list, or nothing when there are none. */
export function list(value: unknown): Array<string | number> | undefined {
  const entries = asArray(value).map((entry) => (typeof entry === 'string' ? text(entry, 200) : scalar(entry)))
    .filter((entry): entry is string | number => typeof entry === 'string' || typeof entry === 'number');
  return entries.length ? entries : undefined;
}

export const counted = (value: unknown) => asArray(value).length || undefined;

/** Why AIO Tests holds an entity back from the user, when it does. */
export const restriction = (value: JsonRecord) => text(asRecord(value.permission).error, 100);

export const tagNames = (value: unknown) => list(asArray(value).map((entry) => asRecord(asRecord(entry).tag).name));

/** How many there are of each name, with entries that have none counted as `none`. */
export function tally(names: Array<string | undefined>, none: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const name of names) counts[name ?? none] = (counts[name ?? none] ?? 0) + 1;
  return counts;
}

/** A page as AIO Tests answers one, with where the next one starts. */
export function pageOf(answer: unknown, startAt: number) {
  const page = asRecord(answer);
  const items = asArray(page.items);
  const isLast = page.isLast !== false;
  return { items, paging: defined({ startAt, count: items.length, isLast, nextStartAt: isLast ? undefined : startAt + items.length }) };
}

function fieldScalar(value: unknown): string | number | boolean | undefined {
  if (typeof value === 'string') return text(value, 500);
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  const record = asRecord(value);
  return text(record.name, 500) ?? text(record.value, 500) ?? text(record.displayName, 500) ?? scalar(record.ID ?? record.id);
}

/** Custom field values by name: text, numbers, options and users, as AIO Tests shows them. */
export function customFields(value: unknown) {
  const fields = asArray(value).map(asRecord).map((field) => defined({
    name: text(field.name, 200),
    value: Array.isArray(field.value) ? list(field.value.slice(0, 50).map(fieldScalar)) : fieldScalar(field.value),
  })).filter((field) => field.name !== undefined && field.value !== undefined);
  return fields.length ? fields : undefined;
}

/** Comments in the order AIO Tests gives them, at most `max`. */
export function comments(value: unknown, max: number) {
  const shaped = asArray(value).slice(0, max).map(asRecord).map((comment) => defined({
    text: text(comment.comment, 1000),
    authorKey: text(comment.authorID, 100),
    created: isoTime(comment.createdDate),
  }));
  return shaped.length ? shaped : undefined;
}
