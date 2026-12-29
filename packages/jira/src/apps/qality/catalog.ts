import type { ToolCatalog } from '@mcp-dc/common';

/*
 * The QAlity Plus toolset is off by default and offered through the tool search once the app is found. It only reads
 * test cycles, test case folders, a test case's steps and its executions. Nothing is executed, created or changed, and
 * attachments are counted, never downloaded. Anyone may call the tools: they check projects and issues themselves.
 */
const TOOLSET = 'qality_tests';

export const QALITY_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'QAlity Plus - Test Management for Jira: a project\'s test cycles with their test cases, results and testers, its test case folders, a test case\'s steps and the history of its executions with step results and linked bugs',
      default: false,
    },
  },
  tools: {
    qality_listTestCycles: { toolset: TOOLSET, access: 'read' },
    qality_getTestCycle: { toolset: TOOLSET, access: 'read' },
    qality_listFolders: { toolset: TOOLSET, access: 'read' },
    qality_getTestSteps: { toolset: TOOLSET, access: 'read' },
    qality_listExecutions: { toolset: TOOLSET, access: 'read' },
  },
};
