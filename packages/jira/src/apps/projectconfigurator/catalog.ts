import type { ToolCatalog } from '@mcp-dc/common';
import { SYSTEM_ADMIN_PERMISSIONS as SYSTEM_ADMINISTRATORS } from '../../permissions.js';

/*
 * Project Configurator's toolset is off by default and offered through the tool search once the app is found. It
 * only reads: the history of the exports and imports run, and the export and import settings saved for reuse. It
 * never starts an export, an import or a simulation, and never changes a setting. The app answers system
 * administrators only, so the permission filter hides these tools from everyone else.
 */
const TOOLSET = 'projectconfigurator_history';

export const PROJECT_CONFIGURATOR_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Project Configurator for Jira: the history of the configuration exports and imports run, and the '
        + 'export and import settings saved for reuse',
      default: false,
    },
  },
  tools: {
    projectconfigurator_listHistory: { toolset: TOOLSET, access: 'read', anyOfPermissions: SYSTEM_ADMINISTRATORS },
    projectconfigurator_listExportSettings: {
      toolset: TOOLSET, access: 'read', anyOfPermissions: SYSTEM_ADMINISTRATORS,
    },
    projectconfigurator_listImportSettings: {
      toolset: TOOLSET, access: 'read', anyOfPermissions: SYSTEM_ADMINISTRATORS,
    },
  },
};
