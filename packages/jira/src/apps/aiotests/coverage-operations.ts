import { asArray, asRecord } from '../../tools/context.js';
import { callAioTests } from './client.js';
import { describeCaseRef, describeRun } from './entities.js';
import { defined, nameOf, tally } from './shape.js';

/*
 * GET /project/{p}/traceability/requirement/{issue} looks the issue up in Jira as the signed-in user (an issue they
 * may not browse is refused with 400), then answers the cases linked to it, each with its runs across every cycle,
 * newest first. maxRunCount caps the runs per case, runCreatedSinceDays keeps recent ones, and includeAllVersions
 * adds older case versions that are linked.
 */

export interface CoverageRequest {
  project: string;
  issue: string;
  runsPerCase?: number;
  sinceDays?: number;
  allVersions?: boolean;
}

function describeCoveringCase(value: unknown) {
  const entry = asRecord(value);
  const runs = asArray(entry.testRuns);
  return defined({
    ...describeCaseRef(entry.testCase),
    latestStatus: nameOf(asRecord(runs[0]).testRunStatus),
    runs: runs.length ? runs.map((run) => describeRun(run, true)) : undefined,
  });
}

/** The cases that cover a Jira issue, with their newest runs and how their latest results add up. */
export async function getRequirementCoverage({ project, issue, runsPerCase = 3, sinceDays, allVersions }: CoverageRequest) {
  const answer = await callAioTests({
    method: 'GET',
    url: '/project/{project}/traceability/requirement/{issue}',
    path: { project, issue },
    query: { maxRunCount: runsPerCase, runCreatedSinceDays: sinceDays, includeAllVersions: allVersions },
  }, `Issue ${issue}`);
  const cases = asArray(answer).map(describeCoveringCase);
  return {
    project,
    issue: issue.toUpperCase(),
    caseCount: cases.length,
    latestResults: tally(cases.map((testCase) => testCase.latestStatus), 'Not run'),
    cases,
  };
}
