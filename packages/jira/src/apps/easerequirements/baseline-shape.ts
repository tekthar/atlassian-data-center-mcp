import { asArray, asRecord } from '../../tools/context.js';
import { issueIdOf, type Shown } from '../issue-access.js';
import type { People } from '../people.js';
import { dateOf, defined, idOf, plainText, text } from './shape.js';

/*
 * A baseline is a snapshot the app took of a tree's issues, each with the values its fields had then. The tools give
 * the values of the fields below, which name no person; other fields, such as the reporter, the assignee and custom
 * fields, which can hold user names, are left out and listed by name. The person who took a baseline is named by the
 * display name Jira gives the caller.
 */

type Json = Record<string, unknown>;

const FIELDS = new Set([
  'summary', 'issuetype', 'status', 'priority', 'resolution', 'resolutiondate', 'created', 'updated', 'duedate',
  'labels', 'components', 'versions', 'fixVersions', 'project', 'path', 'description', 'environment',
]);
const SKIPPED = new Set(['issuekey']);

/** A baseline as the tools show it, with the person who took it by display name. */
export const baselineOf = (baseline: Json, people: People) => defined({
  baselineId: idOf(baseline.id),
  name: text(baseline.name),
  description: plainText(baseline.description),
  created: dateOf(baseline.created) ?? text(baseline.createdDate),
  createdBy: people.get(text(baseline.userId) ?? ''),
  status: text(baseline.status),
  signed: baseline.isBaselineSigned === true || undefined,
});

const fieldsOf = (issue: Json) => asArray(issue.fields).map(asRecord);

/** A field's values as they were: one value, or a list of them. */
function valueOf(field: Json): unknown {
  const values = asArray(field.values).map(plainText).filter((value): value is string => Boolean(value));
  return values.length > 1 ? values : values[0];
}

/** An issue of the baseline, when Jira's search shows it to the caller now; nothing for one it doesn't. */
export function baselineIssue(issue: Json, shown: Shown): Json[] {
  const view = shown.get(issueIdOf(issue.id) ?? '');
  if (!view) return [];
  const kept = fieldsOf(issue).filter((field) => FIELDS.has(String(field.id)));
  const values = defined(Object.fromEntries(kept.map((field) => [text(field.name) ?? String(field.id),
    valueOf(field)])));
  const keyThen = text(issue.key)?.toUpperCase();
  return [defined({
    issueKey: view.key, keyInBaseline: keyThen && keyThen !== view.key ? keyThen : undefined,
    summary: text(issue.summary) ?? view.summary, issueType: text(issue.issueTypeName), revision: text(issue.revision),
    fields: Object.keys(values).length ? values : undefined,
  })];
}

/** The names of the fields the baseline holds that the tools leave out, each once. */
export function fieldsLeftOut(issues: Json[]): string[] {
  const names = issues.flatMap(fieldsOf)
    .filter((field) => !FIELDS.has(String(field.id)) && !SKIPPED.has(String(field.id)))
    .map((field) => text(field.name) ?? text(field.id)).filter((name): name is string => Boolean(name));
  return [...new Set(names)];
}
