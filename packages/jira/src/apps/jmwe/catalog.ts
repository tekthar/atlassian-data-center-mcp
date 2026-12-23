import type { ToolCatalog } from '@mcp-dc/common';
import { JIRA_ADMIN_PERMISSIONS as ADMINISTRATORS } from '../../permissions.js';

/*
 * JMWE toolsets are off by default and offered through the tool search once JMWE is found. JMWE answers its workflow,
 * shared item and action routes to Jira administrators only, so those reads are hidden from anyone the permission
 * filter doesn't find to be one; it decides itself who may read its logs, so the log tools aren't. Running a
 * scheduled action follows ScriptRunner's rule: destructive, for administrators, registered only when its own setting
 * is true, listed only when TOOLSETS names its toolset, and never offered by the tool search or jira_runCode. Running
 * Groovy and changing configuration are left out.
 */

export const JMWE_CATALOG: ToolCatalog = {
  toolsets: {
    jmwe_workflows: { description: 'JMWE workflow extensions: the post-functions, conditions and validators JMWE adds to workflows, and its shared actions, conditions, validators and scripts', default: false },
    jmwe_actions: { description: 'JMWE event-based and scheduled actions, and how the scheduled ones last ran', default: false },
    jmwe_logs: { description: 'JMWE execution logs: the errors and warnings of its workflow extensions and actions, by issue or extension', default: false },
  },
  tools: {
    jmwe_getWorkflowExtensions: { toolset: 'jmwe_workflows', access: 'read', anyOfPermissions: ADMINISTRATORS },
    jmwe_getSharedItems: { toolset: 'jmwe_workflows', access: 'read', anyOfPermissions: ADMINISTRATORS },
    jmwe_getEventBasedActions: { toolset: 'jmwe_actions', access: 'read', anyOfPermissions: ADMINISTRATORS },
    jmwe_getScheduledActions: { toolset: 'jmwe_actions', access: 'read', anyOfPermissions: ADMINISTRATORS },
    jmwe_getScheduledActionStatus: { toolset: 'jmwe_actions', access: 'read', anyOfPermissions: ADMINISTRATORS },
    jmwe_runScheduledAction: { toolset: 'jmwe_actions', access: 'destructive', anyOfPermissions: ADMINISTRATORS },
    jmwe_getLogs: { toolset: 'jmwe_logs', access: 'read' },
    jmwe_getLogDetails: { toolset: 'jmwe_logs', access: 'read' },
  },
};
