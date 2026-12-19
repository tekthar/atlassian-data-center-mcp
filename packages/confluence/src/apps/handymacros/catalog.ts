import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Handy Macros' toolset is off by default and offered through the tool search once the app is found. It only reads:
 * pages by status, a page's statuses, their history, and the status sets. None sets a status, and none reads reminders,
 * whose recipients are people.
 */
const TOOLSET = 'handymacros_statuses';

export const HANDY_MACROS_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Handy Macros for Confluence: find pages by their status or a Handy Status macro\'s value, read a page\'s status and its Handy Status macros, their history of changes, and the status sets to choose from',
      default: false,
    },
  },
  tools: {
    handymacros_findPages: { toolset: TOOLSET, access: 'read' },
    handymacros_getPageStatuses: { toolset: TOOLSET, access: 'read' },
    handymacros_getStatusHistory: { toolset: TOOLSET, access: 'read' },
    handymacros_listStatusSets: { toolset: TOOLSET, access: 'read' },
  },
};
