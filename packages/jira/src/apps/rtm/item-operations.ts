import { asRecord } from '../../tools/context.js';
import { displayNames, type People } from '../people.js';
import { issuesShown, linkedIds, linkedIssues, linkRefs } from './access.js';
import { callRtm } from './client.js';
import { itemOf, plainText, stepGroupsOf, text } from './shape.js';

/*
 * A requirement, test case, test plan or test execution is read by its test key through the app, which asks Jira's
 * issue service for the issue as the caller and refuses when Jira does; it answers an item of another kind the same
 * way. The issues it links to one, which test cases cover a requirement, which requirements a test case covers, and a
 * plan's test cases and executions, it reads without asking, so each is shown only when Jira's search finds it for the
 * caller, and the others are counted.
 */

export type ItemKind = 'requirement' | 'test case' | 'test plan' | 'test execution';

const PATHS: Record<ItemKind, string> = {
  requirement: '/api/requirement',
  'test case': '/api/v2/test-case',
  'test plan': '/api/test-plan',
  'test execution': '/api/v2/test-execution',
};

export const notFoundFor = (kind: string, testKey: string) =>
  `Requirements & Test Management found no ${kind} with test key ${testKey} that you may see.`;

/** Reads an item by its test key, as the app answers it. */
export async function readItem(kind: ItemKind, testKey: string): Promise<Record<string, unknown>> {
  const url = `${PATHS[kind]}/${encodeURIComponent(testKey)}`;
  return asRecord(await callRtm({ method: 'GET', url }, notFoundFor(kind, testKey)));
}

/** Display names for the people the app names by user key in `values`. */
export const peopleIn = (values: unknown[]): Promise<People> => displayNames(values
  .map((value) => asRecord(value).assigneeId)
  .filter((key): key is string => typeof key === 'string'));

/** Jira's original estimate, which the app gives in seconds. */
export const estimateOf = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);

export interface TestKeyArgs { testKey: string }

export async function getRequirement({ testKey }: TestKeyArgs) {
  const requirement = await readItem('requirement', testKey);
  const refs = linkRefs(requirement.coveredTestCases);
  const [shown, people] = await Promise.all([issuesShown(linkedIds(refs)), peopleIn([requirement])]);
  const covered = linkedIssues(refs, shown);
  return {
    ...itemOf(requirement, people),
    epicName: text(requirement.epicName),
    coveredByTestCases: covered.items,
    testCasesHidden: covered.hidden || undefined,
  };
}

export async function getTestCase({ testKey }: TestKeyArgs) {
  const testCase = await readItem('test case', testKey);
  const refs = linkRefs(testCase.coveredRequirements);
  const [shown, people] = await Promise.all([issuesShown(linkedIds(refs)), peopleIn([testCase])]);
  const covered = linkedIssues(refs, shown);
  return {
    ...itemOf(testCase, people),
    environment: text(testCase.environment),
    timeEstimateSeconds: estimateOf(testCase.timeEstimate),
    preconditions: plainText(testCase.preconditions),
    ...stepGroupsOf(testCase.groups),
    coveredRequirements: covered.items,
    requirementsHidden: covered.hidden || undefined,
  };
}

export async function getTestPlan({ testKey }: TestKeyArgs) {
  const plan = await readItem('test plan', testKey);
  const testCases = linkRefs(plan.includedTestCases);
  const executions = linkRefs(plan.executions);
  const ids = [...linkedIds(testCases), ...linkedIds(executions)];
  const [shown, people] = await Promise.all([issuesShown(ids), peopleIn([plan])]);
  const shownCases = linkedIssues(testCases, shown);
  const shownExecutions = linkedIssues(executions, shown);
  return {
    ...itemOf(plan, people),
    environment: text(plan.environment),
    timeEstimateSeconds: estimateOf(plan.timeEstimate),
    testCases: shownCases.items,
    testCasesHidden: shownCases.hidden || undefined,
    testExecutions: shownExecutions.items,
    testExecutionsHidden: shownExecutions.hidden || undefined,
  };
}
