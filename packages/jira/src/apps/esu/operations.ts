import { asArray, asRecord } from '../../tools/context.js';
import { browsableIssue, issueIdOf, issuesShown, type Shown } from '../issue-access.js';
import { callEsu } from './client.js';
import { DEFAULT_ISSUES } from './schemas.js';
import { defined, fieldNames, shapeSumUp } from './shape.js';

/*
 * The app reads the issue a request names without asking whether the caller may see it, so the tools first ask Jira's
 * issue API, as the caller, and ask the app only about an issue Jira shows them, by its id. The app finds the issues
 * below it with Jira's search, run as the caller, so the sums and the hierarchy cover only issues the caller may see.
 * The tools still name an issue of the hierarchy only when Jira's own search finds it for the caller, and count the
 * others without naming them.
 */

type Json = Record<string, unknown>;

/** The values the app sums up an issue's hierarchy, for each field its panel shows for the issue's type. */
export async function getSumUp({ issueKey }: { issueKey: string }) {
  const issue = await browsableIssue(issueKey);
  const answer = asRecord(await callEsu({
    method: 'GET', url: '/issueProgress/{issueId}', path: { issueId: issue.id },
  }, `The sum-up of ${issue.key}`));
  const results = asRecord(answer.summaryResults);
  const panelFields = asArray(answer.panelFields).map(asRecord);
  const names = fieldNames(answer.fields);
  const panelField = (fieldId: string) => panelFields.find((field) => field.fieldId === fieldId) ?? {};
  const sumUps = Object.entries(results)
    .map(([fieldId, result]) => shapeSumUp(fieldId, result, panelField(fieldId), names));
  return defined({ issueKey: issue.key, summary: issue.summary, sumUps });
}

export interface ListHierarchyArgs {
  issueKey: string;
  startAt?: number;
  maxResults?: number;
}

/** An issue of the hierarchy, when Jira shows it to the caller, with the parents Jira shows them too. */
function shapeMember(member: Json, shown: Shown, root: { id: string; key: string }): Json | undefined {
  const issue = shown.get(String(member.id));
  if (!issue) return undefined;
  const parents = asArray(member.parentIssueIds).map(issueIdOf)
    .map((id) => (id === root.id ? root.key : id && shown.get(id)?.key))
    .filter((key): key is string => Boolean(key));
  const nodeType = typeof member.type === 'string' && member.type !== 'none' ? member.type : undefined;
  return defined({
    issueKey: issue.key, summary: issue.summary, nodeType, parents: parents.length ? parents : undefined,
  });
}

/** The issues the app finds below an issue, in its hierarchy, in rank order, a page at a time. */
export async function listHierarchy({ issueKey, startAt = 0, maxResults = DEFAULT_ISSUES }: ListHierarchyArgs) {
  const root = await browsableIssue(issueKey);
  const answer = await callEsu({
    method: 'POST', url: '/issueCollector', body: { issueId: Number(root.id), fields: [] },
  }, `The hierarchy of ${root.key}`);
  const members = asArray(answer).map(asRecord)
    .filter((member) => issueIdOf(member.id) !== undefined && String(member.id) !== root.id);
  const page = members.slice(startAt, startAt + maxResults);
  const shown = await issuesShown(page.flatMap((member) => [member.id, ...asArray(member.parentIssueIds)]));
  const issues = page.map((member) => shapeMember(member, shown, root))
    .filter((issue): issue is Json => Boolean(issue));
  const nextStartAt = startAt + page.length < members.length ? startAt + page.length : undefined;
  return defined({
    issueKey: root.key, summary: root.summary, total: members.length, startAt, issues, nextStartAt,
    issuesHidden: page.length - issues.length || undefined,
  });
}
