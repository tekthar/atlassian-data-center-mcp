import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * STAGIL's toolset is off by default and offered through the tool search once the app is found. STAGIL lets people who
 * may browse an issue read its tables, and lets people who may edit it change them when the field is on its edit
 * screen, so the writes are gated by Edit Issues.
 */
const TOOLSET = 'stagil_tables';
const EDIT = ['EDIT_ISSUES'];

export const STAGIL_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: { description: 'STAGIL Tables and Checklists: an issue\'s table and checklist fields, their columns and select options, rows, sums and change history; adding, changing, ticking, copying and deleting rows', default: false },
  },
  tools: {
    stagil_getIssueTables: { toolset: TOOLSET, access: 'read' },
    stagil_getTableRows: { toolset: TOOLSET, access: 'read' },
    stagil_getTableHistory: { toolset: TOOLSET, access: 'read' },
    stagil_addTableRow: { toolset: TOOLSET, access: 'write', anyOfPermissions: EDIT },
    stagil_updateTableRow: { toolset: TOOLSET, access: 'write', anyOfPermissions: EDIT },
    stagil_checkTableRow: { toolset: TOOLSET, access: 'write', anyOfPermissions: EDIT },
    stagil_copyTableRows: { toolset: TOOLSET, access: 'write', anyOfPermissions: EDIT },
    stagil_deleteTableRow: { toolset: TOOLSET, access: 'destructive', anyOfPermissions: EDIT },
  },
};
