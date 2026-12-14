import { asArray, asRecord } from '../../tools/context.js';
import { defined, text } from '../elementsconnect/shape.js';
import { named, type JiraNames } from './jira-names.js';

/*
 * Shapes shared by the configuration Elements Copy & Sync keeps. Ids are named from Jira where they are this Jira's;
 * a remote instance's ids, and the application link that reaches it, stay as they are. Its credentials are Jira's
 * application link, which the app's routes never give.
 */

export { defined, text };

/** The names of the switches that are on. */
export const switchedOn = (entries: Record<string, unknown>) => {
  const on = Object.entries(entries).filter(([, value]) => value === true).map(([name]) => name);
  return on.length ? on : undefined;
};

export const nonEmpty = <T>(items: T[]) => (items.length ? items : undefined);

/** The texts in a list, skipping anything else. */
export const texts = (value: unknown) => nonEmpty(asArray(value).map(text).filter((entry): entry is string => Boolean(entry)));

/** An application link id, when the entry targets another Jira or Confluence; undefined for this Jira. */
export const remoteInstance = (value: unknown) => text(value);

/* The app's own link kinds beside Jira's link types: sub-task, epic, and Advanced Roadmaps' parent. */
const SPECIAL_LINKS: Record<string, string> = { 999: 'Sub-task parent link', '-5': 'Epic link', '-6': 'Advanced Roadmaps parent link' };

const linkName = (id: unknown, names: JiraNames, remote: boolean) =>
  SPECIAL_LINKS[String(id)] ?? (remote ? text(id === undefined || id === null ? undefined : String(id)) : named(names.linkTypes, id));

const withDirection = (type: string | undefined, direction: unknown) => {
  const lower = text(direction)?.toLowerCase();
  return type && lower ? `${type} (${lower})` : type;
};

/** Link types with their direction, as "Relates (outward)", from entries of `linkId` and `linkDirection`. */
export function linkTypes(value: unknown, names: JiraNames, remote = false) {
  return nonEmpty(asArray(value).map(asRecord)
    .map((entry) => withDirection(linkName(entry.linkId, names, remote), entry.linkDirection))
    .filter((entry): entry is string => Boolean(entry)));
}

/** Link types written as "<link type id>_<INWARD or OUTWARD>". */
export function compositeLinkTypes(value: unknown, names: JiraNames, remote = false) {
  return nonEmpty(asArray(value).map((entry) => {
    const match = /^(-?\d+)_([A-Z]+)$/.exec(String(entry));
    return match ? withDirection(linkName(match[1], names, remote), match[2]) : text(entry);
  }).filter((entry): entry is string => Boolean(entry)));
}

/** Projects by id, named; an empty list means every project. */
export const projects = (value: unknown, names: JiraNames) =>
  nonEmpty(asArray(value).map((id) => named(names.projects, id)).filter((entry): entry is string => Boolean(entry)));

/** Fields by id, named. */
export const fields = (value: unknown, names: JiraNames) =>
  nonEmpty(asArray(value).map((id) => named(names.fields, id)).filter((entry): entry is string => Boolean(entry)));

/** Entries whose name contains `query`, ignoring case. */
export const nameMatches = (query: string | undefined, ...keys: string[]) => (entry: unknown) => {
  if (!query) return true;
  const record = asRecord(entry);
  return keys.some((key) => String(record[key] ?? '').toLowerCase().includes(query.toLowerCase()));
};
