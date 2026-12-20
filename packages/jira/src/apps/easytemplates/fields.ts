import { htmlToPlainText } from '@mcp-dc/common';
import { FieldService } from '../../jira-client/services/FieldService.js';
import { asArray, asRecord } from '../../tools/context.js';
import type { People } from '../people.js';

/*
 * An issue in a template keeps its field values as Jira's create issue API takes them, by field id. The tools name
 * each field as Jira does and give options, versions and components by name, people by display name and text as plain
 * text. Fields that point at other issues (parent, epic link, parent link, issue links), project pickers and
 * attachments are left out and counted, as they can name issues or projects the caller may not browse. Fields the
 * template switches off, and those it works out with a function when used, keep no value worth showing.
 */
export interface FieldInfo { name?: string; user: boolean; leftOut: boolean }
export type Fields = ReadonlyMap<string, FieldInfo>;

const MAX_TEXT = 4000;
const SHOWN_APART = new Set(['summary', 'issuetype', 'project']);
const LEFT_OUT_IDS = new Set(['parent', 'issuelinks', 'attachment']);
const LEFT_OUT_TYPES = new Set(['issuelinks', 'project', 'attachment']);
const LEFT_OUT_CUSTOM = new Set([
  'com.pyxis.greenhopper.jira:gh-epic-link', 'com.atlassian.jpo:jpo-custom-field-parent',
]);
const USER_IDS = new Set(['assignee', 'reporter']);
const NOT_SHOWN = new Set(['self', 'iconUrl', 'avatarUrls', 'emailAddress', 'accountId']);

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

function textOf(value: string): string | undefined {
  const typed = /<[a-z/!]/i.test(value) ? htmlToPlainText(value) : value;
  const trimmed = text(typed);
  if (!trimmed || trimmed.length <= MAX_TEXT) return trimmed;
  return `${trimmed.slice(0, MAX_TEXT)}… (cut at ${MAX_TEXT} characters)`;
}

function infoOf(field: Record<string, unknown>): FieldInfo {
  const schema = asRecord(field.schema);
  const types = [schema.type, schema.items].map(String);
  return {
    name: text(field.name),
    user: types.includes('user'),
    leftOut: LEFT_OUT_IDS.has(String(field.id)) || types.some((type) => LEFT_OUT_TYPES.has(type))
      || LEFT_OUT_CUSTOM.has(String(schema.custom)),
  };
}

/** Jira's fields by id; none when Jira refuses, and then fields go by id. */
export async function jiraFields(): Promise<Fields> {
  try {
    const fields = asArray(await FieldService.getFields()).map(asRecord);
    return new Map(fields.map((field) => [String(field.id), infoOf(field)]));
  } catch {
    return new Map();
  }
}

const infoFor = (fields: Fields, id: string): FieldInfo =>
  fields.get(id) ?? { user: USER_IDS.has(id), leftOut: LEFT_OUT_IDS.has(id) };

const looksLikeUser = (value: unknown) =>
  typeof value === 'object' && value !== null
  && ['emailAddress', 'avatarUrls', 'displayName'].some((key) => key in value);

const userRefOf = (value: unknown) =>
  (typeof value === 'string' ? text(value) : text(asRecord(value).key) ?? text(asRecord(value).name));

function refsIn(value: unknown, user: boolean): string[] {
  if (Array.isArray(value)) return value.flatMap((item) => refsIn(item, user));
  const ref = user || looksLikeUser(value) ? userRefOf(value) : undefined;
  return ref && ref !== '-1' ? [ref] : [];
}

function optionOf(option: Record<string, unknown>, people: People): unknown {
  const label = text(option.value) ?? text(option.name) ?? text(option.key);
  if (label) {
    const child = option.child === undefined ? undefined : plain(option.child, false, people);
    return typeof child === 'string' ? `${label} > ${child}` : label;
  }
  const scalars = Object.entries(option)
    .filter(([key, entry]) => !NOT_SHOWN.has(key) && ['string', 'number', 'boolean'].includes(typeof entry));
  return scalars.length > 0 ? Object.fromEntries(scalars) : undefined;
}

function plain(value: unknown, user: boolean, people: People): unknown {
  if (Array.isArray(value)) {
    const items = value.map((item) => plain(item, user, people)).filter((item) => item !== undefined);
    return items.length > 0 ? items : undefined;
  }
  if (user || looksLikeUser(value)) {
    const ref = userRefOf(value);
    return ref === '-1' ? 'Automatic' : ref && people.get(ref);
  }
  if (typeof value === 'string') return textOf(value);
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  return typeof value === 'object' && value !== null ? optionOf(asRecord(value), people) : undefined;
}

/** The ids of the fields an issue shows: not those shown apart, switched off, worked out when used, or left out. */
function shownIds(issue: Record<string, unknown>, fields: Fields) {
  const skipped = new Set([...asArray(issue.disabledFields), ...asArray(issue.functionalFields)].map(String));
  const ids = Object.keys(asRecord(issue.fields)).filter((id) => !SHOWN_APART.has(id) && !skipped.has(id));
  const shown = ids.filter((id) => !infoFor(fields, id).leftOut);
  return { shown, leftOut: ids.length - shown.length };
}

/** The user keys or usernames an issue's fields name, to look their display names up. */
export function peopleIn(issue: Record<string, unknown>, fields: Fields): string[] {
  const values = asRecord(issue.fields);
  return shownIds(issue, fields).shown.flatMap((id) => refsIn(values[id], infoFor(fields, id).user));
}

/** An issue's fields, each named as Jira names it, with how many were left out and which are worked out when used. */
export function fieldsOf(issue: Record<string, unknown>, fields: Fields, people: People) {
  const values = asRecord(issue.fields);
  const { shown, leftOut } = shownIds(issue, fields);
  const named = shown.map((id) => {
    const info = infoFor(fields, id);
    return { field: info.name ?? id, id, value: plain(values[id], info.user, people) };
  }).filter((field) => field.value !== undefined);
  const computed = asArray(issue.functionalFields).map(String).map((id) => infoFor(fields, id).name ?? id);
  return {
    fields: named.length > 0 ? named : undefined,
    fieldsWorkedOutWhenUsed: computed.length > 0 ? computed : undefined,
    fieldsLeftOut: leftOut > 0 ? leftOut : undefined,
  };
}
