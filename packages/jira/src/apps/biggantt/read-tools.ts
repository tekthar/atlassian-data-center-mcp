import { z } from 'zod';
import { formatToolResponse, respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import { bigGantt, getBoxSchedule, getScheduledBetween } from './operations.js';
import { bigGanttToolSchemas as schemas } from './schemas.js';

function registerBoxTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('biggantt_getBoxHierarchy', {
    description: `Get BigGantt's box hierarchy in the ${context.instanceType}: its portfolios, programs, projects and iterations as a tree, each with its id, type, status, dates and leader. Archived boxes are left out unless asked for.`,
    inputSchema: z.object(schemas.getBoxHierarchy),
  }, async ({ includeArchived }) => respond(() => bigGantt.getBoxHierarchy(includeArchived ?? false), 'Error fetching the BigGantt box hierarchy'));

  tools.registerTool('biggantt_getBox', {
    description: `Get one BigGantt box from the ${context.instanceType} by id: its name, type, status, start and end dates, leader and description.`,
    inputSchema: z.object(schemas.getBox),
  }, async ({ boxId }) => respond(() => bigGantt.getBox(boxId), 'Error fetching BigGantt box'));

  tools.registerTool('biggantt_getBoxSchedule', {
    description: `List the Jira issues a BigGantt box plans in the ${context.instanceType}, a page at a time, with their Gantt schedule: each issue's Key, Summary, Start Date and End Date, or the fields named, such as whether it is overdue or how far it moved from the baseline, and its sub-tasks' task ids. total counts them all.`,
    inputSchema: z.object(schemas.getBoxSchedule),
  }, async (page) => respond(() => getBoxSchedule(page, context.getPageSize()), 'Error listing the schedule of the BigGantt box'));
}

function registerScheduleTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('biggantt_getIssuesScheduledBetween', {
    description: `Find the Jira issues BigGantt schedules in a date range in the ${context.instanceType}, across all boxes, by their Start Date and End Date, a page at a time: each issue's Key, Summary, Start Date and End Date, or the fields named. total counts them all.`,
    inputSchema: z.object(schemas.getIssuesScheduledBetween),
  }, async (page) => {
    if (page.endDate < page.startDate) return formatToolResponse({ success: false, error: 'endDate is before startDate.' });
    return respond(() => getScheduledBetween(page, context.getPageSize()), 'Error finding the issues BigGantt schedules');
  });

  tools.registerTool('biggantt_getIssueFields', {
    description: `Get a Jira issue's BigGantt fields in the ${context.instanceType}, such as its Start Date, End Date, whether it is overdue and how far it moved from the baseline. Name the fields to read only those; biggantt_getAvailableFields lists them.`,
    inputSchema: z.object(schemas.getIssueFields),
  }, async ({ issueKey, fieldNames }) => respond(() => bigGantt.getIssueFields(issueKey, fieldNames), 'Error fetching BigGantt issue fields'));

  tools.registerTool('biggantt_getAvailableFields', {
    description: `List the fields BigGantt keeps for Jira issues in the ${context.instanceType}, such as Start Date, End Date, Overdue (End Date) and Baseline End Date Discrepancy, with their names and types.`,
    inputSchema: z.object(schemas.getAvailableFields),
  }, async () => respond(() => bigGantt.getAvailableFields(), 'Error fetching BigGantt issue fields'));
}

export function registerBigGanttReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerBoxTools(tools, context);
  registerScheduleTools(tools, context);
}
