import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getTestCaseExecution, getTestExecution } from './execution-operations.js';
import { getRequirement, getTestCase, getTestPlan } from './item-operations.js';
import { rtmToolSchemas as schemas } from './schemas.js';
import { getTree } from './tree-operations.js';

const SHOWN = 'Linked issues are shown only when Jira shows them to you; the others are counted. '
  + 'People are named by display name only.';

export function registerRtmReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('rtm_getTree', {
    description: `Read one of a project's Requirements & Test Management trees in the ${context.instanceType}: its folders and the requirements, test cases, test plans, test executions or defects filed in them, depth first, a page at a time, each with its test key and folder path. Only projects you may browse in Jira, and issues Jira shows you; the others are counted. Take test keys from here for the other RTM tools.`,
    inputSchema: z.object(schemas.getTree),
  }, async (args) => respond(() => getTree(args), 'Error reading the RTM tree'));

  tools.registerTool('rtm_getRequirement', {
    description: `Read a Requirements & Test Management requirement in the ${context.instanceType} by its test key: its summary, description, status, priority, assignee, labels, components, versions, epic name and the test cases that cover it. ${SHOWN}`,
    inputSchema: z.object(schemas.getRequirement),
  }, async (args) => respond(() => getRequirement(args), 'Error reading the RTM requirement'));

  tools.registerTool('rtm_getTestCase', {
    description: `Read a Requirements & Test Management test case in the ${context.instanceType} by its test key: its summary, description, status, people, environment, estimate, preconditions as text, its steps in their groups with each column as text, and the requirements it covers. Step groups shared from other test cases are left out and counted. ${SHOWN}`,
    inputSchema: z.object(schemas.getTestCase),
  }, async (args) => respond(() => getTestCase(args), 'Error reading the RTM test case'));

  tools.registerTool('rtm_getTestPlan', {
    description: `Read a Requirements & Test Management test plan in the ${context.instanceType} by its test key: its summary, description, status, people, environment, estimate, the test cases it includes and the test executions made from it. ${SHOWN}`,
    inputSchema: z.object(schemas.getTestPlan),
  }, async (args) => respond(() => getTestPlan(args), 'Error reading the RTM test plan'));

  tools.registerTool('rtm_getTestExecution', {
    description: `Read a Requirements & Test Management test execution in the ${context.instanceType} by its test key: its summary, status, result, people, environment, test plan, and its test case executions a page at a time, each with its test case, result, assignee, environment and execution date. Test case executions whose test case Jira doesn't show you are counted. ${SHOWN} rtm_getTestCaseExecution reads one with its step results.`,
    inputSchema: z.object(schemas.getTestExecution),
  }, async (args) => respond(() => getTestExecution(args), 'Error reading the RTM test execution'));

  tools.registerTool('rtm_getTestCaseExecution', {
    description: `Read a Requirements & Test Management test case execution in the ${context.instanceType} by its test key, from rtm_getTestExecution: its test case and test execution, result, assignee, environment, dates, preconditions, each step with its status, actual result and defects, and the defects raised on it. Only when Jira shows you both its test case and its test execution. ${SHOWN}`,
    inputSchema: z.object(schemas.getTestCaseExecution),
  }, async (args) => respond(() => getTestCaseExecution(args), 'Error reading the RTM test case execution'));
}
