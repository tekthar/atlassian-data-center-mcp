import { z } from 'zod';

/** Smart Checklists answers at most 50 assigned items' issues a page. */
export const MAX_ASSIGNED_PER_PAGE = 50;
export const MAX_HISTORY = 200;

const issueKey = z.string().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'Expected a Jira issue key such as PROJ-12').describe('The issue, e.g. PROJ-12');
const projectKey = z.string().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'Expected a Jira project key such as PROJ');
const page = z.number().int().min(1).optional().describe('Page, from 1 (default 1)');

export const smartChecklistToolSchemas = {
  getChecklists: { issueKey },
  getHistory: {
    issueKey,
    limit: z.number().int().min(1).max(MAX_HISTORY).optional().describe(`Most changes to give, newest first (default 50, up to ${MAX_HISTORY})`),
  },
  getAssignedItems: {
    username: z.string().trim().min(1).max(255).optional().describe('Whose items, by Jira username (default: you)'),
    projectKeys: z.array(projectKey).max(20).optional().describe('Only issues in these projects, e.g. ["PROJ"]'),
    page,
    perPage: z.number().int().min(1).max(MAX_ASSIGNED_PER_PAGE).optional()
      .describe(`Issues a page (default 20, up to ${MAX_ASSIGNED_PER_PAGE})`),
  },
  getStatuses: {
    issueKey: issueKey.optional().describe('The statuses an issue\'s items can take, e.g. PROJ-12'),
    projectKey: projectKey.optional().describe('Or the statuses a project\'s items can take, e.g. PROJ'),
  },
  getTemplates: {
    projectKey: projectKey.describe('The project, e.g. PROJ'),
    scope: z.enum(['project', 'global']).optional()
      .describe('project: the project\'s own templates (default); global: the templates shared with every project'),
    page,
  },
};
