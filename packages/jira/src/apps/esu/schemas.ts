import { z } from 'zod';

const issueKey = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'A Jira issue key such as PROJ-12');

export const DEFAULT_ISSUES = 50;
export const MAX_ISSUES = 200;

export const esuToolSchemas = {
  getSumUp: {
    issueKey: issueKey.describe('The issue whose hierarchy to sum up, such as an epic, e.g. PROJ-12'),
  },
  listHierarchy: {
    issueKey: issueKey.describe('The issue whose hierarchy to list, such as an epic, e.g. PROJ-12'),
    startAt: z.number().int().min(0).optional().describe('How many issues to skip, for the next page'),
    maxResults: z.number().int().min(1).max(MAX_ISSUES).optional()
      .describe(`How many issues to return, up to ${MAX_ISSUES}; ${DEFAULT_ISSUES} by default`),
  },
};
