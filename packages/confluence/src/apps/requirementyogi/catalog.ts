import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Requirement Yogi's toolset is off by default and offered through the tool search once the app is found. It only
 * reads: requirements, with their pages, properties, Jira issue keys and dependencies, and a space's baselines. None
 * creates, changes, freezes or deletes anything.
 */
const TOOLSET = 'requirementyogi_requirements';

export const REQUIREMENT_YOGI_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Requirement Yogi: search the requirements written on pages, read one with its properties, the pages that refer to it, its Jira issues and its dependencies, and list a space\'s baselines',
      default: false,
    },
  },
  tools: {
    requirementyogi_searchRequirements: { toolset: TOOLSET, access: 'read' },
    requirementyogi_getRequirement: { toolset: TOOLSET, access: 'read' },
    requirementyogi_listBaselines: { toolset: TOOLSET, access: 'read' },
  },
};
