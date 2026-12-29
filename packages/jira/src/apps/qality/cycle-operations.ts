import { ProjectService } from '../../jira-client/services/ProjectService.js';
import { asArray, asRecord } from '../../tools/context.js';
import { browsableProjectId, mayBrowse } from '../browse-access.js';
import { issuesShown } from '../issue-access.js';
import { displayNames } from '../people.js';
import { callQality } from './client.js';
import { LISTED_TEST_CASES } from './schemas.js';
import {
  assigneeOf, byPosition, count, cycleSummaryOf, cycleTestCaseOf, defined, idOf, nonEmpty, plain, positive, type Json,
} from './shape.js';

/*
 * The app's cycle list keeps to the projects the caller may browse in which QAlity Plus is turned on. The tools ask
 * Jira first whether the caller may browse the project, send only its id, and keep only that project's cycles.
 * Reading a cycle by id checks nothing in the app, so the tools ask Jira whether the caller may browse the cycle's
 * project before giving anything of it, and answer as for a cycle that isn't there otherwise. A cycle's test cases
 * and the issues linked to their executions are named only when Jira's search finds them for the caller; the rest are
 * counted. Testers are named by display name.
 */
export interface CycleListArgs {
  projectKey: string; name?: string; versionId?: number; closed?: boolean; page?: number;
}

const notOn = (key: string) => `QAlity Plus may not be turned on for ${key}`;

export async function listTestCycles(args: CycleListArgs) {
  const key = args.projectKey.toUpperCase();
  const projectId = await browsableProjectId(key);
  const query = defined({
    projectIds: projectId, name: args.name, versionId: args.versionId?.toString(), isClosed: args.closed,
    includeStatuses: true, page: (args.page ?? 1) - 1,
  });
  const answer = asRecord(await callQality('/testCycles', { query }, `the test cycles of ${key}`, notOn(key)));
  const rows = asArray(answer.content).map(asRecord);
  const kept = rows.filter((row) => idOf(row.projectId) === projectId);
  return defined({
    projectKey: key, page: args.page ?? 1, pages: count(answer.totalPages), total: count(answer.totalElements),
    cycles: kept.map(cycleSummaryOf), cyclesHidden: positive(rows.length - kept.length),
  });
}

/** The key of a project the caller may browse, by id; nothing for one they may not. */
async function projectKeyOf(projectId: string | undefined): Promise<string | undefined> {
  if (!projectId || !(await mayBrowse({ id: projectId }))) return undefined;
  return plain(asRecord(await ProjectService.getProject(projectId)).key, 255);
}

/** A cycle's test cases in the app's order, the first LISTED_TEST_CASES named as Jira's search shows them. */
async function testCasesOf(cycle: Json) {
  const rows = asArray(cycle.testCases).map(asRecord).sort(byPosition);
  const listed = rows.slice(0, LISTED_TEST_CASES);
  const shown = await issuesShown(listed.flatMap((row) => [row.testCaseId, ...asArray(row.issuesLinkedToExecution)]));
  const kept = listed.filter((row) => shown.has(idOf(row.testCaseId) ?? ''));
  const keys = kept.map((row) => assigneeOf(row.testExecution)).filter((ref): ref is string => ref !== undefined);
  const people = await displayNames(keys);
  return {
    testCases: nonEmpty(kept.map((row) => cycleTestCaseOf(row, shown, people))),
    testCasesHidden: positive(listed.length - kept.length), testCasesNotListed: positive(rows.length - listed.length),
  };
}

export async function getTestCycle({ cycleId }: { cycleId: number }) {
  const cycle = asRecord(await callQality('/testCycles/{testCycleId}', { path: { testCycleId: cycleId } },
    `test cycle ${cycleId}`, 'it may not exist'));
  const projectKey = count(cycle.id) === cycleId ? await projectKeyOf(idOf(cycle.projectId)) : undefined;
  if (!projectKey) throw new Error(`QAlity Plus has no test cycle ${cycleId}, or you may not browse its project.`);
  return defined({ ...cycleSummaryOf(cycle), projectKey, ...(await testCasesOf(cycle)) });
}
