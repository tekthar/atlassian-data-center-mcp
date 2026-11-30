import { z } from 'zod';
import { formatToolResponse, respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import { chartChoiceProblem } from './chart.js';
import { getDependencies, getSchedule } from './schedule-operations.js';
import { wbsGanttToolSchemas as schemas, type ChartChoice } from './schemas.js';
import { getCalendar, getLinkSettings } from './settings-operations.js';

const refuse = (error: string) => formatToolResponse({ success: false, error });

/** Runs the operation once exactly one chart is named. */
const forChart = <T extends ChartChoice>(operation: (args: T) => Promise<unknown>, errorPrefix: string) => async (args: T) => {
  const problem = chartChoiceProblem(args);
  return problem ? refuse(problem) : respond(() => operation(args), errorPrefix);
};

function registerScheduleTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('wbsgantt_getSchedule', {
    description: `Read a WBS Gantt-Chart for Jira chart in the ${context.instanceType}: its work breakdown structure for a project, saved filter, WBS Gantt board or your own issues, each row with its level, start and end, baseline start and end, progress, status, assignee, milestone, scheduling mode, WBS Gantt's alert (late or not started on time) and predecessors. Optionally only the rows with an alert, the milestones or the unresolved issues.`,
    inputSchema: z.object(schemas.getSchedule),
  }, forChart(getSchedule, 'Error reading WBS Gantt-Chart schedule'));

  tools.registerTool('wbsgantt_getDependencies', {
    description: `Find what a Jira issue depends on and what depends on it in a WBS Gantt-Chart for Jira chart in the ${context.instanceType}: its predecessors and successors, each with its dates, the kind of dependency (finish-to-start and so on) and the lag.`,
    inputSchema: z.object(schemas.getDependencies),
  }, forChart(getDependencies, 'Error reading WBS Gantt-Chart dependencies'));
}

export function registerWbsGanttReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerScheduleTools(tools, context);

  tools.registerTool('wbsgantt_getCalendar', {
    description: `Read the working calendar WBS Gantt-Chart for Jira schedules a project with in the ${context.instanceType}, or its default calendar: the weekend, each weekday's working hours, and holidays and other dates that are or aren't worked.`,
    inputSchema: z.object(schemas.getCalendar),
  }, async ({ projectKey }) => respond(() => getCalendar(projectKey), 'Error reading WBS Gantt-Chart calendar'));

  tools.registerTool('wbsgantt_getLinkSettings', {
    description: `List which Jira issue link types a WBS Gantt-Chart for Jira chart in the ${context.instanceType} reads as its parent-child hierarchy and as finish-to-start, start-to-start, finish-to-finish and start-to-finish dependencies, so the chart's structure can be followed with Jira's own issue links.`,
    inputSchema: z.object(schemas.getLinkSettings),
  }, forChart(getLinkSettings, 'Error reading WBS Gantt-Chart link settings'));
}
