import type { ToolCatalog } from '@mcp-dc/common';
import { JIRA_ADMIN_PERMISSIONS as ADMINISTRATORS } from '../../permissions.js';

/*
 * Exalate's toolset is off by default and offered through the tool search once the app is found. It only reads what
 * Exalate keeps on this Jira: its connections, its sync errors, the outgoing and incoming sync queue, its triggers,
 * and an issue's sync status. All but the sync status answer Jira administrators only (`isAdminLoggedIn`), so the
 * permission filter hides them from anyone else.
 */
const TOOLSET = 'exalate_sync';

export const EXALATE_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Exalate: sync connections and their health, sync errors, the outgoing and incoming sync queue, triggers, and an issue\'s sync status with its remote twin',
      default: false,
    },
  },
  tools: {
    exalate_getConnections: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    exalate_getErrors: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    exalate_getError: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    exalate_getSyncQueue: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    exalate_getIssueSyncStatus: { toolset: TOOLSET, access: 'read' },
    exalate_getTriggers: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
  },
};
