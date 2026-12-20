import { asArray, asRecord } from '../../tools/context.js';
import { issueIdOf, issuesShown, linkedIds, linkedIssue, linkedIssues, linkRefs, type Shown } from './access.js';
import { callRtm, RtmNotFoundError } from './client.js';
import { estimateOf, notFoundFor, peopleIn, readItem, type TestKeyArgs } from './item-operations.js';
import { DEFAULT_EXECUTIONS } from './schemas.js';
import { executionGroupsOf, executionOf, itemOf, plainText, stepDefectIds, text } from './shape.js';

/*
 * The app reads a test case execution by its test key without asking Jira anything: not whether the caller may see
 * its test execution, nor its test case, which can be in another project. So the tools show one only when Jira's
 * search finds both issues for the caller, and otherwise answer as for one that doesn't exist. A test execution comes
 * with all its test case executions but not their test cases, so the tools read each one on the page by its test key
 * to learn its test case, and show it only when Jira's search finds that test case for the caller. A test execution's
 * test plan, and the defects raised on an execution or its steps, are shown only when Jira finds them; the others are
 * counted.
 */

const EXECUTION = 'test case execution';

const readExecution = async (testKey: string) => asRecord(await callRtm(
  { method: 'GET', url: `/api/v2/test-case-execution/${encodeURIComponent(testKey)}` },
  notFoundFor(EXECUTION, testKey),
));

/** An execution read by its test key, or nothing when the app has none to give. */
async function executionOrNothing(testKey: unknown): Promise<Record<string, unknown> | undefined> {
  if (typeof testKey !== 'string' || !testKey) return undefined;
  try {
    return await readExecution(testKey);
  } catch (error) {
    if (error instanceof RtmNotFoundError) return undefined;
    throw error;
  }
}

const testCaseIdOf = (execution: unknown) => issueIdOf(asRecord(asRecord(execution).testCase).issueId);

/** A page of a test execution's executions, each kept only when Jira finds its test case; `also` is asked too. */
async function executionPage(rows: unknown[], startAt: number, max: number, also: unknown[]) {
  const page = rows.slice(startAt, startAt + max).map(asRecord);
  const details = await Promise.all(page.map((row) => executionOrNothing(row.testKey)));
  const shown = await issuesShown([...also, ...details.map(testCaseIdOf)]);
  const visible = details.filter((detail): detail is Record<string, unknown> =>
    detail !== undefined && shown.has(testCaseIdOf(detail) ?? ''));
  const next = startAt + page.length < rows.length ? startAt + page.length : undefined;
  return { visible, hidden: page.length - visible.length, shown, next };
}

/** A test execution's test plan when Jira shows it, or that it was left out. */
function testPlanOf(ref: unknown, shown: Shown) {
  const testPlan = linkedIssue(ref, shown);
  const linked = issueIdOf(asRecord(ref).issueId) !== undefined;
  return { testPlan, testPlanHidden: !testPlan && linked ? true : undefined };
}

export interface GetTestExecutionArgs extends TestKeyArgs { executionsStartAt?: number; maxExecutions?: number }

export async function getTestExecution(args: GetTestExecutionArgs) {
  const { testKey, executionsStartAt = 0, maxExecutions = DEFAULT_EXECUTIONS } = args;
  const execution = await readItem('test execution', testKey);
  const rows = asArray(execution.testCaseExecutions);
  const planRef = asRecord(execution.testPlan);
  const page = await executionPage(rows, executionsStartAt, maxExecutions, [planRef.issueId]);
  const people = await peopleIn([execution, ...page.visible]);
  const items = page.visible
    .map((row) => ({ ...executionOf(row, people), testCase: linkedIssue(row.testCase, page.shown) }));
  return {
    ...itemOf(execution, people),
    environment: text(execution.environment),
    timeEstimateSeconds: estimateOf(execution.timeEstimate),
    result: text(asRecord(execution.result).statusName),
    ...testPlanOf(planRef, page.shown),
    testCaseExecutions: {
      total: rows.length, startAt: executionsStartAt, items, hidden: page.hidden || undefined, nextStartAt: page.next,
    },
  };
}

export async function getTestCaseExecution({ testKey }: TestKeyArgs) {
  const execution = await readExecution(testKey);
  const defects = linkRefs(execution.defects);
  const shown = await issuesShown([
    asRecord(execution.testCase).issueId, asRecord(execution.testExecution).issueId,
    ...linkedIds(defects), ...stepDefectIds(execution.executionGroups),
  ]);
  const testCase = linkedIssue(execution.testCase, shown);
  const testExecution = linkedIssue(execution.testExecution, shown);
  if (!testCase || !testExecution) throw new Error(notFoundFor(EXECUTION, testKey));
  const people = await peopleIn([execution]);
  const shownDefects = linkedIssues(defects, shown);
  return {
    ...executionOf(execution, people),
    testCase,
    testExecution,
    preconditions: plainText(execution.preconditions),
    created: text(execution.creationDate),
    updated: text(execution.updatedDate),
    ...executionGroupsOf(execution.executionGroups, shown),
    defects: shownDefects.items,
    defectsHidden: shownDefects.hidden || undefined,
  };
}
