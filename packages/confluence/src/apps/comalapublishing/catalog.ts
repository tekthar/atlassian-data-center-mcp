import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Comala Publishing's toolset is off by default and offered through the tool search once the app is found. It only
 * reads: which public space a draft space publishes to and how, where a page stands between the two, and what the next
 * publish would change. None publishes, copies or changes anything.
 */
const TOOLSET = 'comalapublishing_spaces';

export const COMALA_PUBLISHING_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Comala Publishing: the public space a draft space publishes to and its publishing settings, whether a page is published and in sync, and the pages the next publish would copy, change or delete',
      default: false,
    },
  },
  tools: {
    comalapublishing_getSpacePublishing: { toolset: TOOLSET, access: 'read' },
    comalapublishing_getPagePublishing: { toolset: TOOLSET, access: 'read' },
    comalapublishing_listDraftChanges: { toolset: TOOLSET, access: 'read' },
    comalapublishing_listPublicSpaceChanges: { toolset: TOOLSET, access: 'read' },
  },
};
