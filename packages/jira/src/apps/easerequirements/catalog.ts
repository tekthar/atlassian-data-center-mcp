import type { ToolCatalog } from '@mcp-dc/common';

/*
 * easeRequirements' toolset is off by default and offered through the tool search once the app is found. It only
 * reads: the projects the app is on for, a project's requirements tree, the child requirements below an issue, where
 * an issue sits in the trees, and a project's baselines with the issues each one froze. It never creates, moves or
 * deletes folders, issues in the tree, child requirements or baselines, and never changes the app's settings.
 */
const TOOLSET = 'easereq_requirements';

export const EASE_REQUIREMENTS_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'easeRequirements - Requirements Management for Jira (R4J): the projects it is on for, a '
        + 'project\'s requirements tree of folders and issues, child requirements, where an issue sits in the trees, '
        + 'and baselines',
      default: false,
    },
  },
  tools: {
    easereq_listProjects: { toolset: TOOLSET, access: 'read' },
    easereq_getTree: { toolset: TOOLSET, access: 'read' },
    easereq_listChildRequirements: { toolset: TOOLSET, access: 'read' },
    easereq_getRequirementPaths: { toolset: TOOLSET, access: 'read' },
    easereq_listBaselines: { toolset: TOOLSET, access: 'read' },
    easereq_getBaseline: { toolset: TOOLSET, access: 'read' },
  },
};
