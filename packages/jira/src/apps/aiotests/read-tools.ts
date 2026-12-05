import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getTestCase, getTestCases } from './case-operations.js';
import { getRequirementCoverage } from './coverage-operations.js';
import { getCycleRuns, getTestCycle, getTestCycles } from './cycle-operations.js';
import { aioTestsToolSchemas as schemas } from './schemas.js';

const SCOPE = 'Reads projects with AIO Tests turned on that you may browse; people are Jira user keys, and requirements, defects and tasks are Jira issue ids.';

export function registerAioTestsReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('aiotests_getTestCases', {
    description: `List a project's AIO Tests cases in the ${context.instanceType}, a page at a time: each case's key, title, version, status, priority, type, automation status, folder, owner, tags and the Jira issues it covers. Open one with aiotests_getTestCase. ${SCOPE}`,
    inputSchema: z.object(schemas.getTestCases),
  }, async ({ project, startAt, limit }) => respond(() => getTestCases(project, startAt, limit), 'Error listing AIO Tests cases'));

  tools.registerTool('aiotests_getTestCase', {
    description: `Open an AIO Tests case in the ${context.instanceType} by key or id: its description, precondition, steps with data and expected results, custom fields, data set parameters and automation key, at its latest version or one asked for; optionally its comments. ${SCOPE}`,
    inputSchema: z.object(schemas.getTestCase),
  }, async (args) => respond(() => getTestCase(args), 'Error reading AIO Tests case'));

  tools.registerTool('aiotests_getTestCycles', {
    description: `List a project's AIO Tests cycles in the ${context.instanceType}, a page at a time: each cycle's key, title, objective, folder, owner, start and end dates, whether it is closed, its tags and the Jira tasks and releases it is linked to. Open one with aiotests_getTestCycle. ${SCOPE}`,
    inputSchema: z.object(schemas.getTestCycles),
  }, async ({ project, startAt, limit }) => respond(() => getTestCycles(project, startAt, limit), 'Error listing AIO Tests cycles'));

  tools.registerTool('aiotests_getTestCycle', {
    description: `Open an AIO Tests cycle in the ${context.instanceType} by key or id: its objective and custom fields, and its totals: cases, runs, estimated and actual effort, and how many cases stand at each run status (Passed, Failed, ...). See each case's runs with aiotests_getCycleRuns. ${SCOPE}`,
    inputSchema: z.object(schemas.getTestCycle),
  }, async ({ project, testCycle }) => respond(() => getTestCycle(project, testCycle), 'Error reading AIO Tests cycle'));

  tools.registerTool('aiotests_getCycleRuns', {
    description: `Read the runs in an AIO Tests cycle in the ${context.instanceType}, a page of cases at a time: each case's assignee, latest status and newest runs, with who ran them, effort, step results, the Jira defects raised and comments. ${SCOPE}`,
    inputSchema: z.object(schemas.getCycleRuns),
  }, async (args) => respond(() => getCycleRuns(args), 'Error reading AIO Tests runs'));

  tools.registerTool('aiotests_getRequirementCoverage', {
    description: `Find the AIO Tests cases that cover a Jira issue in the ${context.instanceType}, with each case's newest runs across cycles and how their latest results add up (Passed, Failed, Not run, ...). ${SCOPE}`,
    inputSchema: z.object(schemas.getRequirementCoverage),
  }, async (args) => respond(() => getRequirementCoverage(args), 'Error reading AIO Tests coverage'));
}
