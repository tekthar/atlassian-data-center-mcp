import type { ToolCatalog } from '@mcp-dc/common';
import { JIRA_ADMIN_PERMISSIONS as ADMINISTRATORS } from '../../permissions.js';

/*
 * ScriptRunner toolsets are off by default and offered through the tool search. Every route the read tools call but
 * the JQL function docs is for Jira administrators whatever ScriptRunner's settings say: `@AdminOnly` on the resource,
 * or `DefaultAdminOnlyResourceFilter` for built-in scripts; its own permission settings only narrow that. So those
 * reads, like the tools that run code, are hidden from anyone the permission filter doesn't find to be one. Running a
 * script, saving a script file or changing a behaviour can change anything on the instance or everyone's screens, so
 * those tools are destructive: registered only when their own setting turns them on, listed only when TOOLSETS names
 * their toolset, and never offered by the tool search or jira_runCode.
 */

export const SCRIPTRUNNER_CATALOG: ToolCatalog = {
  toolsets: {
    scriptrunner_script_editor: { description: 'ScriptRunner script editor: list the script roots and their files, and read a file', default: false },
    scriptrunner_builtin_scripts: { description: 'ScriptRunner built-in scripts: what each does and the parameters it asks for', default: false },
    scriptrunner_features: { description: 'ScriptRunner features configured in Jira: script listeners, scripted fields, scheduled jobs, REST endpoints, UI fragments, workflow functions, and the JQL functions it adds', default: false },
    scriptrunner_behaviours: { description: 'ScriptRunner behaviours: their fields, scripts and the projects and issue types they apply to', default: false },
    scriptrunner_console: { description: 'ScriptRunner script console: run Groovy on the Jira server (opt-in)', default: false },
  },
  tools: {
    scriptrunner_listScriptFiles: { toolset: 'scriptrunner_script_editor', access: 'read', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_getScriptFile: { toolset: 'scriptrunner_script_editor', access: 'read', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_listBuiltInScripts: { toolset: 'scriptrunner_builtin_scripts', access: 'read', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_getBuiltInScriptParams: { toolset: 'scriptrunner_builtin_scripts', access: 'read', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_getListeners: { toolset: 'scriptrunner_features', access: 'read', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_getJqlFunctions: { toolset: 'scriptrunner_features', access: 'read' },
    scriptrunner_getScriptedFields: { toolset: 'scriptrunner_features', access: 'read', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_getScheduledJobs: { toolset: 'scriptrunner_features', access: 'read', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_getRestEndpoints: { toolset: 'scriptrunner_features', access: 'read', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_getFragments: { toolset: 'scriptrunner_features', access: 'read', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_getWorkflowFunctions: { toolset: 'scriptrunner_features', access: 'read', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_getBehaviours: { toolset: 'scriptrunner_behaviours', access: 'read', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_runConsoleScript: { toolset: 'scriptrunner_console', access: 'destructive', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_runBuiltInScript: { toolset: 'scriptrunner_builtin_scripts', access: 'destructive', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_validateBuiltInScript: { toolset: 'scriptrunner_builtin_scripts', access: 'destructive', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_previewBuiltInScript: { toolset: 'scriptrunner_builtin_scripts', access: 'destructive', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_saveScriptFile: { toolset: 'scriptrunner_script_editor', access: 'destructive', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_saveBehaviour: { toolset: 'scriptrunner_behaviours', access: 'destructive', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_setBehaviourEnabled: { toolset: 'scriptrunner_behaviours', access: 'destructive', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_mapBehaviour: { toolset: 'scriptrunner_behaviours', access: 'destructive', anyOfPermissions: ADMINISTRATORS },
    scriptrunner_unmapBehaviour: { toolset: 'scriptrunner_behaviours', access: 'destructive', anyOfPermissions: ADMINISTRATORS },
  },
};
