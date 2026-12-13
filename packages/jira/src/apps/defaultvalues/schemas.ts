import { z } from 'zod';

const projectKey = z.string().trim().min(1).max(255);

export const defaultValuesToolSchemas = {
  getCreateDefaults: {
    projectKey: projectKey.describe('The project the issue is created in, by key such as SUP, or by id'),
    issueTypeId: z.string().trim().regex(/^\d+$/, 'An issue type id such as 10001')
      .describe('The type of issue being created, by id, from jira_getProjectIssueTypes'),
  },
  getSchemes: {
    projectKey: projectKey.optional().describe('Only the scheme that applies to this project, by key or id'),
  },
  getTemplates: {
    query: z.string().trim().max(255).optional().describe('Only templates whose name contains this'),
    templateId: z.number().int().min(1).optional().describe('Only this template, by id, from defaultvalues_getSchemes'),
  },
};
