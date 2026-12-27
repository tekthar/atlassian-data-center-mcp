import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Comala's toolset is off by default and offered through the tool search once the app is found. It only reads the
 * workflows Comala keeps on pages: their states, approvals, tasks, read confirmations and activity.
 */
const TOOLSET = 'comala_workflows';

export const COMALA_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Comala Document Management: page workflows, their states, approvals and tasks, read confirmations, the history of who did what, and the workflows a space uses',
      default: false,
    },
  },
  tools: {
    comala_searchDocuments: { toolset: TOOLSET, access: 'read' },
    comala_getDocumentStatus: { toolset: TOOLSET, access: 'read' },
    comala_getDocumentActivity: { toolset: TOOLSET, access: 'read' },
    comala_getReadConfirmations: { toolset: TOOLSET, access: 'read' },
    comala_getSpaceWorkflows: { toolset: TOOLSET, access: 'read' },
  },
};
