import { z } from 'zod';

const projectKey = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'A project key such as SUP');

export const DEFAULT_TEMPLATES = 50;
export const MAX_TEMPLATES = 200;

/** A template as cannedresponses_listTemplates names it: its scope, the project for a project's, and its id. */
export const TEMPLATE_REF = /^(?:USER|GENERAL|PROJECT:[A-Z][A-Z0-9_]*):\d{1,18}$/;

export const cannedResponsesToolSchemas = {
  listTemplates: {
    projectKey: projectKey.optional()
      .describe('Also list the templates kept for this project, and the global ones as offered there, e.g. "SUP"'),
    search: z.string().trim().min(1).max(255).optional().describe('Only the templates whose name contains this text'),
    startAt: z.number().int().min(0).optional().describe('How many templates to skip, for the next page'),
    maxResults: z.number().int().min(1).max(MAX_TEMPLATES).optional()
      .describe(`How many templates to return, up to ${MAX_TEMPLATES}; ${DEFAULT_TEMPLATES} by default`),
  },
  getTemplate: {
    template: z.string().trim()
      .regex(TEMPLATE_REF, 'A template as cannedresponses_listTemplates names it, such as "PROJECT:SUP:12"')
      .describe('The template as cannedresponses_listTemplates names it: "USER:4", "GENERAL:7" or "PROJECT:SUP:12"'),
    projectKey: projectKey.optional()
      .describe('The project it is offered in. Needed for a global template, which the app shows only in a project'),
  },
};
