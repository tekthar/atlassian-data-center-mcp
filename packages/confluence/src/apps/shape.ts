import { htmlToPlainText } from '@mcp-dc/common';
import { asArray, asRecord } from '../tools/context.js';

/*
 * Shaping shared by the Confluence apps' tools. Apps answer beans that Jackson writes by field or getter name, with
 * dates as epoch milliseconds or ISO strings and people as a username beside a display name; each tool keeps only
 * the entries that hold something.
 */

type JsonRecord = Record<string, unknown>;

export const MAX_TEXT = 2000;

const isEmpty = (entry: unknown) =>
  entry === undefined || entry === null || entry === '' || (Array.isArray(entry) && entry.length === 0);

/** The entries that hold something. */
export const defined = <T extends JsonRecord>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => !isEmpty(entry))) as Partial<T>;

/** The entries that hold something, or nothing when none do. */
export const nonEmpty = <T extends JsonRecord>(value: T) => {
  const kept = defined(value);
  return Object.keys(kept).length ? kept : undefined;
};

export const scalar = (value: unknown) =>
  (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? value : undefined);

/** Text, as plain text, cut at `max` characters. */
export function text(value: unknown, max = MAX_TEXT): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const plain = htmlToPlainText(value);
  if (!plain) return undefined;
  return plain.length > max ? `${plain.slice(0, max)}… (cut at ${max} characters)` : plain;
}

/** A date as epoch milliseconds becomes ISO; a string is passed on as it came. */
export function isoTime(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return new Date(value).toISOString();
  return typeof value === 'string' && value ? value : undefined;
}

/** A person from a user bean: "Display Name (username)", or whichever of the two it has. */
export function person(value: unknown): string | undefined {
  const user = asRecord(value);
  const username = scalar(user.userName ?? user.name);
  const display = scalar(user.displayName ?? user.fullName);
  if (display !== undefined && username !== undefined && display !== username) return `${display} (${username})`;
  const either = display ?? username;
  return either === undefined || either === '' ? undefined : String(either);
}

export const people = (value: unknown): string[] =>
  asArray(value).map(person).filter((entry): entry is string => entry !== undefined);
