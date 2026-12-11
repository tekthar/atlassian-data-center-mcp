import type { ToolCatalog } from '@mcp-dc/common';

/*
 * OKR in Jira's toolset is off by default and offered through the tool search once the app is found. It only reads
 * the workspaces the caller belongs to, their intervals, and the objectives and key results the app lets them read,
 * with their check-ins and comments; it never creates, changes, checks in on or deletes anything.
 */
const TOOLSET = 'oboard_okrs';

export const OBOARD_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'OKR in Jira: your OKR workspaces and their intervals, and the objectives and key results in them with progress, status, owners, check-ins and comments',
      default: false,
    },
  },
  tools: {
    oboard_getWorkspaces: { toolset: TOOLSET, access: 'read' },
    oboard_getIntervals: { toolset: TOOLSET, access: 'read' },
    oboard_searchElements: { toolset: TOOLSET, access: 'read' },
    oboard_getElement: { toolset: TOOLSET, access: 'read' },
    oboard_getCheckins: { toolset: TOOLSET, access: 'read' },
    oboard_getComments: { toolset: TOOLSET, access: 'read' },
  },
};
