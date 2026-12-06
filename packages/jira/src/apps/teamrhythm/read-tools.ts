import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getActionItems } from './action-operations.js';
import { getRetroTemplates, getStoryMap } from './board-operations.js';
import { getRetro, getRetros } from './retro-operations.js';
import { teamRhythmToolSchemas as schemas } from './schemas.js';

const VISIBLE = 'Only boards you may view are read.';

export function registerTeamRhythmReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('teamrhythm_getRetros', {
    description: `List a Jira Software board's Easy Agile TeamRhythm retrospectives in the ${context.instanceType}, newest first: each retro's name, status (OPEN or CLOSED), sprint, template, dates and whether it runs a mood survey. Open one with teamrhythm_getRetro. ${VISIBLE}`,
    inputSchema: z.object(schemas.getRetros),
  }, async ({ boardId, maxResults }) => respond(() => getRetros(boardId, maxResults), 'Error listing TeamRhythm retros'));

  tools.registerTool('teamrhythm_getRetro', {
    description: `Open a TeamRhythm retrospective in the ${context.instanceType}: its columns with every card (text, author unless written anonymously, group, vote total, reactions and comments), its action items with assignee, status and linked Jira issue, its participants, and the mood survey added up. TeamRhythm shows only the action items to someone it doesn't count as taking part. People are Jira user keys. ${VISIBLE}`,
    inputSchema: z.object(schemas.getRetro),
  }, async ({ retroId }) => respond(() => getRetro(retroId), 'Error reading TeamRhythm retro'));

  tools.registerTool('teamrhythm_getActionItems', {
    description: `Find the action items a board's TeamRhythm retrospectives raised in the ${context.instanceType}: each item's text, assignee, status (Open or Complete), linked Jira issue and the retro it came from. Looks through the newest retros, 10 by default. A linked item's status can lag its Jira issue until someone opens TeamRhythm's action list, so check the issue too. ${VISIBLE}`,
    inputSchema: z.object(schemas.getActionItems),
  }, async ({ boardId, status, maxRetros }) => respond(() => getActionItems(boardId, status, maxRetros), 'Error reading TeamRhythm action items'));

  tools.registerTool('teamrhythm_getRetroTemplates', {
    description: `List the TeamRhythm retrospective templates a board can use in the ${context.instanceType}, newest first: those saved for the board and those shared across the site (scope board or site), each with who saved it, its columns and action column, and whether it runs a mood survey. TeamRhythm's built-in templates are not listed. ${VISIBLE}`,
    inputSchema: z.object(schemas.getRetroTemplates),
  }, async ({ boardId, page, pageSize }) => respond(() => getRetroTemplates(boardId, page, pageSize), 'Error listing TeamRhythm retro templates'));

  tools.registerTool('teamrhythm_getStoryMap', {
    description: `Read how a board's TeamRhythm story map is set up in the ${context.instanceType}: its saved views with their filters and owners, the issue type and link that form its third level, and the extra fields its cards show. The story map's epics, stories and versions are the board's Jira issues; read them with jira_getBoardIssues. ${VISIBLE}`,
    inputSchema: z.object(schemas.getStoryMap),
  }, async ({ boardId }) => respond(() => getStoryMap(boardId), 'Error reading TeamRhythm story map'));
}
