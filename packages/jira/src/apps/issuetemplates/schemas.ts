import { z } from 'zod';

export const MAX_OPTIONS_PER_PAGE = 100;

export const GROUPINGS = { category: 'CATEGORY', project: 'PROJECT', issueType: 'ISSUE_TYPE' } as const;
export const STATUSES = { enabled: 'ENABLED', disabled: 'DISABLED', emptyRequiredFields: 'EMPTY_REQUIRED_FIELDS' } as const;

const issueKey = z.string().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'Expected a Jira issue key such as PROJ-12');
const projectKey = z.string().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'Expected a Jira project key such as PROJ');
const status = (where: string) => z.enum(Object.keys(STATUSES) as [keyof typeof STATUSES]).optional()
  .describe(`Only templates in this state ${where}: enabled, disabled, or emptyRequiredFields (missing a required field)`);

export const issueTemplatesToolSchemas = {
  getTemplates: {
    groupBy: z.enum(Object.keys(GROUPINGS) as [keyof typeof GROUPINGS]).optional()
      .describe('Group the templates by category (default), project or issueType'),
    jiraStatus: status('for Jira'),
    portalStatus: status('on the customer portal'),
    subTasks: z.boolean().optional().describe('Include sub-task templates (default false)'),
  },
  getAvailableTemplates: {
    projectKey: projectKey.optional().describe('The project the issue would be created in, e.g. PROJ'),
    issueTypeId: z.string().regex(/^\d+$/, 'Expected a numeric issue type id').optional()
      .describe('The issue type id, from jira_getProjectIssueTypes; needs projectKey'),
    issueKey: issueKey.optional().describe('Or an existing issue, for the templates offered on it, e.g. PROJ-12'),
    search: z.string().trim().min(1).max(200).optional().describe('Only templates whose name contains this text'),
    page: z.number().int().min(1).optional().describe('Page, from 1 (default 1)'),
    perPage: z.number().int().min(1).max(MAX_OPTIONS_PER_PAGE).optional()
      .describe(`Templates a page (default 50, up to ${MAX_OPTIONS_PER_PAGE})`),
  },
  getDefaultTemplates: {
    projectKey: projectKey.describe('The project, e.g. PROJ'),
  },
  getCategories: {
    category: z.string().trim().min(1).max(255).optional().describe('List this category\'s templates instead, by its name'),
  },
};
