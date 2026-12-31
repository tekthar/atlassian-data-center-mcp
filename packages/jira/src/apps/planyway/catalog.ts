import type { ToolCatalog } from '@mcp-dc/common';

/*
 * The Planyway toolset is off by default and offered through the tool search once the app is found. It only reads:
 * issues' planned dates and parts, epics' and projects' milestones, and the caller's own timesheet approvals and those
 * submitted to them. It plans, moves, submits and approves nothing.
 */
const TOOLSET = 'planyway_plans';

export const PLANYWAY_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Planyway (Resource Capacity Planning, Advanced Roadmaps, Time Tracking): issues\' planned dates '
        + 'and parts, epic and project milestones, and your timesheet approvals and those submitted to you',
      default: false,
    },
  },
  tools: {
    planyway_listPlannedIssues: { toolset: TOOLSET, access: 'read' },
    planyway_getIssuePlan: { toolset: TOOLSET, access: 'read' },
    planyway_listProjectMilestones: { toolset: TOOLSET, access: 'read' },
    planyway_listMyTimesheetApprovals: { toolset: TOOLSET, access: 'read' },
    planyway_listTimesheetApprovalsToReview: { toolset: TOOLSET, access: 'read' },
  },
};
