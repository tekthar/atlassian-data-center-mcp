import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getIssuePlan, getPlannedWork, getTaskNotes } from './plan-operations.js';
import { resourcePlanningToolSchemas as schemas } from './schemas.js';
import { getCapacityProfiles, getHolidayCalendars, getTeams, getTimeOff } from './team-operations.js';

const APP = 'DevSamurai\'s Resource Planning (Project Management, Resource Planning & Gantt Chart for Jira)';

function registerPlanTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('resourceplanning_getPlannedWork', {
    description: `Read the work planned in ${APP} in the ${context.instanceType}, soonest first: each task's issue and project, who it is planned for (a Jira username, or a generic resource), its start and end days, the hours planned and any recurrence. Name projects, people or issues, and optionally a range of days. Only projects you may browse are read. Open one issue's plan and its history with resourceplanning_getIssuePlan.`,
    inputSchema: z.object(schemas.getPlannedWork),
  }, async (args) => respond(() => getPlannedWork(args), 'Error reading planned work'));

  tools.registerTool('resourceplanning_getIssuePlan', {
    description: `Read how an issue is planned in ${APP} in the ${context.instanceType}: its tasks, each with who, when and how many hours, and the latest changes to its plan, newest first, with who made them. Needs permission to browse the issue.`,
    inputSchema: z.object(schemas.getIssuePlan),
  }, async ({ issueKey, maxHistory }) => respond(() => getIssuePlan(issueKey, maxHistory), 'Error reading the issue\'s plan'));

  tools.registerTool('resourceplanning_getTaskNotes', {
    description: `Read the notes on a planned task in ${APP} in the ${context.instanceType}, with who wrote each and when. Needs permission to schedule, assign or edit the task's issue.`,
    inputSchema: z.object(schemas.getTaskNotes),
  }, async ({ taskId }) => respond(() => getTaskNotes(taskId), 'Error reading task notes'));
}

function registerTeamTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('resourceplanning_getTeams', {
    description: `List the teams in ${APP} in the ${context.instanceType}, or read one: its name, owner, members by Jira username, capacity, and the ids of its holiday calendar and capacity profile.`,
    inputSchema: z.object(schemas.getTeams),
  }, async (args) => respond(() => getTeams(args), 'Error reading teams'));

  tools.registerTool('resourceplanning_getTimeOff', {
    description: `Read the time off recorded in ${APP} in the ${context.instanceType} between two days, everyone's or one person's: each entry's person, day, hours and leave type. The notes people add to their time off are left out.`,
    inputSchema: z.object(schemas.getTimeOff),
  }, async ({ from, to, username }) => respond(() => getTimeOff(from, to, username), 'Error reading time off'));

  tools.registerTool('resourceplanning_getHolidayCalendars', {
    description: `List the holiday calendars in ${APP} in the ${context.instanceType}: each one's holidays (whole or half days, and whether they repeat every year), whether it is the default, and the people and teams it applies to.`,
    inputSchema: z.object(schemas.getHolidayCalendars),
  }, async () => respond(() => getHolidayCalendars(), 'Error reading holiday calendars'));

  tools.registerTool('resourceplanning_getCapacityProfiles', {
    description: `List the capacity profiles in ${APP} in the ${context.instanceType}: the hours each weekday a person or team can work, whether it is the default, and the people and teams it applies to.`,
    inputSchema: z.object(schemas.getCapacityProfiles),
  }, async () => respond(() => getCapacityProfiles(), 'Error reading capacity profiles'));
}

export function registerResourcePlanningReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerPlanTools(tools, context);
  registerTeamTools(tools, context);
}
