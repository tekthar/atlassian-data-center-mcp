import { z } from 'zod';

export const MAX_GAMES = 100;
export const MAX_GAMES_SCANNED = 25;
export const GAME_STATES = ['active', 'finished'] as const;

const gameId = z.number().int().positive().describe('The game\'s id, from planningpoker_getGames');
const issueKey = z.string().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'Expected a Jira issue key such as PROJ-12');
const day = (what: string) => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected a date such as 2026-11-30').optional().describe(what);

export const planningPokerToolSchemas = {
  getGames: {
    updatedFrom: day('Only games updated on or after this day (yyyy-mm-dd); give updatedTo too'),
    updatedTo: day('Only games updated on or before this day (yyyy-mm-dd); give updatedFrom too'),
    state: z.enum(GAME_STATES).optional().describe('Only active or only finished games'),
    name: z.string().trim().min(1).max(200).optional().describe('Only games whose name contains this text'),
    limit: z.number().int().min(1).max(MAX_GAMES).optional().describe(`Games to list, most recently created first (default 25, up to ${MAX_GAMES})`),
  },
  getGame: { gameId },
  getRounds: {
    gameId,
    issueKey: issueKey.optional().describe('Only the rounds that estimated this issue'),
  },
  findIssueEstimates: {
    issueKey: issueKey.describe('The issue, e.g. PROJ-12'),
    maxGames: z.number().int().min(1).max(MAX_GAMES_SCANNED).optional()
      .describe(`Most recently updated games to look through (default 10, up to ${MAX_GAMES_SCANNED})`),
  },
};
