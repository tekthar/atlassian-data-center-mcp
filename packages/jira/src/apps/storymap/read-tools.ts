import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { listMilestones, listNotes, listPersonas } from './board-operations.js';
import { listGoalIssues, listGoals } from './operations.js';
import { storyMapToolSchemas as schemas } from './schemas.js';

export function registerStoryMapReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('storymap_listGoals', {
    description: `List the goals on a project's Agile User Story Map in the ${context.instanceType}, a project you may browse, in the order the map shows them: each goal's id, summary, description as plain text, status, labels, start and end dates, lead and related members by display name, the ids of its personas, and its linked issue when Jira shows it to you; linkedIssuesHidden counts linked issues it doesn't. Use storymap_listGoalIssues for the issues on a goal. Opening the list can save new ranks for goals that share one, as the app's own story map does when it opens; nothing else changes.`,
    inputSchema: z.object(schemas.listGoals),
  }, async (args) => respond(() => listGoals(args), 'Error listing story map goals'));

  tools.registerTool('storymap_listGoalIssues', {
    description: `List the issues placed on a story map goal in the ${context.instanceType}, with their summary, type and status: the epics and stories the map shows in the goal's column, found with Jira's search as you, so only issues you may see are named. The goal must be in a project you may browse; give its id as storymap_listGoals gives it.`,
    inputSchema: z.object(schemas.listGoalIssues),
  }, async (args) => respond(() => listGoalIssues(args), 'Error listing a story map goal\'s issues'));

  tools.registerTool('storymap_listPersonas', {
    description: `List the personas on a project's Agile User Story Map in the ${context.instanceType}, a project you may browse: each one's id, name and template, its properties, and the text of its text, paragraph and tag modules. The shared personas the app offers on every story map are marked shared; personasLeftOut counts those kept for portfolio boards or other projects. Images and avatars are left out. Opening the list can move a persona the app has tied to a portfolio board off the project, as its own story map does; nothing else changes.`,
    inputSchema: z.object(schemas.listPersonas),
  }, async (args) => respond(() => listPersonas(args), 'Error listing story map personas'));

  tools.registerTool('storymap_listMilestones', {
    description: `List the milestones on a project's Agile User Story Map in the ${context.instanceType}, a project you may browse: each one's id, name and start and end dates.`,
    inputSchema: z.object(schemas.listMilestones),
  }, async (args) => respond(() => listMilestones(args), 'Error listing story map milestones'));

  tools.registerTool('storymap_listNotes', {
    description: `List the notes left on a project's Agile User Story Map in the ${context.instanceType}, a project you may browse, and the replies to them: each note's id, the note it replies to, its text as plain text, its author by display name, and when it was written and last changed.`,
    inputSchema: z.object(schemas.listNotes),
  }, async (args) => respond(() => listNotes(args), 'Error listing story map notes'));
}
