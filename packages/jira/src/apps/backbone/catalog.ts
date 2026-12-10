import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Backbone Work Sync's toolset is off by default and offered through the tool search once the app is found. It only
 * reads the synchronizations Backbone keeps between two Jira projects, how they are running, their configuration
 * conflicts and which issue each issue is synced with; it never starts, stops or resyncs anything.
 */
const TOOLSET = 'backbone_sync';

export const BACKBONE_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Backbone Work Sync: synchronizations between Jira projects, their status, sync errors and configuration conflicts, and which issue each synced issue is paired with',
      default: false,
    },
  },
  tools: {
    backbone_getSynchronizations: { toolset: TOOLSET, access: 'read' },
    backbone_getSynchronization: { toolset: TOOLSET, access: 'read' },
    backbone_getConflicts: { toolset: TOOLSET, access: 'read' },
    backbone_getIssueSync: { toolset: TOOLSET, access: 'read' },
    backbone_getSyncedIssues: { toolset: TOOLSET, access: 'read' },
  },
};
