import type { ToolCatalog } from '@mcp-dc/common';

/*
 * The Versions Hierarchy toolset is off by default and offered through the tool search once the app is found. It reads
 * a project's tree of versions and folders and the project's folders. It adds, moves, removes and imports nothing.
 */
const TOOLSET = 'versionshierarchy_tree';

export const VERSIONS_HIERARCHY_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Versions Hierarchy: Cross-Project Release Tree for Jira: a project\'s tree of versions nested '
        + 'under versions and folders, and its folders',
      default: false,
    },
  },
  tools: {
    versionshierarchy_getTree: { toolset: TOOLSET, access: 'read' },
    versionshierarchy_listFolders: { toolset: TOOLSET, access: 'read' },
  },
};
