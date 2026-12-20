import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Requirements & Test Management's toolset is off by default and offered through the tool search once the app is
 * found. It only reads: a project's trees of folders and items, and requirements, test cases with their steps, test
 * plans, test executions and test case executions with their step results, each with the issues it links that Jira
 * shows the caller. It never creates, changes, executes, links, moves, imports or deletes anything.
 */
const TOOLSET = 'rtm_tests';

export const RTM_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Requirements & Test Management for Jira: the folder trees of a project, requirements with the test '
        + 'cases covering them, test cases with their steps, test plans, and test executions with their results',
      default: false,
    },
  },
  tools: {
    rtm_getTree: { toolset: TOOLSET, access: 'read' },
    rtm_getRequirement: { toolset: TOOLSET, access: 'read' },
    rtm_getTestCase: { toolset: TOOLSET, access: 'read' },
    rtm_getTestPlan: { toolset: TOOLSET, access: 'read' },
    rtm_getTestExecution: { toolset: TOOLSET, access: 'read' },
    rtm_getTestCaseExecution: { toolset: TOOLSET, access: 'read' },
  },
};
