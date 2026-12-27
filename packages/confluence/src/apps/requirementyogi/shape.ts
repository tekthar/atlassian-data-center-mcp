import { asArray, asRecord } from '../../tools/context.js';
import type { ContentShown } from '../content-access.js';
import { defined, scalar, text } from '../shape.js';

/*
 * The app answers a requirement as its Requirement bean, written field by field: key, space, baseline, status, the
 * description as HTML, its origin (the page it is defined on, or the attachment it was imported from), the pages
 * that refer to it, its properties, the Jira issues linked to it with their summaries and statuses as the app last
 * fetched them, and its dependencies. The tools keep the description and property values as plain text, pages by the
 * title Confluence's search gives the caller, and Jira issues by key and relationship only; they leave out the app's
 * URLs, CSS and storage format.
 */
type Json = Record<string, unknown>;

const MAX_PROPERTIES = 50;
const MAX_ISSUES = 100;
const ISSUE_KEY = /^[A-Z][A-Z0-9_]{0,254}-\d{1,18}$/i;

export const lower = (value: unknown) => scalar(value)?.toString().toLowerCase() || undefined;

const idOf = (value: unknown) => {
  const id = scalar(value);
  return id === undefined || id === '' ? undefined : String(id);
};

/** The content a requirement is defined in: its page, or the attachment it was imported from. */
export const originId = (requirement: Json): string | undefined =>
  idOf(asRecord(requirement.origin).pageId) ?? idOf(asRecord(requirement.origin).documentId);

/** The ids of the pages that refer to a requirement, besides the one it is defined on. */
export function referenceIds(requirement: Json): string[] {
  const origin = originId(requirement);
  const ids = asArray(requirement.references).map((ref) => idOf(asRecord(ref).pageId));
  return [...new Set(ids.filter((id): id is string => id !== undefined && id !== origin))];
}

export const pageOf = (content: ContentShown) =>
  defined({ id: content.id, title: content.title, type: content.type === 'page' ? undefined : content.type });

function propertiesOf(requirement: Json) {
  const properties = asArray(requirement.properties).map(asRecord).flatMap((property) => {
    const name = text(property.key, 200);
    const value = text(property.value, 500) ?? text(asRecord(property.storageData).data, 500);
    return name === undefined ? [] : [defined({ name, value })];
  });
  return properties.slice(0, MAX_PROPERTIES);
}

/** The Jira issues linked to a requirement, by key and relationship; their summaries and statuses are left out. */
export function issuesOf(requirement: Json) {
  return asArray(requirement.issues).map(asRecord).flatMap((issue) => {
    const key = scalar(issue.issueKey)?.toString();
    return key && ISSUE_KEY.test(key) ? [defined({ key, relationship: text(issue.relationship, 100) })] : [];
  }).slice(0, MAX_ISSUES);
}

/** What the tools give of any requirement: its key, space, baseline, status, description and properties. */
export function requirementOf(requirement: Json, page: ContentShown) {
  return defined({
    key: scalar(requirement.key)?.toString(),
    space: scalar(requirement.spaceKey)?.toString(),
    baseline: typeof requirement.baseline === 'number' ? requirement.baseline : undefined,
    status: lower(requirement.status),
    description: text(requirement.htmlExcerpt, 1000),
    page: pageOf(page),
    properties: propertiesOf(requirement),
  });
}
