import { z } from 'zod';

const numericId = (what: string) => z.string().regex(/^\d+$/, 'Expected a numeric id').describe(what);

export const MAX_REQUEST_TYPES = 50;
export const DEFAULT_REQUEST_TYPES = 10;

export const refinedToolSchemas = {
  getSiteStructure: {
    site: z.string().min(1).optional().describe('Only this site, by its key or name; leave out for every site you may view'),
  },
  findInPortal: {
    requestType: z.string().min(1).optional().describe('Request types matching these words, e.g. "new laptop"'),
    requestTypeId: numericId('One request type, by its id').optional(),
    serviceDeskId: numericId('A service desk, by its id; jira_getServiceDeskForProject finds it from the project key').optional(),
    projectKey: z.string().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'Expected a Jira project key such as IT').optional()
      .describe('A Jira project the portal lists as a project, by key'),
    name: z.string().min(1).optional().describe('Categories, service desks, projects and links whose name contains this text'),
    limit: z.number().int().min(1).max(MAX_REQUEST_TYPES).optional()
      .describe(`Most request types to look up for requestType (1-${MAX_REQUEST_TYPES}, default ${DEFAULT_REQUEST_TYPES})`),
  },
};
