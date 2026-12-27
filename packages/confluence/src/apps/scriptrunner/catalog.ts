import type { ToolCatalog } from '@mcp-dc/common';

/*
 * ScriptRunner for Confluence's toolsets are off by default and offered through the tool search once the app is found.
 * They only read: ScriptRunner itself lets in Confluence administrators, or the users its own script edit settings
 * allow, and answers anyone else with a 403, so the read tools are left ungated like every read tool. This server has
 * no tools that run a script, save a script file or change a ScriptRunner feature.
 */
export const SCRIPTRUNNER_CATALOG: ToolCatalog = {
  toolsets: {
    scriptrunner_script_editor: { description: 'ScriptRunner script editor: list the script roots and their files, and read a file', default: false },
    scriptrunner_builtin_scripts: { description: 'ScriptRunner built-in scripts: what each does and the parameters it asks for, including those space administrators may run', default: false },
    scriptrunner_features: { description: 'ScriptRunner features configured in Confluence: event listeners, scheduled jobs, REST endpoints, UI fragments, script macros and CQL functions', default: false },
  },
  tools: {
    scriptrunner_listScriptFiles: { toolset: 'scriptrunner_script_editor', access: 'read' },
    scriptrunner_getScriptFile: { toolset: 'scriptrunner_script_editor', access: 'read' },
    scriptrunner_listBuiltInScripts: { toolset: 'scriptrunner_builtin_scripts', access: 'read' },
    scriptrunner_getBuiltInScriptParams: { toolset: 'scriptrunner_builtin_scripts', access: 'read' },
    scriptrunner_getListeners: { toolset: 'scriptrunner_features', access: 'read' },
    scriptrunner_getScheduledJobs: { toolset: 'scriptrunner_features', access: 'read' },
    scriptrunner_getRestEndpoints: { toolset: 'scriptrunner_features', access: 'read' },
    scriptrunner_getFragments: { toolset: 'scriptrunner_features', access: 'read' },
    scriptrunner_getScriptMacros: { toolset: 'scriptrunner_features', access: 'read' },
    scriptrunner_getCqlFunctions: { toolset: 'scriptrunner_features', access: 'read' },
  },
};
