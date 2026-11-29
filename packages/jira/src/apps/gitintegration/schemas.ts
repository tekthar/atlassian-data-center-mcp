import { z } from 'zod';

export const MAX_COMMITS = 100;

const issueKey = z.string().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'Expected a Jira issue key such as PROJ-12').describe('The issue, e.g. PROJ-12');
const offset = z.number().int().min(0).optional().describe('How many to skip, for the next page (default 0)');

export const gitIntegrationToolSchemas = {
  getIssueCommits: {
    issueKey,
    withFiles: z.boolean().optional().describe('Also list each commit\'s changed files with lines added and deleted (default false)'),
    offset,
    limit: z.number().int().min(1).max(MAX_COMMITS).optional().describe(`Commits per page (default 20, up to ${MAX_COMMITS})`),
  },
  getIssueBranches: { issueKey },
  getIssuePullRequests: { issueKey },
  getIssueBuilds: { issueKey },
  getIssueDeployments: { issueKey },
  getCommit: {
    repositoryId: z.number().int().positive().describe('The repository id, from gitintegration_getIssueCommits or gitintegration_getRepositories'),
    revision: z.string().regex(/^[0-9a-fA-F]{4,64}$/, 'Expected a commit hash').describe('The commit hash'),
    withFiles: z.boolean().optional().describe('List its changed files with lines added and deleted (default true)'),
    fileOffset: z.number().int().min(0).optional().describe('Files to skip, for the next page (default 0)'),
    fileLimit: z.number().int().min(1).max(200).optional().describe('Files per page (default 50, up to 200)'),
  },
  getRepositoryBranches: {
    repositoryId: z.number().int().positive().describe('The repository id, from gitintegration_getRepositories'),
    contains: z.string().min(1).optional().describe('Only branches and tags whose name contains this, in any case'),
    limit: z.number().int().min(1).max(500).optional().describe('Branches and tags to list of each (default 100, up to 500)'),
  },
  getIssueTags: {
    issueKey,
    perRepository: z.number().int().min(1).max(50).optional().describe('Tags per repository (default 10)'),
  },
  getRepositories: {
    projectKey: z.string().regex(/^[A-Z][A-Z0-9_]*$/, 'Expected a Jira project key such as PROJ').optional()
      .describe('Only the repositories connected to this project; leave out for all you may see'),
    offset,
    limit: z.number().int().min(1).max(100).optional().describe('Repositories per page (default 50, up to 100)'),
  },
};
