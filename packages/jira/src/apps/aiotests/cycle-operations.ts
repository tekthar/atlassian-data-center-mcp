import { asArray, asRecord } from '../../tools/context.js';
import { DEFAULT_PAGE } from './case-operations.js';
import { callAioTests } from './client.js';
import { describeCaseRef, describeCycleBrief, describeRun, newestFirst } from './entities.js';
import { counted, customFields, defined, isoTime, list, nameOf, pageOf, scalar, text } from './shape.js';

/*
 * GET /project/{p}/testcycle answers a page of cycles; GET .../testcycle/{c}/detail one cycle, by key or id, and
 * .../summary its totals, with `testRunDistribution` counting the cycle's cases by run status id, which
 * GET /project/{p}/config/testrun/status names. GET .../testcycle/{c}/testrun answers a page of the cycle's cases,
 * each with its assignee and every run.
 */

/** A page of the project's cycles. */
export async function getTestCycles(project: string, startAt = 0, limit = DEFAULT_PAGE) {
  const answer = await callAioTests({
    method: 'GET', url: '/project/{project}/testcycle', path: { project }, query: { startAt, maxResults: limit },
  }, `Project ${project}`);
  const { items, paging } = pageOf(answer, startAt);
  return { project, ...paging, cycles: items.map(describeCycleBrief) };
}

/** The project's run statuses, name by id. */
async function runStatusNames(project: string): Promise<Map<string, string>> {
  const statuses = await callAioTests({ method: 'GET', url: '/project/{project}/config/testrun/status', path: { project } }, `Project ${project}`);
  return new Map(asArray(statuses).map(asRecord)
    .filter((status) => status.ID !== undefined && nameOf(status) !== undefined)
    .map((status) => [String(status.ID), nameOf(status) as string]));
}

function describeSummary(value: unknown, statusNames: Map<string, string>) {
  const summary = asRecord(value);
  const byStatus = Object.entries(asRecord(summary.testRunDistribution))
    .map(([id, cases]) => ({ status: statusNames.get(id) ?? `Status ${id}`, cases: scalar(cases) }));
  return defined({
    cases: scalar(summary.totalTests),
    runs: scalar(summary.totalRuns),
    estimatedEffortSeconds: scalar(summary.estimatedEffort),
    actualEffortSeconds: scalar(summary.actualEffort),
    casesByStatus: byStatus.length ? byStatus : undefined,
  });
}

/** One cycle with its objective, custom fields and totals: cases, runs, effort and cases by run status. */
export async function getTestCycle(project: string, testCycle: string) {
  const path = { project, testCycle };
  const [detail, summary, statusNames] = await Promise.all([
    callAioTests({ method: 'GET', url: '/project/{project}/testcycle/{testCycle}/detail', path }, `Cycle ${testCycle}`),
    callAioTests({ method: 'GET', url: '/project/{project}/testcycle/{testCycle}/summary', path }, `Cycle ${testCycle}`),
    runStatusNames(project),
  ]);
  const cycle = asRecord(detail);
  return defined({
    ...describeCycleBrief(cycle),
    objective: text(cycle.objective),
    componentIds: list(cycle.jiraComponentIDs),
    customFields: customFields(cycle.customFields),
    attachments: counted(cycle.attachments),
    summary: describeSummary(summary, statusNames),
  });
}

function describeCycleCase(value: unknown, runsPerCase: number) {
  const item = asRecord(value);
  const runs = newestFirst(asArray(item.runs));
  return defined({
    case: describeCaseRef(item.testCase),
    assigneeKey: text(item.assignedToID, 100),
    assignedByKey: text(item.assignedByID, 100),
    assigned: isoTime(item.assignmentDate),
    runCount: runs.length,
    latestStatus: nameOf(asRecord(runs[0]).testRunStatus),
    runs: runs.length ? runs.slice(0, runsPerCase).map((run) => describeRun(run, false)) : undefined,
  });
}

export interface CycleRunsRequest {
  project: string;
  testCycle: string;
  startAt?: number;
  limit?: number;
  runsPerCase?: number;
}

/** A page of a cycle's cases, each with its assignee, latest status and newest runs. */
export async function getCycleRuns({ project, testCycle, startAt = 0, limit = DEFAULT_PAGE, runsPerCase = 3 }: CycleRunsRequest) {
  const answer = await callAioTests({
    method: 'GET', url: '/project/{project}/testcycle/{testCycle}/testrun', path: { project, testCycle }, query: { startAt, maxResults: limit },
  }, `Cycle ${testCycle}`);
  const { items, paging } = pageOf(answer, startAt);
  return { project, testCycle, ...paging, cases: items.map((item) => describeCycleCase(item, runsPerCase)) };
}
