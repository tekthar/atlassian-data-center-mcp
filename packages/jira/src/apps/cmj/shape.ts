import { htmlToPlainText } from '@atlassian-dc-mcp/common';
import { asRecord } from '../../tools/context.js';

/** Text longer than this is cut, so one long message can't swamp an answer. */
export const MAX_TEXT = 2000;

export const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')) as Partial<T>;

/** A message as plain text, cut at MAX_TEXT; CMJ's admin pages show some of them as HTML. */
export function text(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const plain = htmlToPlainText(value);
  if (!plain) return undefined;
  return plain.length > MAX_TEXT ? `${plain.slice(0, MAX_TEXT)}… (cut at ${MAX_TEXT} characters)` : plain;
}

/** A date as epoch milliseconds becomes ISO; a string is passed on as it came. */
export function isoTime(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return new Date(value).toISOString();
  return typeof value === 'string' && value ? value : undefined;
}

/** A user as CMJ's admin model gives one: display name and username, never more. */
export function user(value: unknown) {
  const person = asRecord(value);
  const shaped = defined({ displayName: text(person.displayName), username: text(person.username) });
  return Object.keys(shaped).length ? shaped : undefined;
}
