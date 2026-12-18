import type { ToolCatalog } from '@mcp-dc/common';

/*
 * SIL Engine's toolset is off by default and offered through the tool search once the app is found. It only reads the
 * SIL Manager's files, the language's documentation and custom field aliases; it never writes, moves or deletes a
 * file, and never runs, checks or debugs a script.
 */
const TOOLSET = 'silengine_scripts';

export const SIL_ENGINE_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'SIL Engine (Power Scripts): the SIL Manager\'s script files, the SIL documentation of each '
        + 'routine, and custom field aliases with where scripts use them',
      default: false,
    },
  },
  tools: {
    silengine_listScriptFiles: { toolset: TOOLSET, access: 'read' },
    silengine_getScriptFile: { toolset: TOOLSET, access: 'read' },
    silengine_searchHelp: { toolset: TOOLSET, access: 'read' },
    silengine_getHelpArticle: { toolset: TOOLSET, access: 'read' },
    silengine_getFieldAliases: { toolset: TOOLSET, access: 'read' },
    silengine_findFieldUsage: { toolset: TOOLSET, access: 'read' },
  },
};
