import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { listMyTimesheetApprovals, listTimesheetApprovalsToReview } from './approval-operations.js';
import { getIssuePlan, listPlannedIssues } from './issue-operations.js';
import { listProjectMilestones } from './milestone-operations.js';
import {
  DEFAULT_ISSUES, MAX_APPROVALS, MAX_MILESTONES, MAX_PARTS, planywayToolSchemas as schemas,
} from './schemas.js';

const PLANNED = 'its planned start and end, the number of days, whether it is planned in whole days, and for a parent the start and end rolled up from its children';
const PROJECT = 'A project you may not browse is answered as not found.';
const APPROVAL = 'each with its period, status (submitted, approved or returned), approved time in seconds, comment, when it was submitted and last changed, and who submitted it and who approves it by display name (submittedByHidden or approverHidden when Jira doesn\'t show you the person)';
const PERIOD = 'Give from and to to see only the approvals overlapping that period, or neither for all.';

export function registerPlanywayReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('planyway_listPlannedIssues', {
    description: `List the issues of a project in the ${context.instanceType} that Planyway has planned dates for (${DEFAULT_ISSUES} at a time unless you say), found with Jira's search as you, optionally only those overlapping from and to: each by key and summary with ${PLANNED}. Planyway may show an issue on Jira's own start and due date fields instead when it is set to; this gives the dates it keeps itself. Use planyway_getIssuePlan for an issue's parts. ${PROJECT} Nothing is changed.`,
    inputSchema: z.object(schemas.listPlannedIssues),
  }, async (args) => respond(() => listPlannedIssues(args), 'Error listing the Planyway planned issues'));

  tools.registerTool('planyway_getIssuePlan', {
    description: `Read how Planyway plans an issue in the ${context.instanceType}: ${PLANNED}; its parts, the pieces of the work planned for one person each, with their dates, planned minutes, whether each is done, and who it is planned for by display name (plannedForHidden when Jira doesn't show you the person); and for an epic, its milestones with their names, dates and whether each is done. At most ${MAX_PARTS} parts and milestones are given; the rest are counted. An issue you may not browse is answered as not found. Nothing is changed.`,
    inputSchema: z.object(schemas.getIssuePlan),
  }, async (args) => respond(() => getIssuePlan(args), 'Error reading the Planyway issue plan'));

  tools.registerTool('planyway_listProjectMilestones', {
    description: `List a project's Planyway milestones in the ${context.instanceType}, in date order: each with its name, date, whether it is a whole day and whether it is done. At most ${MAX_MILESTONES} are given; the rest are counted. ${PROJECT} Nothing is changed.`,
    inputSchema: z.object(schemas.listProjectMilestones),
  }, async (args) => respond(() => listProjectMilestones(args), 'Error listing the Planyway project milestones'));

  tools.registerTool('planyway_listMyTimesheetApprovals', {
    description: `List your own Planyway timesheet approvals in the ${context.instanceType}, the periods of logged time you submitted for approval, ${APPROVAL}. ${PERIOD} At most ${MAX_APPROVALS} are given; the rest are counted. Nothing is changed.`,
    inputSchema: z.object(schemas.listMyTimesheetApprovals),
  }, async (args) => respond(() => listMyTimesheetApprovals(args), 'Error listing your Planyway timesheet approvals'));

  tools.registerTool('planyway_listTimesheetApprovalsToReview', {
    description: `List the Planyway timesheet approvals submitted to you to approve in the ${context.instanceType}, ${APPROVAL}. Those not yet approved are always listed; with a period, approved ones only when they overlap it. ${PERIOD} At most ${MAX_APPROVALS} are given; the rest are counted. Nothing is changed.`,
    inputSchema: z.object(schemas.listTimesheetApprovalsToReview),
  }, async (args) => respond(() => listTimesheetApprovalsToReview(args),
    'Error listing the Planyway timesheet approvals to review'));
}
