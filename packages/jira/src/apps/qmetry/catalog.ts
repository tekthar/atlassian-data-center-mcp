import type { ToolCatalog } from '@mcp-dc/common';

/*
 * QMetry Test Management's toolset is off by default and offered through the tool search once the app is found. It
 * only reads: the projects QMetry is on for, test cases with their steps, and test cycles with their test cases'
 * latest results, all in projects Jira lets the caller browse. It never creates, changes, executes, links, archives
 * or deletes anything.
 */
const TOOLSET = 'qmetry_tests';

export const QMETRY_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'QMetry Test Management: the projects it is on for, test cases with their steps, '
        + 'and test cycles with their test cases\' results',
      default: false,
    },
  },
  tools: {
    qmetry_listProjects: { toolset: TOOLSET, access: 'read' },
    qmetry_findTestCases: { toolset: TOOLSET, access: 'read' },
    qmetry_getTestCase: { toolset: TOOLSET, access: 'read' },
    qmetry_findTestCycles: { toolset: TOOLSET, access: 'read' },
    qmetry_getTestCycle: { toolset: TOOLSET, access: 'read' },
  },
};
