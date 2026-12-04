import { htmlToPlainText } from '@atlassian-dc-mcp/common';
import { asArray, asRecord } from '../../tools/context.js';

/*
 * Exalate's values carry more than an agent should see: a connection's communication settings and the v4
 * RelationValue and InstanceValue hold the proxy username and password, and the relation the sync scripts. So every
 * shape here names the fields it keeps; nothing is passed through whole.
 */

export const MAX_TEXT = 2000;

export const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')) as Partial<T>;

/** Text, as plain text, cut at `max` characters. */
export function text(value: unknown, max = MAX_TEXT): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const plain = htmlToPlainText(value);
  if (!plain) return undefined;
  return plain.length > max ? `${plain.slice(0, max)}… (cut at ${max} characters)` : plain;
}

/** A date as epoch milliseconds becomes ISO; a string is passed on as it came. */
export function isoTime(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return new Date(value).toISOString();
  return typeof value === 'string' && value ? value : undefined;
}

const scalar = (value: unknown) => (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? value : undefined);

/** A connection as an error, the queue or a trigger names it: id, name and status, never its settings. */
export function connectionRef(value: unknown) {
  const relation = asRecord(value);
  const remote = asRecord(relation.remoteInstance);
  const shaped = defined({
    id: scalar(relation.id),
    name: text(relation.name),
    status: text(relation.status),
    remote: text(remote.name) ?? text(remote.url),
  });
  return Object.keys(shaped).length ? shaped : undefined;
}

/** An issue key as Exalate gives one, whose `urn` is the issue key, or a plain string. */
export function issueKeyOf(value: unknown): string | undefined {
  if (typeof value === 'string') return value || undefined;
  const key = asRecord(value);
  return text(key.urn) ?? text(key.URN) ?? text(key.idStr);
}

/** A page as Exalate's PaginationValueWrite writes it: offset, limit, total and results. */
export function pageOf<T>(value: unknown, shape: (item: unknown) => T) {
  const page = asRecord(value);
  const results = Array.isArray(value) ? asArray(value) : asArray(page.results);
  return defined({ total: scalar(page.total), offset: scalar(page.offset), limit: scalar(page.limit), items: results.map(shape) });
}
