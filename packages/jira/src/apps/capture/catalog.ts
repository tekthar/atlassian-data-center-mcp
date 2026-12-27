import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Capture for Jira's toolset is off by default and offered through the tool search once the app is found. It only
 * reads: the exploratory test sessions in the projects Jira lets the caller browse, with their notes, participants and
 * the issues raised in them. It never creates, starts, completes or shares a session, or adds a note.
 */
const TOOLSET = 'capture_sessions';

export const CAPTURE_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Capture for Jira: exploratory test sessions, with their status, assignee, notes, participants and the issues raised in them',
      default: false,
    },
  },
  tools: {
    capture_findSessions: { toolset: TOOLSET, access: 'read' },
    capture_getSession: { toolset: TOOLSET, access: 'read' },
  },
};
