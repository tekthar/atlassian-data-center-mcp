import { asArray, asRecord } from '../../tools/context.js';
import { callGitIntegration } from './client.js';
import { defined, isoTime } from './operations.js';

/*
 * An issue's builds and deployments come from GET /issuegitdetails/issue/{issueKey}/builds and /deployments, both a
 * GijDetailsBean: `builds` (BuildBean: displayName, buildNumber, state, url, created, updated, headCommit, and
 * references to the branch built) or `deployments` (DeploymentBean: displayName, state, url, lastUpdated, pipeline,
 * environment with its type, headCommit), and `repositories` by id. A repository there is a RepositoryV2, which
 * carries credentials, so only its displayName is read.
 */

type Details = Record<string, unknown>;

const repositoryName = (details: Details, repoId: unknown) =>
  asRecord(asRecord(details.repositories)[String(repoId)]).displayName;

async function issueDetails(issueKey: string, kind: 'builds' | 'deployments'): Promise<Details> {
  return asRecord(await callGitIntegration({
    method: 'GET', url: `/issuegitdetails/issue/{issueKey}/${kind}`, path: { issueKey },
  }, `Issue ${issueKey}'s ${kind}`));
}

/** The CI builds of an issue's commits, from GitHub Actions, GitLab CI, Azure Pipelines and the like. */
export async function getIssueBuilds(issueKey: string) {
  const details = await issueDetails(issueKey, 'builds');
  return {
    issueKey,
    builds: asArray(details.builds).map(asRecord).map((build) => defined({
      name: build.displayName,
      number: build.buildNumber,
      state: build.state,
      repository: repositoryName(details, build.repoId),
      branches: asArray(build.references).map((reference) => asRecord(asRecord(reference).ref).name).filter(Boolean),
      commit: asRecord(build.headCommit).id,
      updated: isoTime(build.updated ?? build.created),
      url: build.url,
    })),
  };
}

/** The deployments of an issue's commits, by environment. */
export async function getIssueDeployments(issueKey: string) {
  const details = await issueDetails(issueKey, 'deployments');
  return {
    issueKey,
    deployments: asArray(details.deployments).map(asRecord).map((deployment) => defined({
      name: deployment.displayName,
      environment: asRecord(deployment.environment).displayName,
      environmentType: asRecord(deployment.environment).type,
      state: deployment.state,
      pipeline: asRecord(deployment.pipeline).displayName,
      repository: repositoryName(details, deployment.repoId),
      commit: asRecord(deployment.headCommit).id,
      updated: isoTime(deployment.lastUpdated ?? deployment.created),
      url: deployment.url,
    })),
  };
}
