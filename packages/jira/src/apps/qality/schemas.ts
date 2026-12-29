import { z } from 'zod';

/** How many of a cycle's or a folder's test cases a read names, in the app's order. */
export const LISTED_TEST_CASES = 200;
/** The app's own page size for cycles and executions. */
export const APP_PAGE = 10;

const JAVA_INT = 2_147_483_647;

const projectKey = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'A Jira project key such as WEB')
  .describe('The project, by key, e.g. "WEB"');
const issueKey = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'A Jira issue key such as WEB-12')
  .describe('The test case, by its Jira issue key, e.g. "WEB-12"');
const id = (what: string, tool: string) => z.number().int().min(1).max(JAVA_INT)
  .describe(`The ${what}, by the id ${tool} gives`);
const page = z.number().int().min(1).max(100_000).optional().describe(`Which page of ${APP_PAGE}, from 1`);

export const qalityToolSchemas = {
  listTestCycles: {
    projectKey,
    name: z.string().trim().min(1).max(100).optional()
      .describe('Only cycles whose name contains this text, ignoring case'),
    versionId: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER).optional()
      .describe('Only cycles for this Jira version, by id'),
    closed: z.boolean().optional().describe('Only closed cycles (true) or open ones (false)'),
    page,
  },
  getTestCycle: { cycleId: id('test cycle', 'qality_listTestCycles') },
  listFolders: {
    projectKey,
    folderId: id('folder', 'qality_listFolders').optional()
      .describe('A folder to read, by the id qality_listFolders gives; without it, the top-level folders'),
  },
  getTestSteps: { issueKey },
  listExecutions: { issueKey, page },
};
