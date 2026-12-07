import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * The Scheduler's toolset is off by default and offered through the tool search once the app is found. It only reads
 * the scheduled issues The Scheduler keeps, when they will next create issues, and the issues they created or failed
 * to create, in projects the signed-in user may use The Scheduler in.
 */
const TOOLSET = 'thescheduler_schedules';

export const THE_SCHEDULER_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'The Scheduler: recurring scheduled issues with their schedules, calendars and the fields they set, when they will next run, and the issues they created or failed to create',
      default: false,
    },
  },
  tools: {
    thescheduler_getProjects: { toolset: TOOLSET, access: 'read' },
    thescheduler_getScheduledIssues: { toolset: TOOLSET, access: 'read' },
    thescheduler_getScheduledIssue: { toolset: TOOLSET, access: 'read' },
    thescheduler_getUpcomingRuns: { toolset: TOOLSET, access: 'read' },
    thescheduler_getRunHistory: { toolset: TOOLSET, access: 'read' },
  },
};
