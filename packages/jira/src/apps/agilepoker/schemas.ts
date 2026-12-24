import { z } from 'zod';

export const MAX_SESSIONS = 200;
export const DEFAULT_SESSIONS = 50;
export const MAX_ROUNDS = 50;
export const DEFAULT_ROUNDS = 10;
export const SESSION_STATES = ['open', 'closed'] as const;

const boardId = z.number().int().positive().describe('The Jira Software board\'s id, as in its URL (rapidView=…)');
const sessionId = z.number().int().positive().describe('The session\'s id, from agilepoker_listSessions');

export const agilePokerToolSchemas = {
  listSessions: {
    boardId,
    state: z.enum(SESSION_STATES).optional().describe('Only open or only closed sessions'),
    limit: z.number().int().min(1).max(MAX_SESSIONS).optional()
      .describe(`Sessions to list, in the app's order (default ${DEFAULT_SESSIONS}, up to ${MAX_SESSIONS})`),
  },
  getSession: { sessionId },
  getRounds: {
    sessionId,
    issueKey: z.string().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'A Jira issue key such as PROJ-12').optional()
      .describe('Only this issue, in the rounds that estimated it'),
    limit: z.number().int().min(1).max(MAX_ROUNDS).optional()
      .describe(`The most recent rounds to read (default ${DEFAULT_ROUNDS}, up to ${MAX_ROUNDS})`),
  },
  getBoardSettings: { boardId },
};
