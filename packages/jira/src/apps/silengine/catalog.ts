import type { ToolCatalog } from '@mcp-dc/common';
import { JIRA_ADMIN_PERMISSIONS as ADMINISTRATORS } from '../../permissions.js';

/*
 * SIL Engine's toolset is off by default and offered through the tool search once the app is found. It only reads the
 * SIL Manager's files, the language's documentation and custom field aliases; it never writes, moves or deletes a
 * file, and never runs, checks or debugs a script. The app answers every route they call to Jira administrators only,
 * so the permission filter hides them from anyone else.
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
    silengine_listScriptFiles: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    silengine_getScriptFile: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    silengine_searchHelp: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    silengine_getHelpArticle: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    silengine_getFieldAliases: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    silengine_findFieldUsage: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
  },
};
