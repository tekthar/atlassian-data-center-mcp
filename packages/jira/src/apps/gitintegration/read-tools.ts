import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import * as ci from './ci-operations.js';
import * as details from './detail-operations.js';
import * as git from './operations.js';
import { gitIntegrationToolSchemas as schemas } from './schemas.js';

function registerDetailTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('gitintegration_getCommit', {
    description: `Get one Git commit from Git Integration for Jira in the ${context.instanceType}, by repository and hash: its message, author and date, and its changed files with lines added and deleted. Find commits with gitintegration_getIssueCommits.`,
    inputSchema: z.object(schemas.getCommit),
  }, async (query) => respond(() => details.getCommit(query), 'Error fetching Git Integration commit'));

  tools.registerTool('gitintegration_getRepositoryBranches', {
    description: `List a Git repository's branches and tags from Git Integration for Jira in the ${context.instanceType}, with the main branch and each one's latest commit, optionally only those whose name contains some text.`,
    inputSchema: z.object(schemas.getRepositoryBranches),
  }, async ({ repositoryId, contains, limit }) =>
    respond(() => details.getRepositoryBranches(repositoryId, contains, limit), 'Error fetching Git Integration branches'));

  tools.registerTool('gitintegration_getIssueBuilds', {
    description: `Check whether the CI builds for a Jira issue's commits passed or failed, from Git Integration for Jira in the ${context.instanceType}: each build's state (SUCCESSFUL, FAILED, IN_PROGRESS and so on), branch, commit and link. Covers GitHub Actions, GitLab CI, Azure Pipelines and the like.`,
    inputSchema: z.object(schemas.getIssueBuilds),
  }, async ({ issueKey }) => respond(() => ci.getIssueBuilds(issueKey), 'Error fetching Git Integration builds'));

  tools.registerTool('gitintegration_getIssueDeployments', {
    description: `Check whether a Jira issue's work is deployed, and to which environments such as production, from Git Integration for Jira in the ${context.instanceType}: each deployment's environment and its type, state, pipeline, commit and link.`,
    inputSchema: z.object(schemas.getIssueDeployments),
  }, async ({ issueKey }) => respond(() => ci.getIssueDeployments(issueKey), 'Error fetching Git Integration deployments'));

  tools.registerTool('gitintegration_getIssueTags', {
    description: `Get the Git tags (releases) that contain a Jira issue's commits, from Git Integration for Jira in the ${context.instanceType}, by repository: each tag's commit, date, message and tagger.`,
    inputSchema: z.object(schemas.getIssueTags),
  }, async ({ issueKey, perRepository }) => respond(() => details.getIssueTags(issueKey, perRepository), 'Error fetching Git Integration tags'));
}

export function registerGitIntegrationReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerDetailTools(tools, context);
  tools.registerTool('gitintegration_getIssueCommits', {
    description: `Get the commits linked to a Jira issue by Git Integration for Jira in the ${context.instanceType}: each commit's message, author, date, repository and branches, and optionally its changed files with lines added and deleted.`,
    inputSchema: z.object(schemas.getIssueCommits),
  }, async ({ issueKey, withFiles, offset, limit }) =>
    respond(() => git.getIssueCommits(issueKey, withFiles, offset, limit), 'Error fetching Git Integration commits'));

  tools.registerTool('gitintegration_getIssueBranches', {
    description: `Get a Jira issue's Git branches from Git Integration for Jira in the ${context.instanceType}, by repository, with how many commits each is ahead of and behind the main branch and a link to it.`,
    inputSchema: z.object(schemas.getIssueBranches),
  }, async ({ issueKey }) => respond(() => git.getIssueBranches(issueKey), 'Error fetching Git Integration branches'));

  tools.registerTool('gitintegration_getIssuePullRequests', {
    description: `Get a Jira issue's pull requests and merge requests from Git Integration for Jira in the ${context.instanceType}: title, state, source and target branches, author, reviewers and link.`,
    inputSchema: z.object(schemas.getIssuePullRequests),
  }, async ({ issueKey }) => respond(() => git.getIssuePullRequests(issueKey), 'Error fetching Git Integration pull requests'));

  tools.registerTool('gitintegration_getRepositories', {
    description: `List the Git repositories connected to Jira by Git Integration for Jira in the ${context.instanceType}, or to one project: name, origin, main branch, hosting service and when each was last indexed.`,
    inputSchema: z.object(schemas.getRepositories),
  }, async ({ projectKey, offset, limit }) => respond(() => git.getRepositories(projectKey, offset, limit), 'Error fetching Git Integration repositories'));
}
