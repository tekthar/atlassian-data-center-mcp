import { z } from 'zod';

export const MIN_PAGE = 10;
export const MAX_PAGE = 100;
export const MAX_RUNS = 20;
export const MAX_COVERAGE_RUNS = 50;

const project = z.string().trim().regex(/^([A-Za-z][A-Za-z0-9_]*|\d+)$/, 'Expected a Jira project key such as PROJ, or its id')
  .max(100).describe('The Jira project, by key (e.g. PROJ) or id');
const keyOrId = (what: string, example: string) => z.string().trim()
  .regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/, `Expected ${what} key such as ${example}, or its id`).max(100);
const startAt = z.number().int().min(0).optional().describe('How many to skip, for the next page (default 0)');
const limit = z.number().int().min(MIN_PAGE).max(MAX_PAGE).optional()
  .describe(`How many to give (default 25, from ${MIN_PAGE} to ${MAX_PAGE}: AIO Tests pages in tens)`);
const testCycle = keyOrId('a cycle', 'PROJ-CY-4').describe('The cycle, by key (e.g. PROJ-CY-4) or id, from aiotests_getTestCycles');

export const aioTestsToolSchemas = {
  getTestCases: { project, startAt, limit },
  getTestCase: {
    project,
    testCase: keyOrId('a case', 'PROJ-TC-12').describe('The case, by key (e.g. PROJ-TC-12) or id, from aiotests_getTestCases'),
    version: z.number().int().positive().optional().describe('A version of the case, when testCase is a key (default the latest)'),
    withComments: z.boolean().optional().describe('Also give the case\'s comments (default false)'),
  },
  getTestCycles: { project, startAt, limit },
  getTestCycle: { project, testCycle },
  getCycleRuns: {
    project,
    testCycle,
    startAt,
    limit,
    runsPerCase: z.number().int().min(1).max(MAX_RUNS).optional()
      .describe(`Runs to give for each case, newest first (default 3, up to ${MAX_RUNS})`),
  },
  getRequirementCoverage: {
    project,
    issue: z.string().trim().regex(/^([A-Za-z][A-Za-z0-9_]*-\d+|\d+)$/, 'Expected a Jira issue key such as PROJ-12, or its id')
      .max(100).describe('The requirement, a Jira issue, by key (e.g. PROJ-12) or id'),
    runsPerCase: z.number().int().min(1).max(MAX_COVERAGE_RUNS).optional()
      .describe(`Runs to give for each case, newest first (default 3, up to ${MAX_COVERAGE_RUNS})`),
    sinceDays: z.number().int().min(1).max(3650).optional().describe('Only runs created in the last this many days'),
    allVersions: z.boolean().optional()
      .describe('Also give older versions of cases linked to the issue; by default only cases whose latest version is linked'),
  },
};
