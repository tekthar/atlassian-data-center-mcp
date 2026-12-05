import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * AIO Tests' toolset is off by default and offered through the tool search once the app is found. It only reads
 * the test cases, test cycles, runs and requirement coverage AIO Tests shows the signed-in user.
 */
const TOOLSET = 'aiotests_testing';

export const AIO_TESTS_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'AIO Tests: test cases with their steps, test cycles with run status totals, the runs in a cycle, and which cases cover a Jira issue with their latest results',
      default: false,
    },
  },
  tools: {
    aiotests_getTestCases: { toolset: TOOLSET, access: 'read' },
    aiotests_getTestCase: { toolset: TOOLSET, access: 'read' },
    aiotests_getTestCycles: { toolset: TOOLSET, access: 'read' },
    aiotests_getTestCycle: { toolset: TOOLSET, access: 'read' },
    aiotests_getCycleRuns: { toolset: TOOLSET, access: 'read' },
    aiotests_getRequirementCoverage: { toolset: TOOLSET, access: 'read' },
  },
};
