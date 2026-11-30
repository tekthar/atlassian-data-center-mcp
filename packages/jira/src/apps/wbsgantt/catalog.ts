import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * WBS Gantt-Chart's toolset is off by default and offered through the tool search once the app is found. It only
 * reads: a chart's work breakdown with its schedule, a task's dependencies, the working calendar, and which Jira link
 * types the chart uses for its hierarchy and dependencies.
 */
const TOOLSET = 'wbsgantt_schedules';

export const WBS_GANTT_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'WBS Gantt-Chart for Jira: a project\'s, filter\'s or board\'s work breakdown structure with each task\'s start, end, baseline, progress and dependencies, the working calendar with holidays, and the link types the chart builds its hierarchy and dependencies from',
      default: false,
    },
  },
  tools: {
    wbsgantt_getSchedule: { toolset: TOOLSET, access: 'read' },
    wbsgantt_getDependencies: { toolset: TOOLSET, access: 'read' },
    wbsgantt_getCalendar: { toolset: TOOLSET, access: 'read' },
    wbsgantt_getLinkSettings: { toolset: TOOLSET, access: 'read' },
  },
};
