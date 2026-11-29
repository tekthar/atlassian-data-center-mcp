import { z } from 'zod';
import { invalidInput, respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import * as plans from './plan-operations.js';
import { roadmapsToolSchemas as schemas } from './schemas.js';
import * as teams from './team-operations.js';

const TEAM_PERMISSION = 'Needs the Advanced Roadmaps shared team management permission.';

function registerTeamTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('roadmaps_getTeams', {
    description: `Find Advanced Roadmaps teams (the shared teams of Plans in Jira Software) in the ${context.instanceType}, by name or a page at a time: each team's id and name. An issue's Team field holds one of these ids, which tells which team owns the issue. ${TEAM_PERMISSION}`,
    inputSchema: z.object(schemas.getTeams),
  }, async (query) => respond(() => teams.getTeams(query), 'Error fetching Advanced Roadmaps teams'));

  tools.registerTool('roadmaps_getTeam', {
    description: `Get an Advanced Roadmaps team and its members in the ${context.instanceType}: each member's name, Jira username, weekly hours, when they joined or left, and periods with other availability, and the current members' weekly hours together, to tell whether the team is over capacity. ${TEAM_PERMISSION}`,
    inputSchema: z.object(schemas.getTeam),
  }, async ({ teamId }) => respond(() => teams.getTeam(teamId), 'Error fetching Advanced Roadmaps team'));

  tools.registerTool('roadmaps_getPerson', {
    description: `Get a person's absences (time off) and team memberships from Advanced Roadmaps in the ${context.instanceType}: each team with their weekly hours and availability there, and when they are available from and until. Yours by default, or by person id, Jira username or user key. ${TEAM_PERMISSION}`,
    inputSchema: z.object(schemas.getPerson),
  }, async ({ personId, user }) => {
    if (personId !== undefined && user) return invalidInput('Give personId or user, not both.');
    return respond(() => teams.getPerson({ personId, user }), 'Error fetching Advanced Roadmaps person');
  });
}

export function registerRoadmapsReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerTeamTools(tools, context);
  tools.registerTool('roadmaps_getPlans', {
    description: `Find Advanced Roadmaps plans (Plans in Jira Software) in the ${context.instanceType}, by name or a page at a time: each plan's id, name, estimation unit and time zone.`,
    inputSchema: z.object(schemas.getPlans),
  }, async (query) => respond(() => plans.getPlans(query), 'Error fetching Advanced Roadmaps plans'));

  tools.registerTool('roadmaps_getPlan', {
    description: `Get what's in an Advanced Roadmaps plan in the ${context.instanceType}: the projects, boards and filters its issues come from, how many teams it has, the releases it leaves out, its working and non-working days, and its scheduling defaults such as hours per day, team weekly capacity and velocity.`,
    inputSchema: z.object(schemas.getPlan),
  }, async ({ planId }) => respond(() => plans.getPlan(planId), 'Error fetching Advanced Roadmaps plan'));

  tools.registerTool('roadmaps_getHierarchy', {
    description: `Get the issue hierarchy Advanced Roadmaps uses in the ${context.instanceType}, from the top: the levels above epics, such as initiatives and themes, then epics, stories and sub-tasks, each with its issue types.`,
    inputSchema: z.object(schemas.getHierarchy),
  }, async () => respond(() => plans.getHierarchy(), 'Error fetching the Advanced Roadmaps hierarchy'));
}
