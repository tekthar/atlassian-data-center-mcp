import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { listReports, listTeams, listTimesheetApprovals } from './operations.js';
import { reportsTimesheetsToolSchemas as schemas } from './schemas.js';

const PEOPLE = 'People are named by username and display name only.';

export function registerReportsTimesheetsReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('reportstimesheets_listReports', {
    description: `List your reports in Reports and Timesheets for the ${context.instanceType}, the ones you saved and those others shared with you: each report's id, name, description, category, owner, pages, whether you may only read it, when it changed, whether it is published or emailed on a schedule, and how its last run went. ${PEOPLE}`,
    inputSchema: z.object(schemas.listReports),
  }, async ({ scope }) => respond(() => listReports(scope), 'Error listing Reports and Timesheets reports'));

  tools.registerTool('reportstimesheets_listTeams', {
    description: `List your teams in Reports and Timesheets for the ${context.instanceType}, the ones you made and those others shared with you, with their owner, members and member teams. ${PEOPLE}`,
    inputSchema: z.object(schemas.listTeams),
  }, async ({ scope }) => respond(() => listTeams(scope), 'Error listing Reports and Timesheets teams'));

  tools.registerTool('reportstimesheets_listTimesheetApprovals', {
    description: `List the timesheets your reportees submitted in Reports and Timesheets for the ${context.instanceType}: those waiting for your approval, as their approver or a backup, or those already approved or rejected. Each has its submitter, period, status, total and approver; the time on it is left out. ${PEOPLE}`,
    inputSchema: z.object(schemas.listTimesheetApprovals),
  }, async ({ state }) => respond(() => listTimesheetApprovals(state), 'Error listing Reports and Timesheets timesheet approvals'));
}
