import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * Smart Checklists' toolset is off by default and offered through the tool search once the app is found. It only
 * reads: an issue's checklists and their history, the items assigned to someone across issues, the statuses items can
 * take, and templates. Smart Checklists checks Jira's permissions itself.
 */
const TOOLSET = 'smartchecklist_checklists';

export const SMART_CHECKLIST_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Smart Checklists for Jira: an issue\'s checklists with each item\'s status, assignees and mandatory flag, their change history, the items assigned to someone across issues, item statuses, and checklist templates',
      default: false,
    },
  },
  tools: {
    smartchecklist_getChecklists: { toolset: TOOLSET, access: 'read' },
    smartchecklist_getHistory: { toolset: TOOLSET, access: 'read' },
    smartchecklist_getAssignedItems: { toolset: TOOLSET, access: 'read' },
    smartchecklist_getStatuses: { toolset: TOOLSET, access: 'read' },
    smartchecklist_getTemplates: { toolset: TOOLSET, access: 'read' },
  },
};
