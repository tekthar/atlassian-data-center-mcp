import { z } from 'zod';

/** How many scheduled issues a page gives when the caller doesn't say, and the most it gives. */
export const DEFAULT_ISSUES = 50;
export const MAX_ISSUES = 100;
/** The most Jira versions one read of a roadmap's markers asks Jira about; the rest are counted. */
export const MAX_VERSION_MARKERS = 50;
/** The most boards one read of an issue's bars asks Jira Software about; the rest are counted. */
export const MAX_BOARDS = 20;

const boardId = z.number().int().min(1).max(2147483647)
  .describe('The Jira Software board whose roadmap to read, by id, e.g. 12');

export const easyAgileRoadmapsToolSchemas = {
  getRoadmap: { boardId },
  listScheduledIssues: {
    boardId,
    startAt: z.number().int().min(0).max(100000).optional().describe('How many to skip, for paging (default 0)'),
    maxResults: z.number().int().min(1).max(MAX_ISSUES).optional()
      .describe(`How many issues to look at, up to ${MAX_ISSUES} (default ${DEFAULT_ISSUES})`),
  },
  getIssueSchedule: {
    issueKey: z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'A Jira issue key such as WEB-12')
      .describe('The issue, by key, e.g. "WEB-12"'),
  },
};
