import { z } from 'zod';

/** How many files of a check-in a read names; the rest are counted. */
export const LISTED_FILES = 20;
/** How many check-ins a read gives when the caller doesn't say. */
export const DEFAULT_CHECKINS = 25;
/** The most check-ins a read gives. */
export const MAX_CHECKINS = 100;

const limit = z.number().int().min(1).max(MAX_CHECKINS).optional()
  .describe(`How many check-ins to give, newest first, up to ${MAX_CHECKINS} (default ${DEFAULT_CHECKINS})`);

export const tfs4jiraToolSchemas = {
  getIssueCheckins: {
    issueKey: z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'A Jira issue key such as WEB-12')
      .describe('The issue, by key, e.g. "WEB-12"'),
    includeSubtasks: z.boolean().optional()
      .describe('Also the check-ins of the issue\'s sub-tasks (default false)'),
    limit,
  },
  listProjectCheckins: {
    projectKey: z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'A Jira project key such as WEB')
      .describe('The project, by key, e.g. "WEB"'),
    limit,
  },
  getSynchronizerSetup: {},
};
