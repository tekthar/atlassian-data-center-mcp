import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getTestSteps, listExecutions } from './case-operations.js';
import { getTestCycle, listTestCycles } from './cycle-operations.js';
import { listFolders } from './folder-operations.js';
import { APP_PAGE, LISTED_TEST_CASES, qalityToolSchemas as schemas } from './schemas.js';

const HIDDEN = 'Test cases and linked issues Jira\'s search doesn\'t find for you are counted, not named.';
const READS = 'Nothing is executed, created or changed, and attachments are counted, never downloaded.';

export function registerQalityReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('qality_listTestCycles', {
    description: `List a project's QAlity Plus test cycles in the ${context.instanceType}, newest first, ${APP_PAGE} a page: each cycle's id, name, Jira version id, due date, when it was created, whether it is closed, its description as text, how many test cases it holds, and how many of them are in each execution status (such as Unexecuted, In Progress, Passed, Failed or Blocked), with percentages. Optionally only cycles whose name contains some text, for one Jira version, or closed or open. Only for a project you may browse in which QAlity Plus is turned on. Read one with qality_getTestCycle. ${READS}`,
    inputSchema: z.object(schemas.listTestCycles),
  }, async (args) => respond(() => listTestCycles(args), 'Error listing the QAlity Plus test cycles'));

  tools.registerTool('qality_getTestCycle', {
    description: `Read a QAlity Plus test cycle in the ${context.instanceType}: its project, name, version, dates, description and status totals, and its test cases in order (up to ${LISTED_TEST_CASES}), each with its Jira issue key and summary, its execution's id and status, its tester (display name), and the issues linked to the execution, such as bugs reported. Only for a cycle in a project you may browse. ${HIDDEN} Read a test case's steps with qality_getTestSteps and its execution history with qality_listExecutions. ${READS}`,
    inputSchema: z.object(schemas.getTestCycle),
  }, async (args) => respond(() => getTestCycle(args), 'Error reading the QAlity Plus test cycle'));

  tools.registerTool('qality_listFolders', {
    description: `List a project's QAlity Plus test case folders in the ${context.instanceType}: the top-level folders, each with its id, name and how many subfolders and test cases it holds; or, given a folder's id, that folder's subfolders and its test cases in order (up to ${LISTED_TEST_CASES}), by Jira issue key and summary. Only for a project you may browse. ${HIDDEN} ${READS}`,
    inputSchema: z.object(schemas.listFolders),
  }, async (args) => respond(() => listFolders(args), 'Error listing the QAlity Plus folders'));

  tools.registerTool('qality_getTestSteps', {
    description: `Read a QAlity Plus test case's steps in the ${context.instanceType}, in order: each step's action, test data and expected result as text, and how many attachments it has. The test case is a Jira issue, and is read only when Jira shows it to you. ${READS}`,
    inputSchema: z.object(schemas.getTestSteps),
  }, async (args) => respond(() => getTestSteps(args), 'Error reading the QAlity Plus test steps'));

  tools.registerTool('qality_listExecutions', {
    description: `List the executions of a QAlity Plus test case in the ${context.instanceType}, ${APP_PAGE} a page, those not yet run first and then the newest: each execution's id, status and status category (UNFINISHED, FINISHED, PASSED or FAILED), tester (display name), when it ran, the test cycle it ran in or whether it was ad hoc, its comment as text, and each step's status, comment, attachment count and linked issues, such as bugs reported. The test case is a Jira issue, and is read only when Jira shows it to you; an execution in a cycle of a project you may not browse is counted in executionsHidden. Linked issues Jira's search doesn't find for you are counted, not named. ${READS}`,
    inputSchema: z.object(schemas.listExecutions),
  }, async (args) => respond(() => listExecutions(args), 'Error listing the QAlity Plus executions'));
}
