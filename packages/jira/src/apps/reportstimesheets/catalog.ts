import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Reports and Timesheets' toolset is off by default and offered through the tool search once the app is found. It
 * only reads the caller's saved and shared reports, their teams, and the timesheets their reportees submitted for
 * approval. It never runs, saves, shares or publishes a report, submits or approves a timesheet, or reads the app's
 * API token.
 */
const TOOLSET = 'reportstimesheets_reports';

export const REPORTS_TIMESHEETS_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Reports and Timesheets: your saved reports and those shared with you, your teams, and the timesheets waiting for your approval',
      default: false,
    },
  },
  tools: {
    reportstimesheets_listReports: { toolset: TOOLSET, access: 'read' },
    reportstimesheets_listTeams: { toolset: TOOLSET, access: 'read' },
    reportstimesheets_listTimesheetApprovals: { toolset: TOOLSET, access: 'read' },
  },
};
