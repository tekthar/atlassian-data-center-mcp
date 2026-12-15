import { z } from 'zod';

const day = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'A date such as 2026-12-01');
const names = (what: string) => z.array(z.string().trim().min(1)).min(1).max(20).optional().describe(what);

export const DEFAULT_WORKLOGS = 25;
export const MAX_WORKLOGS = 50;

export const timetrackerToolSchemas = {
  findWorklogs: {
    from: day.describe('The first day of work to include, such as 2026-12-01'),
    to: day.describe('The last day of work to include, such as 2026-12-31'),
    users: names('Only work logged by these people, by username'),
    groups: names('Only work logged by members of these Jira groups'),
    projectKeys: names('Only work on issues in these projects, such as PROJ'),
    issueKeys: names('Only work on these issues, such as PROJ-12'),
    startAt: z.number().int().min(0).optional().describe('How many worklogs to skip, for the next page'),
    maxResults: z.number().int().min(1).max(MAX_WORKLOGS).optional()
      .describe(`How many worklogs to return, up to ${MAX_WORKLOGS}; ${DEFAULT_WORKLOGS} by default`),
  },
  getWorklog: {
    worklogId: z.number().int().min(1).describe('The worklog, by id, from timetracker_findWorklogs or Jira'),
  },
  getWorklogAttributes: {
    query: z.string().trim().min(1).optional().describe('Only the attributes whose names match this, ignoring case, as the app\'s picker searches'),
  },
};
