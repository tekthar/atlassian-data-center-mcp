import { z } from 'zod';

export const MAX_SCHEDULED_ISSUES = 500;
export const MAX_RUNS = 500;

const projectKey = z.string().trim().max(255).regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'Expected a Jira project key such as PROJ');
const scheduledIssueId = z.number().int().positive();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected a day as YYYY-MM-DD');
const maxResults = (fallback: number, max: number) =>
  z.number().int().min(1).max(max).optional().describe(`How many to give (default ${fallback}, up to ${max})`);

export const theSchedulerToolSchemas = {
  getProjects: {},
  getScheduledIssues: {
    projectKey: projectKey.optional()
      .describe('The project, e.g. PROJ. Leave it out to list every project\'s scheduled issues, which only Jira administrators may do'),
    startAt: z.number().int().min(0).optional().describe('How many to skip, for the next page (default 0)'),
    maxResults: maxResults(50, MAX_SCHEDULED_ISSUES),
  },
  getScheduledIssue: {
    scheduledIssueId: scheduledIssueId.describe('The scheduled issue\'s id, from thescheduler_getScheduledIssues'),
  },
  getUpcomingRuns: {
    projectKey: projectKey.optional()
      .describe('Only this project, e.g. PROJ. Leave both this and scheduledIssueId out for every project you may browse scheduled issues in'),
    scheduledIssueId: scheduledIssueId.optional().describe('Only this scheduled issue, by its id; takes precedence over projectKey'),
    until: day.optional().describe('Runs up to the end of this day (YYYY-MM-DD, in your Jira time zone) instead of the next few'),
    maxResults: maxResults(20, MAX_RUNS),
  },
  getRunHistory: {
    projectKey: projectKey.optional()
      .describe('Only this project, e.g. PROJ. Leave both this and scheduledIssueId out for every project, which only Jira administrators may do'),
    scheduledIssueId: scheduledIssueId.optional().describe('Only this scheduled issue, by its id; takes precedence over projectKey'),
    since: day.optional().describe('Runs from the start of this day (YYYY-MM-DD) on, instead of the latest few'),
    failedOnly: z.boolean().optional().describe('Only runs that failed or were left incomplete (default false)'),
    maxResults: maxResults(20, MAX_RUNS),
  },
};
