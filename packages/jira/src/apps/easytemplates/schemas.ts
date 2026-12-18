import { z } from 'zod';

export const DEFAULT_PAGE = 25;
export const MAX_PAGE = 100;

const startAt = (what: string) => z.number().int().min(0).optional()
  .describe(`How many ${what} to skip, for the next page`);
const maxResults = (what: string) => z.number().int().min(1).max(MAX_PAGE).optional()
  .describe(`How many ${what} to return, up to ${MAX_PAGE}; ${DEFAULT_PAGE} by default`);

export const easyTemplatesToolSchemas = {
  listTemplates: {
    projectKey: z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'A project key such as HR').optional()
      .describe('Only the templates offered in this project, by key: those open to all projects or kept to it'),
    search: z.string().trim().min(1).max(255).optional().describe('Only the templates whose name contains this'),
    startAt: startAt('templates'),
    maxResults: maxResults('templates'),
  },
  getTemplate: {
    templateId: z.string().trim().min(1).max(200).regex(/^[A-Za-z0-9_.:-]+$/, 'A template id')
      .describe('The template, by the id easytemplates_listTemplates gives'),
    issuesStartAt: startAt('of the template\'s issues'),
    maxIssues: maxResults('of the template\'s issues'),
  },
};
