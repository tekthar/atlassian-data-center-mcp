import { z } from 'zod';

const projectKey = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'A project key such as QA');

export const DEFAULT_SESSIONS = 25;
/** The app returns at most 50 sessions a page. */
export const MAX_SESSIONS = 50;
export const DEFAULT_NOTES = 50;
export const MAX_NOTES = 200;

export const SESSION_STATUSES = ['CREATED', 'STARTED', 'PAUSED', 'COMPLETED', 'INCOMPLETE'] as const;
export const SESSION_SORTS = ['created', 'status', 'name', 'project', 'assignee', 'shared'] as const;

export const captureToolSchemas = {
  findSessions: {
    projectKeys: z.array(projectKey).max(20).optional().describe('Only the sessions in these projects, such as ["QA"]'),
    assignees: z.array(z.string().trim().min(1)).max(20).optional()
      .describe('Only the sessions assigned to these people, by username'),
    statuses: z.array(z.enum(SESSION_STATUSES)).max(5).optional()
      .describe('Only the sessions in these states; INCOMPLETE stands for CREATED, STARTED and PAUSED'),
    search: z.string().trim().min(1).max(255).optional().describe('Only the sessions whose name matches this text'),
    sortBy: z.enum(SESSION_SORTS).optional().describe('What to sort by; created by default'),
    order: z.enum(['asc', 'desc']).optional().describe('desc, the default, puts the newest or last first'),
    startAt: z.number().int().min(0).optional().describe('How many sessions to skip, for the next page'),
    maxResults: z.number().int().min(1).max(MAX_SESSIONS).optional()
      .describe(`How many sessions to return, up to ${MAX_SESSIONS}; ${DEFAULT_SESSIONS} by default`),
  },
  getSession: {
    sessionId: z.number().int().min(1).describe('The test session, by id, from capture_findSessions'),
    notesStartAt: z.number().int().min(0).optional().describe('How many notes to skip, for the next page of notes'),
    maxNotes: z.number().int().min(1).max(MAX_NOTES).optional()
      .describe(`How many notes to return, up to ${MAX_NOTES}; ${DEFAULT_NOTES} by default`),
  },
};
