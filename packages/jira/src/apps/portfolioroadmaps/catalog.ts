import type { ToolCatalog } from '@mcp-dc/common';

/*
 * The Portfolio Roadmaps toolset is off by default and offered through the tool search once the app is found. It only
 * reads the roadmaps the app shows the caller: their lanes, containers and milestones, the issues on their timeline,
 * and their releases. The tools create, move, rank and expand nothing; listing a roadmap's issues lets the app remove
 * the bars of issues deleted from Jira, as its own roadmap page does.
 */
const TOOLSET = 'portfolioroadmaps_roadmaps';

export const PORTFOLIO_ROADMAPS_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Portfolio Roadmaps, Kanban & Timeline Structure for Jira: roadmaps with their projects, lanes, '
        + 'containers and milestones, the issues on their timeline with their dates, and their releases of Jira '
        + 'versions',
      default: false,
    },
  },
  tools: {
    portfolioroadmaps_listRoadmaps: { toolset: TOOLSET, access: 'read' },
    portfolioroadmaps_getRoadmap: { toolset: TOOLSET, access: 'read' },
    portfolioroadmaps_listRoadmapIssues: { toolset: TOOLSET, access: 'read' },
    portfolioroadmaps_listRoadmapReleases: { toolset: TOOLSET, access: 'read' },
  },
};
