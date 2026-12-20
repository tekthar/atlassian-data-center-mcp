import { z } from 'zod';

const projectKey = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'A project key such as QA');

/** The app's test key: an issue's key by default, or one the app made unique, such as QA-12-1. */
const testKey = (what: string, example: string) => z.string().trim().min(1).max(255)
  .regex(/^[A-Za-z0-9][A-Za-z0-9_.-]*$/, `A ${what}'s test key, such as ${example}`)
  .describe(`The ${what}, by its Requirements & Test Management test key, such as ${example}: usually its issue key`);

export const TREE_TYPES = ['requirements', 'test-cases', 'test-plans', 'test-executions', 'defects'] as const;
export type TreeType = (typeof TREE_TYPES)[number];

export const DEFAULT_NODES = 100;
export const MAX_NODES = 300;
export const DEFAULT_EXECUTIONS = 10;
export const MAX_EXECUTIONS = 25;

const startAt = (what: string) => z.number().int().min(0).optional()
  .describe(`How many ${what} to skip, for the next page`);
const maxResults = (what: string, fallback: number, max: number) => z.number().int().min(1).max(max).optional()
  .describe(`How many ${what} to return, up to ${max}; ${fallback} by default`);

export const rtmToolSchemas = {
  getTree: {
    projectKey: projectKey.describe('The Jira project, by key, such as QA'),
    tree: z.enum(TREE_TYPES).describe('Which of the project\'s trees: requirements, test-cases, test-plans, '
      + 'test-executions or defects'),
    startAt: startAt('nodes'),
    maxResults: maxResults('nodes', DEFAULT_NODES, MAX_NODES),
  },
  getRequirement: { testKey: testKey('requirement', 'QA-12') },
  getTestCase: { testKey: testKey('test case', 'QA-34') },
  getTestPlan: { testKey: testKey('test plan', 'QA-56') },
  getTestExecution: {
    testKey: testKey('test execution', 'QA-78'),
    executionsStartAt: startAt('of its test case executions'),
    maxExecutions: maxResults('of its test case executions', DEFAULT_EXECUTIONS, MAX_EXECUTIONS),
  },
  getTestCaseExecution: { testKey: testKey('test case execution', 'QA-78-QA-34') },
};
