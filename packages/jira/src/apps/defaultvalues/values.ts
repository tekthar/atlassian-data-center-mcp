import { asRecord } from '../../tools/context.js';

/*
 * Default Values keeps most of a template's values as JSON written into text columns: versions, components and labels
 * as arrays of ids or names, the assignee as an object naming the option to pick, and the custom fields as two arrays,
 * their ids and, for each, a JSON object of its type `t` and value `v`. A value that isn't JSON is kept as written, as
 * the create screen's own script does. The assignee's email address and avatar are left out.
 */

const MAX_TEXT = 4000;
const NOT_SET_ASSIGNEE = 'Project Setting will be applied';
const ASSIGNEE_OPTIONS: Record<string, string> = { '-1': 'Automatic', '': 'Unassigned' };

export type Names = Map<string, string>;

export const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')) as Partial<T>;

export function text(value: unknown): string | undefined {
  if (typeof value === 'number') return String(value);
  if (typeof value !== 'string' || !value.trim()) return undefined;
  return value.length > MAX_TEXT ? `${value.slice(0, MAX_TEXT)}… (cut at ${MAX_TEXT} characters)` : value;
}

/** The JSON a column holds, or the text itself when it isn't JSON. */
export function parseJson(value: unknown): unknown {
  if (typeof value !== 'string') return value ?? undefined;
  if (!value.trim()) return undefined;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : value === undefined ? [] : [value]);

/** A JSON array of ids or names, as strings. */
export function list(value: unknown): string[] | undefined {
  const items = asList(parseJson(value)).map((item) => text(item)).filter((item): item is string => item !== undefined);
  return items.length ? items : undefined;
}

/** Ids with their names where known, such as "2.3 (10200)". */
export const named = (ids: string[] | undefined, names: Names) =>
  ids?.map((id) => (names.has(id) ? `${names.get(id)} (${id})` : id));

/** The assignee the template picks: a person as "Display Name (username)", Automatic or Unassigned. */
export function assignee(value: unknown): string | undefined {
  const parsed = parseJson(value);
  if (parsed === undefined || parsed === NOT_SET_ASSIGNEE) return undefined;
  const option = typeof parsed === 'object' && parsed !== null ? asRecord(parsed) : { optionName: parsed };
  const name = option.optionName === undefined || option.optionName === null ? undefined : String(option.optionName);
  if (name === undefined) return undefined;
  if (name in ASSIGNEE_OPTIONS) return ASSIGNEE_OPTIONS[name];
  const display = text(option.displayName);
  return display && display !== name ? `${display} (${name})` : name;
}

/** A value written as a JSON array or object, parsed; anything else, such as "123", kept as written. */
const structured = (value: unknown) => (typeof value === 'string' && /^\s*[[{]/.test(value) ? parseJson(value) : value);

function fieldValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((entry) => (typeof entry === 'string' ? text(entry) : entry));
  return typeof value === 'string' ? text(value) : value ?? undefined;
}

function customField(id: unknown, raw: unknown, names: Names) {
  const key = text(id);
  if (!key) return undefined;
  const entry = asRecord(typeof raw === 'string' ? parseJson(raw) : raw);
  const value = 'v' in entry ? structured(entry.v) : typeof raw === 'string' ? raw : undefined;
  return defined({ id: key, name: names.get(key), type: text(entry.t), value: fieldValue(value) });
}

/** The custom fields a template fills in: each one's id, name where known, type and value. */
export function customFields(ids: unknown, values: unknown, names: Names = new Map()) {
  const parsedIds = parseJson(ids);
  const parsedValues = parseJson(values);
  const isList = Array.isArray(parsedIds);
  const idList = isList ? parsedIds : asList(parsedIds);
  const valueList = isList && Array.isArray(parsedValues) ? parsedValues : [{ v: values }];
  const fields = idList.map((id, index) => customField(id, valueList[index], names)).filter((field) => field !== undefined);
  return fields.length ? fields : undefined;
}
