import { asArray, asRecord } from '../../tools/context.js';
import { browsableProjectId, browsableRows, displayNames, mayBrowse, type ProjectRef } from './access.js';
import { callQmetry } from './client.js';
import { DEFAULT_PAGE } from './schemas.js';
import {
  peopleIn, projectOf, sharedTestCaseOf, testCaseDetailOf, testCaseOf, testCycleDetailOf, testCycleOf,
} from './shape.js';

/*
 * Searches are asked only for a project the caller may browse; the app keeps the test case and test cycle searches to
 * the project they name. A test case or cycle read by id or key is shown only once Jira says the caller may browse its
 * project, and otherwise the tool answers as for one that doesn't exist. Two reads can reach into other projects:
 * where the app lets cycles link test cases across projects, a cycle's test cases search returns every linked one,
 * each with the Jira id of its project; and a step can link a shared test case from any project, whose steps come in
 * its place with that project's id. Those rows are shown only from projects the caller may browse, each project asked
 * about once a call; the others are left out and only counted.
 * The searches are POSTs that read; the first search of test cases in a project whose order numbers the app hasn't yet
 * brought up to date also starts its one-time background renumbering of them, as opening its test case list does.
 */

const TEST_CASE_FIELDS = 'summary,status,priority,assignee,isAutomated,labels,components,folders,updated';
const TEST_CASE_DETAIL_FIELDS = 'summary,description,precondition,status,priority,assignee,reporter,isAutomated,'
  + 'isParameterized,estimatedTime,labels,components,fixVersions,sprint,folders,created,updated';
const TEST_CYCLE_FIELDS = 'summary,status,priority,assignee,isAutomated,folder,plannedStartDate,plannedEndDate,'
  + 'testcaseCount,testcaseExecutionProgress';
const TEST_CYCLE_DETAIL_FIELDS = `${TEST_CYCLE_FIELDS},description,reporter,labels,components,fixVersions,sprint,`
  + 'defectCount,estimatedTime,actualTime,created,updated';
/** The app always adds each row's id, key, version and project id, so those aren't asked for. */
const EXECUTION_FIELDS = 'summary,executionResult,executionAssignee,executedBy,executionPlannedDate,environment,build,'
  + 'actualTime,executionDefectCount,comments';

const nextOf = (page: Record<string, unknown>, startAt: number, shown: number) =>
  (typeof page.total === 'number' && startAt + shown < page.total ? startAt + shown : undefined);

const segment = (value: unknown) => encodeURIComponent(String(value));

const missing = (what: string) =>
  `QMetry's ${what} were not found (404). Check that QMetry Test Management for Jira is installed and enabled here.`;

export interface ListProjectsArgs { search?: string; startAt?: number; maxResults?: number }

export async function listProjects({ search, startAt = 0, maxResults = DEFAULT_PAGE }: ListProjectsArgs) {
  const query = { startAt, maxResults, searchText: search };
  const page = asRecord(await callQmetry({ method: 'GET', url: '/projects', query }, missing('projects')));
  const projects = asArray(page.data).map(asRecord);
  const browsable = await Promise.all(projects.map((project) => mayBrowse({ id: project.id })));
  return {
    startAt,
    projects: projects.filter((_, index) => browsable[index]).map(projectOf),
    nextStartAt: nextOf(page, startAt, projects.length),
  };
}

export interface FindArgs {
  projectKey: string;
  search?: string;
  archived?: boolean;
  startAt?: number;
  maxResults?: number;
}

/** One of the app's searches, in a project the caller may browse, with people named. */
async function search(kind: 'testcases' | 'testcycles', fields: string, args: FindArgs) {
  const { startAt = 0, maxResults = DEFAULT_PAGE } = args;
  const projectId = await browsableProjectId(args.projectKey);
  const page = asRecord(await callQmetry({
    method: 'POST', url: `/${kind}/search`, query: { fields, startAt, maxResults },
    body: { filter: { projectId, searchText: args.search, archived: args.archived } },
  }, missing(kind === 'testcases' ? 'test cases' : 'test cycles')));
  const items = asArray(page.data);
  const names = await displayNames(peopleIn(items), page.userDisplayNames);
  const next = nextOf(page, startAt, items.length);
  return { project: args.projectKey.toUpperCase(), total: page.total, startAt, items, names, next };
}

