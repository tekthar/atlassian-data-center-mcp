import { htmlToPlainText } from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';
import { issueIdOf, type Shown } from '../issue-access.js';
import type { People } from '../people.js';

/*
 * The app's answers name people by Jira user key, which the tools turn into display names, and test cases and linked
 * issues by Jira issue id, which they turn into keys when Jira's search finds the issue for the caller. Steps,
 * comments and descriptions are HTML from the app's editor or plain text; mail addresses in them are replaced.
 * Attachments are kept as a list of Jira attachment ids, which the tools only count.
 */
export type Json = Record<string, unknown>;

export const defined = <T extends Json>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as Partial<T>;

const ADDRESS = /[\w.!#$%&'*+/=?^`{|}~-]+@[\w-]+(?:\.[\w-]+)+/g;

/** Text that may be HTML, as plain text with mail addresses replaced, cut to `max` characters; nothing when empty. */
export function plain(value: unknown, max = 2000): string | undefined {
  if (typeof value !== 'string') return undefined;
  const textValue = (/<[a-z/!][^>]*>/i.test(value) ? htmlToPlainText(value) : value)
    .replace(ADDRESS, 'an email address').trim();
  if (!textValue) return undefined;
  return textValue.length > max ? `${textValue.slice(0, max)}…` : textValue;
}

export const count = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);
export const flag = (value: unknown) => (typeof value === 'boolean' ? value : undefined);
export const nonEmpty = <T>(items: T[]) => (items.length > 0 ? items : undefined);
export const positive = (value: number) => (value > 0 ? value : undefined);
export const idOf = (value: unknown) => (typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value))
  ? String(value) : undefined);
const shortText = (value: unknown) =>
  (typeof value === 'string' && value.trim() ? value.trim().slice(0, 60) : undefined);
const userKey = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

/** The app's rows in the order it shows them. */
export const byPosition = (left: Json, right: Json) => (count(left.position) ?? 0) - (count(right.position) ?? 0);

/** How many attachments a step keeps, from its JSON list of attachment ids; nothing for none. */
export function attachmentCount(value: unknown): number | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed.length : undefined;
  } catch {
    return undefined;
  }
}

/** A status's name and category (UNFINISHED, FINISHED, PASSED or FAILED). */
const statusOf = (value: unknown) => {
  const status = asRecord(value);
  return { status: plain(status.name, 100), statusCategory: shortText(status.category) };
};

/** The keys of the issues among `ids` that Jira's search found for the caller, and how many it didn't. */
export function shownIssues(ids: unknown[], shown: Shown) {
  const wanted = ids.map(issueIdOf).filter((id): id is string => id !== undefined);
  const keys = wanted.map((id) => shown.get(id)?.key).filter((key): key is string => key !== undefined);
  return { linkedIssues: nonEmpty(keys), linkedIssuesHidden: positive(wanted.length - keys.length) };
}

export const assigneeOf = (execution: unknown) => userKey(asRecord(execution).executionAssignee);
export const personOf = (execution: unknown, people: People) => {
  const key = assigneeOf(execution);
  return key ? people.get(key) : undefined;
};

/** A cycle as the app's list gives it. */
export function cycleSummaryOf(cycle: Json) {
  const statuses = asArray(cycle.statuses).map(asRecord)
    .map((entry) => defined({ ...statusOf(entry.status), total: count(entry.total), percent: count(entry.percent) }))
    .filter((entry) => entry.status !== undefined);
  return defined({
    id: count(cycle.id), name: plain(cycle.name, 255), versionId: idOf(cycle.versionId),
    dueDate: shortText(cycle.dueDate), created: shortText(cycle.createdDate), closed: flag(cycle.isClosed),
    description: plain(cycle.comment, 1000), testCaseCount: count(cycle.numberOfTestCases),
    statuses: nonEmpty(statuses),
  });
}

/** One of a cycle's test cases, named as Jira's search shows it, with its execution's result and tester. */
export function cycleTestCaseOf(row: Json, shown: Shown, people: People) {
  const execution = asRecord(row.testExecution);
  const issue = shown.get(idOf(row.testCaseId) ?? '');
  return defined({
    key: issue?.key, summary: issue?.summary, ...statusOf(row.statusDetail ?? execution.status),
    executionId: count(execution.id), tester: personOf(execution, people),
    ...shownIssues(asArray(row.issuesLinkedToExecution), shown),
  });
}

/** A test case's step as written, with its attachments counted. */
export const testStepOf = (step: Json) => defined({
  id: count(step.id), position: count(step.position), step: plain(step.step), data: plain(step.data),
  result: plain(step.result), attachments: attachmentCount(step.attachments),
});

const linkedIdsOf = (step: Json) => asArray(step.linkedIssues).map((link) => asRecord(link).linkedIssueId);

/** The ids of the issues linked to an execution's steps. */
export const executionLinksOf = (execution: Json) => asArray(execution.testSteps).map(asRecord).flatMap(linkedIdsOf);

const stepResultOf = (step: Json, shown: Shown) => defined({
  testStepId: count(step.testCaseStepId), ...statusOf(step.statusObject), comment: plain(step.comment),
  attachments: attachmentCount(step.attachments), ...shownIssues(linkedIdsOf(step), shown),
});

/** The cycle an execution ran in, or nothing for an ad hoc execution. */
export const executionCycleOf = (execution: Json) => {
  const inCycle = execution.testCaseInCycle;
  return inCycle && typeof inCycle === 'object' ? asRecord(asRecord(inCycle).testCycle) : undefined;
};

/** An execution with its result, tester, cycle and each step's result. */
export function executionOf(execution: Json, shown: Shown, people: People) {
  const cycle = executionCycleOf(execution);
  return defined({
    id: count(execution.id), name: plain(execution.name, 255), ...statusOf(execution.statusObject),
    tester: personOf(execution, people), created: shortText(execution.createdDate),
    cycle: cycle ? defined({ id: count(cycle.id), name: plain(cycle.name, 255) }) : undefined,
    adHoc: cycle ? undefined : true, comment: plain(execution.comment),
    steps: nonEmpty(asArray(execution.testSteps).map(asRecord).map((step) => stepResultOf(step, shown))),
  });
}

/** A folder with how many subfolders and test cases it holds. */
export const folderSummaryOf = (folder: Json) => defined({
  id: count(folder.id), name: plain(folder.name, 255), subfolderCount: count(folder.totalSubfolders),
  testCaseCount: count(folder.totalTestCases) ?? asArray(folder.testCases).length,
});
