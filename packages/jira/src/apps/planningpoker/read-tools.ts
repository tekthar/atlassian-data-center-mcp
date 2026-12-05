import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getGame, getGames } from './game-operations.js';
import { findIssueEstimates, getRounds } from './round-operations.js';
import { planningPokerToolSchemas as schemas } from './schemas.js';

const VISIBLE = 'Only games Planning Poker shows you are read.';

export function registerPlanningPokerReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('planningpoker_getGames', {
    description: `List the Planning Poker estimation games in the ${context.instanceType}: each game's name, state (active or finished), the JQL its issues come from, its admin and its link. Filter by state, name or the days it was updated. Open one with planningpoker_getGame. ${VISIBLE}`,
    inputSchema: z.object(schemas.getGames),
  }, async (args) => respond(() => getGames(args), 'Error listing Planning Poker games'));

  tools.registerTool('planningpoker_getGame', {
    description: `Open a Planning Poker game in the ${context.instanceType}: its description, deck and cards, players, the issues it still has to estimate, and the current round with who has voted. Votes in the current round are shown only once the game has shown the cards. ${VISIBLE}`,
    inputSchema: z.object(schemas.getGame),
  }, async ({ gameId }) => respond(() => getGame(gameId), 'Error reading Planning Poker game'));

  tools.registerTool('planningpoker_getRounds', {
    description: `Read a Planning Poker game's finished rounds in the ${context.instanceType}: for each issue estimated, every player's vote, the estimate the team accepted, and how long the round took. Optionally only one issue's rounds. ${VISIBLE}`,
    inputSchema: z.object(schemas.getRounds),
  }, async ({ gameId, issueKey }) => respond(() => getRounds(gameId, issueKey), 'Error reading Planning Poker rounds'));

  tools.registerTool('planningpoker_findIssueEstimates', {
    description: `Find how a Jira issue was estimated in Planning Poker in the ${context.instanceType}: the games that have it, whether it is still to estimate or in the current round, and its finished rounds with every vote and the accepted estimate. Looks through the most recently updated games, 10 by default. ${VISIBLE}`,
    inputSchema: z.object(schemas.findIssueEstimates),
  }, async ({ issueKey, maxGames }) => respond(() => findIssueEstimates(issueKey, maxGames), 'Error finding Planning Poker estimates'));
}
