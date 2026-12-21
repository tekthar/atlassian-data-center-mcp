import type { ToolCatalog } from '@mcp-dc/common';

/*
 * ESU's toolset is off by default and offered through the tool search once the app is found. It only reads: the
 * values the app sums up an issue's hierarchy, and the issues in that hierarchy. It never changes a value, logs work,
 * or changes the app's settings, layouts or gadgets.
 */
const TOOLSET = 'esu_sumups';

export const ESU_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'ESU - Progress Bars, Budget & Hierarchy Sum-Up: the time, estimates, story points, progress and budgets summed up an issue\'s hierarchy, and the issues in it',
      default: false,
    },
  },
  tools: {
    esu_getSumUp: { toolset: TOOLSET, access: 'read' },
    esu_listHierarchy: { toolset: TOOLSET, access: 'read' },
  },
};
