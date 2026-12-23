import type { ToolCatalog } from '@mcp-dc/common';
import { JIRA_ADMIN_PERMISSIONS as ADMINISTRATORS } from '../../permissions.js';

/*
 * Configuration Manager for Jira's toolset is off by default and offered through the tool search once the app is
 * found. It only reads: the configuration snapshots, the audit log of snapshot creations and deployments with each
 * one's details, and a deployment's status. CMJ answers all of them to Jira administrators only
 * (`PermissionResourceFilterRest`), so the permission filter hides them from anyone else.
 */
const TOOLSET = 'cmj_configuration';

export const CMJ_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Configuration Manager for Jira: configuration snapshots, the audit log of snapshot creations and deployments with what each one changed, and a deployment\'s status',
      default: false,
    },
  },
  tools: {
    cmj_getSnapshots: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    cmj_getAuditLog: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    cmj_getAuditLogEntry: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    cmj_getDeploymentStatus: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
  },
};