export async function findTestCases(args: FindArgs) {
  const { project, total, startAt, items, names, next } = await search('testcases', TEST_CASE_FIELDS, args);
  return { project, total, startAt, testCases: items.map((item) => testCaseOf(item, names)), nextStartAt: next };
}

export async function findTestCycles(args: FindArgs) {
  const { project, total, startAt, items, names, next } = await search('testcycles', TEST_CYCLE_FIELDS, args);
  return { project, total, startAt, testCycles: items.map((item) => testCycleOf(item, names)), nextStartAt: next };
}

/** The latest version of a test case, from the app's list of its versions. */
async function latestVersion(testCase: string, notFound: string): Promise<number> {
  const answer = await callQmetry({ method: 'GET', url: `/testcases/${segment(testCase)}` }, notFound);
  const versions = asArray(answer).map(asRecord);
  const numbers = versions.map((version) => Number(version.versionNo)).filter(Number.isInteger);
  const latest = versions.find((version) => version.isLatestVersion === true)?.versionNo;
  if (numbers.length === 0) throw new Error(notFound);
  return typeof latest === 'number' ? latest : Math.max(...numbers);
}

/** Reads an asset by id or key, showing it only when the caller may browse its project. */
async function readVisible(url: string, fields: string, notFound: string): Promise<Record<string, unknown>> {
  const data = asRecord(asRecord(await callQmetry({ method: 'GET', url, query: { fields } }, notFound)).data);
  if (!(await mayBrowse({ id: data.projectId }))) throw new Error(notFound);
  return data;
}

export interface GetTestCaseArgs { testCase: string; version?: number; stepsStartAt?: number; maxSteps?: number }

const sharedStepsProject = (step: unknown): ProjectRef | undefined => {
  const shared = sharedTestCaseOf(step);
  return shared && { id: shared.projectId, key: shared.shareableKey };
};

export async function getTestCase({ testCase, version, stepsStartAt = 0, maxSteps = DEFAULT_PAGE }: GetTestCaseArgs) {
  const notFound = `Test case ${testCase} was not found, or you may not browse its project.`;
  const versionNo = version ?? await latestVersion(testCase, notFound);
  const url = `/testcases/${segment(testCase)}/versions/${versionNo}`;
  const detail = await readVisible(url, TEST_CASE_DETAIL_FIELDS, notFound);
  const steps = asRecord(await callQmetry({
    method: 'POST', url: `/testcases/${segment(detail.id ?? testCase)}/versions/${versionNo}/teststeps/search`,
    query: { startAt: stepsStartAt, maxResults: maxSteps }, body: { filter: {} },
  }, notFound));
  const { items, hidden } = await browsableRows(asArray(steps.data), sharedStepsProject, detail.projectId);
  const names = await displayNames(peopleIn([detail]));
  return testCaseDetailOf(detail, versionNo, { total: steps.total, startAt: stepsStartAt, items, hidden }, names);
}

export interface GetTestCycleArgs { testCycle: string; testCasesStartAt?: number; maxTestCases?: number }

const rowProject = (row: unknown): ProjectRef => ({ id: asRecord(row).projectId, key: asRecord(row).key });

export async function getTestCycle({ testCycle, testCasesStartAt = 0, maxTestCases = DEFAULT_PAGE }: GetTestCycleArgs) {
  const notFound = `Test cycle ${testCycle} was not found, or you may not browse its project.`;
  const cycle = await readVisible(`/testcycles/${segment(testCycle)}`, TEST_CYCLE_DETAIL_FIELDS, notFound);
  const rows = asRecord(await callQmetry({
    method: 'POST', url: `/testcycles/${segment(cycle.id ?? testCycle)}/testcases/search`,
    query: { fields: EXECUTION_FIELDS, startAt: testCasesStartAt, maxResults: maxTestCases }, body: { filter: {} },
  }, notFound));
  const { items, hidden } = await browsableRows(asArray(rows.data), rowProject, cycle.projectId);
  const names = await displayNames(peopleIn([cycle, ...items]), rows.userDisplayNames);
  return testCycleDetailOf(cycle, { total: rows.total, startAt: testCasesStartAt, items, hidden }, names);
}
