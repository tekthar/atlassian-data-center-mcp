import { z } from 'zod';

const projectKey = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'A project key such as QA');
const idOrKey = (what: string) => z.string().trim().min(1).max(100).regex(/^[A-Za-z0-9_-]+$/, `A ${what} id or key`);

export const DEFAULT_PAGE = 25;
/** The app returns at most 200 items a page; the tools ask for fewer. */
export const MAX_PAGE = 100;
export const MAX_PROJECTS = 50;

const startAt = (what: string) => z.number().int().min(0).optional()
  .describe(`How many ${what} to skip, for the next page`);
const maxResults = (what: string, max = MAX_PAGE) => z.number().int().min(1).max(max).optional()
  .describe(`How many ${what} to return, up to ${max}; ${DEFAULT_PAGE} by default`);

const search = {
  projectKey: projectKey
    .describe('The Jira project, by key, such as QA; qmetry_listProjects lists those QMetry is on for'),
  search: z.string().trim().min(1).max(255).optional()
    .describe('Only those whose key, summary or other text matches this'),
  archived: z.boolean().optional().describe('true for archived ones only; the app leaves archived ones out by default'),
};

export const qmetryToolSchemas = {
  listProjects: {
    search: z.string().trim().min(1).max(255).optional().describe('Only the projects whose name or key matches this'),
    startAt: startAt('projects'),
    maxResults: maxResults('projects', MAX_PROJECTS),
  },
  findTestCases: { ...search, startAt: startAt('test cases'), maxResults: maxResults('test cases') },
  getTestCase: {
    testCase: idOrKey('test case')
      .describe('The test case, by key such as QA-TC-12 or by id, from qmetry_findTestCases'),
    version: z.number().int().min(1).optional().describe('Which version of the test case; its latest by default'),
    stepsStartAt: startAt('steps'),
    maxSteps: maxResults('steps'),
  },
  findTestCycles: { ...search, startAt: startAt('test cycles'), maxResults: maxResults('test cycles') },
  getTestCycle: {
    testCycle: idOrKey('test cycle')
      .describe('The test cycle, by key such as QA-TR-3 or by id, from qmetry_findTestCycles'),
    testCasesStartAt: startAt('of the cycle\'s test cases'),
    maxTestCases: maxResults('of the cycle\'s test cases'),
  },
};
