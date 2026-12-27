import { z } from 'zod';

export const MAX_MENTIONS = 100;
export const DEFAULT_MENTIONS = 25;

const issueKey = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*-\d{1,18}$/, 'A Jira issue key such as PROJ-12')
  .describe('The issue, e.g. PROJ-12');

export const slackToolSchemas = {
  getIssueMentions: {
    issueKey,
    limit: z.number().int().min(1).max(MAX_MENTIONS).optional()
      .describe(`The newest messages to give (default ${DEFAULT_MENTIONS}, up to ${MAX_MENTIONS})`),
  },
  getIssueChannel: { issueKey },
  listWorkspaces: {},
};
