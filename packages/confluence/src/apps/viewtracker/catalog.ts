import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Viewtracker's toolset is off by default and offered through the tool search once the app is found. It only reads
 * counts and totals: how often a page was viewed, edited, commented on and liked, a space's status and activity, its
 * busiest pages and how it grew. Who viewed what is personal data, so no tool names viewers, and none changes
 * Viewtracker's settings or tracking.
 */
const TOOLSET = 'viewtracker_analytics';

export const VIEWTRACKER_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Viewtracker: counts of a page\'s views, unique viewers, edits, contributors, comments, likes and watches, a space\'s status and activity totals, its busiest pages and its growth over time, without naming viewers',
      default: false,
    },
  },
  tools: {
    viewtracker_getPageAnalytics: { toolset: TOOLSET, access: 'read' },
    viewtracker_getSpaceStatus: { toolset: TOOLSET, access: 'read' },
    viewtracker_getSpaceTopPages: { toolset: TOOLSET, access: 'read' },
    viewtracker_getSpaceTimeline: { toolset: TOOLSET, access: 'read' },
  },
};
