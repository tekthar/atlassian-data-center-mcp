import { asArray, asRecord } from '../../tools/context.js';
import { issueIdOf, type Shown } from '../issue-access.js';

export { issueIdOf, issuesShown, type IssueView, type Shown } from '../issue-access.js';

/*
 * The app reads a requirement, test case, test plan or test execution through Jira's issue service as the caller, so
 * Jira's permissions apply to the item itself. What it links to the item, it reads without asking: the issues at the
 * other end of its links, a test case execution with its test case and test execution, the defects raised on it, and
 * the issues in a project's tree. Those can be in projects, or under issue security levels, that the caller may not
 * see, so the tools show each one only when Jira's own search, run as the caller, finds its issue, and count the
 * others without naming them.
 */

/** A linked issue as the tools show it: the app's test key, the issue's key and its summary. */
export interface LinkedIssue { testKey?: string; issueKey: string; summary?: string }

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

/** The app's links to issues, `{testKey, issueId}`, from a list or from lists kept by operation. */
export function linkRefs(value: unknown): Record<string, unknown>[] {
  const lists = Array.isArray(value) ? [value] : Object.values(asRecord(value));
  return lists.flatMap((list) => asArray(list)).map(asRecord);
}

/** The issue ids `refs` link to, for asking Jira about them. */
export const linkedIds = (refs: Record<string, unknown>[]) => refs.map((ref) => ref.issueId);

/** The linked issues Jira shows the caller, each once, and how many others were left out. */
export function linkedIssues(refs: Record<string, unknown>[], shown: Shown) {
  const seen = new Set<string>();
  const items: LinkedIssue[] = [];
  let hidden = 0;
  for (const ref of refs) {
    const id = issueIdOf(ref.issueId);
    if (id && seen.has(id)) continue;
    if (id) seen.add(id);
    const issue = id ? shown.get(id) : undefined;
    if (issue) items.push({ testKey: text(ref.testKey), issueKey: issue.key, summary: issue.summary });
    else hidden += 1;
  }
  return { items, hidden };
}

/** One linked issue, when Jira shows it to the caller. */
export function linkedIssue(ref: unknown, shown: Shown): LinkedIssue | undefined {
  const id = issueIdOf(asRecord(ref).issueId);
  const issue = id ? shown.get(id) : undefined;
  return issue && { testKey: text(asRecord(ref).testKey), issueKey: issue.key, summary: issue.summary };
}
