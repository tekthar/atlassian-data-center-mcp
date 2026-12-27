import { asArray, asRecord } from '../../tools/context.js';
import { defined, isoTime, scalar, text } from '../shape.js';
import type { Field } from './fields.js';
import { pageTitles, peopleNames, type Names } from '../lookups.js';

/*
 * The app answers each entry with its id, record number, owners and creator by username, when it was created in epoch
 * milliseconds, and its field values. A value that holds several choices comes as a JSON list of `id` and `label`;
 * dates come in epoch milliseconds. People are named by display name and other pages by title, through Confluence as
 * the caller; anyone or anything it doesn't show is counted, not named. Rich text becomes plain text.
 */
type JsonRecord = Record<string, unknown>;

export interface Found {
  people: Names;
  pages: Names;
  unnamed: { people: number; pages: number };
}

/** The choices a value holds: a JSON list of `id` and `label`, or nothing when it isn't one. */
function choices(value: unknown): JsonRecord[] | undefined {
  if (typeof value !== 'string' || !value.trimStart().startsWith('[')) return undefined;
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(asRecord) : undefined;
  } catch {
    return undefined;
  }
}

/** The usernames or page ids a value names. */
export function idsOf(value: unknown): string[] {
  const listed = choices(value);
  const ids = listed ? listed.map((choice) => choice.id) : String(scalar(value) ?? '').split(',');
  return ids.map((id) => String(scalar(id) ?? '').trim()).filter((id) => id !== '');
}

const ownersOf = (entry: JsonRecord) => idsOf(entry.ownedBy);

/** Every username and page id the entries name, looked up once. */
export async function lookUpEntries(entries: JsonRecord[], fields: Field[]): Promise<Found> {
  const usernames: string[] = [];
  const pageIds: string[] = [];
  for (const entry of entries) {
    usernames.push(...ownersOf(entry), ...idsOf(entry.createdBy));
    const values = asRecord(entry.fields);
    for (const field of fields) {
      if (field.kind === 'person' && !field.leftOut) usernames.push(...idsOf(values[field.name]));
      if (field.kind === 'page' && !field.leftOut) pageIds.push(...idsOf(values[field.name]));
    }
  }
  const [people, pages] = await Promise.all([peopleNames(usernames), pageTitles(pageIds)]);
  return { people, pages, unnamed: { people: 0, pages: 0 } };
}

function named(ids: string[], names: Names, found: Found, of: 'people' | 'pages'): string[] | undefined {
  const shown = ids.flatMap((id) => names.get(id) ?? []);
  found.unnamed[of] += ids.length - shown.length;
  return shown.length ? shown : undefined;
}

/** A plain value: its choices' labels, a date, or text. */
function plain(value: unknown, field: Field): unknown {
  const listed = choices(value);
  if (listed) return listed.map((choice) => text(choice.label ?? choice.id, 500)).filter(Boolean);
  if (field.kind === 'date' && typeof value === 'number') return isoTime(value);
  const label = field.labels.get(String(scalar(value) ?? ''));
  if (label !== undefined) return label;
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  return text(value);
}

function valueOf(value: unknown, field: Field, found: Found): unknown {
  if (field.kind === 'person') return named(idsOf(value), found.people, found, 'people');
  if (field.kind === 'page') return named(idsOf(value), found.pages, found, 'pages');
  return plain(value, field);
}

/** An entry: its id, record number, creation, owners and creator by display name, and the fields the tools read. */
export function entryOf(value: unknown, fields: Field[], found: Found) {
  const entry = asRecord(value);
  const values = asRecord(entry.fields);
  const shown = Object.fromEntries(fields.filter((field) => !field.leftOut && field.name in values)
    .map((field) => [field.name, valueOf(values[field.name], field, found)]));
  return defined({
    id: scalar(entry.id),
    recordId: scalar(entry.recordId),
    created: isoTime(entry.created),
    createdBy: named(idsOf(entry.createdBy), found.people, found, 'people')?.[0],
    ownedBy: named(ownersOf(entry), found.people, found, 'people'),
    values: defined(shown),
  });
}
