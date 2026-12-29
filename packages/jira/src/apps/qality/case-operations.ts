import { asArray, asRecord } from '../../tools/context.js';
import { mayBrowse } from '../browse-access.js';
import { browsableIssue, issuesShown } from '../issue-access.js';
import { displayNames } from '../people.js';
import { callQality } from './client.js';
import {
  assigneeOf, byPosition, count, defined, executionCycleOf, executionLinksOf, executionOf, idOf, positive, testStepOf,
  type Json,
} from './shape.js';

/*
 * The app reads a test case's steps and executions by the issue's id without asking whether the caller may see the
 * issue, so the tools ask Jira's issue API for it first, as the caller, and ask the app nothing about an issue they may
 * not browse. An execution that ran in a test cycle is given only when the caller may browse the cycle's project; the
 * rest are counted. Issues linked to an execution's steps are named only when Jira's search finds them for the caller.
 */
export async function getTestSteps({ issueKey }: { issueKey: string }) {
  const issue = await browsableIssue(issueKey);
  const answer = await callQality('/testCases/{testCaseId}/testSteps', { path: { testCaseId: issue.id } },
    `the test steps of ${issue.key}`);
  const steps = asArray(answer).map(asRecord).sort(byPosition);
  return defined({ issueKey: issue.key, summary: issue.summary, steps: steps.map(testStepOf) });
}

/** The ids of the projects among the executions' cycles that the caller may browse. */
async function browsableCycleProjects(executions: Json[]): Promise<Set<string>> {
  const ids = [...new Set(executions.map((execution) => idOf(executionCycleOf(execution)?.projectId))
    .filter((id): id is string => id !== undefined))];
  const answers = await Promise.all(ids.map(async (id) => [id, await mayBrowse({ id })] as const));
  return new Set(answers.filter(([, may]) => may).map(([id]) => id));
}

/** Whether an execution is ad hoc, or ran in a cycle of a project the caller may browse. */
const visibleIn = (projects: Set<string>) => (execution: Json) => {
  const cycle = executionCycleOf(execution);
  return cycle === undefined || projects.has(idOf(cycle.projectId) ?? '');
};

export async function listExecutions({ issueKey, page }: { issueKey: string; page?: number }) {
  const issue = await browsableIssue(issueKey);
  const query = { testCaseId: issue.id, page: (page ?? 1) - 1 };
  const answer = asRecord(await callQality('/testExecutions', { query }, `the executions of ${issue.key}`));
  const rows = asArray(answer.content).map(asRecord);
  const kept = rows.filter(visibleIn(await browsableCycleProjects(rows)));
  const shown = await issuesShown(kept.flatMap(executionLinksOf));
  const people = await displayNames(kept.map(assigneeOf).filter((key): key is string => key !== undefined));
  return defined({
    issueKey: issue.key, summary: issue.summary, page: page ?? 1, pages: count(answer.totalPages),
    total: count(answer.totalElements), executions: kept.map((execution) => executionOf(execution, shown, people)),
    executionsHidden: positive(rows.length - kept.length),
  });
}
