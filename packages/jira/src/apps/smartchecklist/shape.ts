import { htmlToPlainText } from '@atlassian-dc-mcp/common';
import { asArray, asRecord } from '../../tools/context.js';

/*
 * Smart Checklists answers with Jackson, so fields follow its Kotlin getters. An item has a `label` (its text) and a
 * `value` (the line as written, with markdown), a `type` (HEADING, ITEM, QUOTE or RAW), an indent `level`, a `status`
 * whose `statusState` is CHECKED, UNCHECKED or DISABLED (crossed out, such as Skipped), `assignees`, `mandatory`, a
 * `description`, and `quotes` (notes under it). Items listed as assigned come with their text rendered as HTML.
 */

export const MAX_TEXT = 1000;

export const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')) as Partial<T>;

export const text = (value: unknown): string | undefined => {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  return value.length > MAX_TEXT ? `${value.slice(0, MAX_TEXT)}… (cut at ${MAX_TEXT} characters)` : value;
};

/** Jackson writes a java.util.Date as epoch milliseconds; a string is passed on as it came. */
export const isoTime = (value: unknown): string | undefined => {
  if (typeof value === 'number' && Number.isFinite(value)) return new Date(value).toISOString();
  return typeof value === 'string' && value ? value : undefined;
};

const STATES: Record<string, string> = { CHECKED: 'checked', UNCHECKED: 'unchecked', DISABLED: 'crossed out' };

export const stateOf = (status: unknown) => STATES[String(asRecord(status).statusState)];

const names = (assignees: unknown) => {
  const list = asArray(assignees).map(asRecord).map((user) => user.displayName ?? user.userName).filter(Boolean);
  return list.length ? list : undefined;
};

/** One item, its text as plain text when `html` says the app rendered it. */
export function shapeItem(value: unknown, html = false) {
  const item = asRecord(value);
  const plain = (field: unknown) => (html && typeof field === 'string' ? htmlToPlainText(field) : field);
  const status = asRecord(item.status);
  const notes = asArray(item.quotes).map((quote) => text(plain(asRecord(quote).value))).filter(Boolean);
  return defined({
    id: item.id,
    text: text(plain(item.label)) ?? text(plain(item.value)),
    type: typeof item.type === 'string' && item.type.toUpperCase() !== 'ITEM' ? item.type.toLowerCase() : undefined,
    level: Number(item.level) > 0 ? item.level : undefined,
    status: status.name,
    state: stateOf(status),
    mandatory: item.mandatory === true ? true : undefined,
    assignees: names(item.assignees),
    description: text(plain(item.description)),
    notes: notes.length ? notes : undefined,
  });
}

/** How far a list of items is done: headings don't count, crossed-out items count as resolved. */
export function progressOf(items: ReturnType<typeof shapeItem>[]) {
  const tasks = items.filter((item) => item.type === undefined);
  const resolved = tasks.filter((item) => item.state === 'checked' || item.state === 'crossed out').length;
  const openMandatory = tasks.filter((item) => item.mandatory && item.state === 'unchecked').length;
  return defined({ items: tasks.length, resolved, open: tasks.length - resolved, openMandatory: openMandatory || undefined });
}
