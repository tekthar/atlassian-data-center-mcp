import { z } from 'zod';

export const MAX_PAIRS = 200;

const projectKey = z.string().trim().max(255).regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'Expected a Jira project key such as PROJ');
const issueKey = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'Expected a Jira issue key such as PROJ-12');
const synchronizationKey = z.string().trim().max(255).regex(/^[A-Za-z0-9_.-]+$/, 'Expected a synchronization key such as INT-16')
  .describe('The synchronization\'s key, such as INT-16, from backbone_getSynchronizations');

export const backboneToolSchemas = {
  getSynchronizations: {
    projectKey: projectKey.optional()
      .describe('Only the synchronizations of this project, e.g. PROJ. Leave it out to list them all, which only Jira administrators may do'),
  },
  getSynchronization: { synchronizationKey },
  getConflicts: { synchronizationKey },
  getIssueSync: { issueKey: issueKey.describe('The issue, e.g. PROJ-12') },
  getSyncedIssues: {
    synchronizationKey,
    projectKey: projectKey.optional()
      .describe('Which side\'s issues to list, by its project, when both projects are on this Jira (default: this Jira\'s side)'),
    remoteIssueKey: issueKey.optional().describe('Only the pair with this issue on the other side, e.g. OTHER-7'),
    startAt: z.number().int().min(0).optional().describe('How many pairs to skip, for the next page (default 0)'),
    maxResults: z.number().int().min(1).max(MAX_PAIRS).optional().describe(`How many pairs to give (default 50, up to ${MAX_PAIRS})`),
  },
};
