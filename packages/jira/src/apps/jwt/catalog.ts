import type { ToolCatalog } from '@mcp-dc/common';
import { JIRA_ADMIN_PERMISSIONS as ADMINISTRATORS } from '../../permissions.js';

/*
 * Jira Workflow Toolbox's toolset is off by default and offered through the tool search once the app is found. It
 * only reads: the audit log of what its post-functions, conditions and validators did, its automation rules, and the
 * web service connections and remote actions its functions call. The app answers all of them to Jira
 * administrators only (`AuthHelper.checkUserIsAdmin`), so the permission filter hides them from anyone else.
 */
const TOOLSET = 'jwt_automation';

export const JWT_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Jira Workflow Toolbox: the audit log of its post-functions, conditions and validators (why one failed on an issue), its automation rules, and the web service connections and remote actions they call',
      default: false,
    },
  },
  tools: {
    jwt_searchAuditLog: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    jwt_getAutomationRules: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    jwt_getAutomationRule: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    jwt_getConnections: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    jwt_getRemoteActions: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
  },
};
