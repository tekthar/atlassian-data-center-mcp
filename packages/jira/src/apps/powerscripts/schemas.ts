import { z } from 'zod';

export const DEFAULT_PAGE = 50;
export const MAX_PAGE = 200;

const startAt = (what: string) => z.number().int().min(0).optional()
  .describe(`How many ${what} to skip, for the next page`);
const maxResults = (what: string) => z.number().int().min(1).max(MAX_PAGE).optional()
  .describe(`How many ${what} to return, up to ${MAX_PAGE}; ${DEFAULT_PAGE} by default`);

// Only compared with what the app answers, never sent to it.
const script = z.string().trim().min(1).max(4096).optional()
  .describe('Only those whose script path contains this, such as a file name or a directory');
const projectKey = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'A Jira project key such as PROJ');

export const powerScriptsToolSchemas = {
  getOverview: {},
  listListeners: {
    event: z.string().trim().min(1).max(255).optional()
      .describe('Only listeners on an event whose name contains this, such as Issue Created'),
    script,
    startAt: startAt('listeners'),
    maxResults: maxResults('listeners'),
  },
  listScheduledJobs: {
    jobId: z.number().int().min(0).optional()
      .describe('One job, by the id this tool lists, with its cron expression or interval; leave out to list them'),
    script,
    startAt: startAt('jobs'),
    maxResults: maxResults('jobs'),
  },
  listIssuePanels: {
    projectKey: projectKey.optional().describe('Only the panels shown in this project, by key'),
    script,
    startAt: startAt('panels'),
    maxResults: maxResults('panels'),
  },
  listLiveFields: {
    projectKey: projectKey.optional()
      .describe('Only the Live Fields that apply in this project, by key, including those that apply everywhere'),
    script,
    startAt: startAt('Live Fields'),
    maxResults: maxResults('Live Fields'),
  },
  getWorkflowScripts: {
    projectKey: projectKey.describe('The project, by key'),
    issueType: z.string().trim().min(1).max(255)
      .describe('The issue type whose workflow to read, by name (Bug) or id, as the project has it'),
    draft: z.boolean().optional().describe('Read the workflow\'s draft instead of the workflow itself'),
    transition: z.string().trim().min(1).max(255).optional()
      .describe('Only the transitions whose name contains this'),
  },
};
