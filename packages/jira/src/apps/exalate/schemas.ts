import { z } from 'zod';

export const MAX_PAGE = 100;
export const QUEUE_DIRECTIONS = ['outgoing', 'incoming', 'both'] as const;

const issueKey = z.string().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'Expected a Jira issue key such as PROJ-12');
const offset = z.number().int().min(0).optional().describe('How many to skip, for the next page (default 0)');
const limit = z.number().int().min(1).max(MAX_PAGE).optional().describe(`How many to give (default 25, up to ${MAX_PAGE})`);
const connectionId = z.number().int().positive().optional().describe('Only this connection, by its id from exalate_getConnections');

/** Filters Exalate's errors and sync queue routes take: offset, limit, connectionId, localIssueKey, remoteIssueKey. */
const syncFilters = {
  connectionId,
  issueKey: issueKey.optional().describe('Only this local issue, e.g. PROJ-12'),
  remoteIssueKey: z.string().trim().min(1).max(255).optional().describe('Only this issue on the other side, by its key there'),
  offset,
  limit,
};

export const exalateToolSchemas = {
  getConnections: { offset, limit },
  getErrors: syncFilters,
  getError: {
    errorId: z.number().int().positive().describe('The error, by its id from exalate_getErrors'),
    withStackTrace: z.boolean().optional().describe('Also give the stack trace, cut at 4,000 characters (default false)'),
  },
  getSyncQueue: {
    direction: z.enum(QUEUE_DIRECTIONS).optional()
      .describe('outgoing: changes here waiting to be sent; incoming: changes from the other side waiting to be applied; both (default)'),
    ...syncFilters,
  },
  getIssueSyncStatus: { issueKey: issueKey.describe('The issue, e.g. PROJ-12') },
  getTriggers: {
    connectionId,
    status: z.enum(['active', 'inactive']).optional().describe('Only active or only inactive triggers'),
  },
};
