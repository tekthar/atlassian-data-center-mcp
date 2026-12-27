import { htmlToPlainText } from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';
import { TEMPLATE_TYPES, TRIGGERS } from './schemas.js';

/*
 * The app's answers name people by Jira user key, which the tools turn into display names, and hold mail addresses
 * in a rule's recipients and sometimes in free text such as a run's error, which the tools replace. Templates are
 * HTML, Markdown or JSON with the app's variables; HTML is turned into text.
 */
export type Json = Record<string, unknown>;

export const defined = <T extends Json>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as Partial<T>;

const ADDRESS = /[\w.!#$%&'*+/=?^`{|}~-]+@[\w-]+(?:\.[\w-]+)+/g;

/** Text with any mail address replaced, trimmed and cut to `max` characters; nothing for an empty value. */
export function text(value: unknown, max = 500): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.replace(ADDRESS, 'an email address').trim();
  if (!trimmed) return undefined;
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
}

/** Text that may be HTML, as plain text. */
export const plainText = (value: unknown, max = 500): string | undefined =>
  (typeof value === 'string' && /<[a-z/!][^>]*>/i.test(value) ? text(htmlToPlainText(value), max) : text(value, max));

export const count = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);
export const flag = (value: unknown) => (typeof value === 'boolean' ? value : undefined);
export const nonEmpty = <T>(items: T[]) => (items.length > 0 ? items : undefined);
export const idOf = (value: unknown) => (typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value))
  ? String(value) : undefined);

/** A time the app gives as text or as milliseconds since 1970. */
export const when = (value: unknown) => (typeof value === 'number' && value > 0 ? new Date(value).toISOString()
  : text(value, 60));

const nameFor = (ids: Record<string, number>) => {
  const names = new Map(Object.entries(ids).map(([name, id]) => [id, name]));
  return (value: unknown) => (typeof value === 'number' ? names.get(value) ?? String(value) : undefined);
};
export const triggerOf = nameFor(TRIGGERS);
export const templateTypeOf = nameFor(TEMPLATE_TYPES);
export const templateLevelOf = nameFor({ project: 1, global: 2, crossProject: 3 });

/** The names of a list of `{ name }` or `{ label }` objects. */
export const namesOf = (value: unknown) => asArray(value).map(asRecord)
  .map((entry) => text(entry.name ?? entry.label, 200)).filter((name): name is string => name !== undefined);

/** The user key of whoever last changed a rule or template, as a list for `displayNames`. */
export const changedByOf = (value: unknown) =>
  [text(asRecord(value).lastModifiedBy, 255)].filter((key): key is string => key !== undefined);

/** The user keys of a list of the app's `{ accountId }` people. */
export const userKeysOf = (value: unknown) => asArray(value).map(asRecord)
  .map((entry) => text(entry.accountId, 255)).filter((key): key is string => key !== undefined);
