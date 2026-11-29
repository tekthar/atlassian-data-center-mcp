import { asArray, asRecord } from '../../tools/context.js';
import { callGitIntegration } from './client.js';
import { defined, describeFile, isoTime } from './operations.js';

/*
 * One commit is CommitInfoResource's: GET /commit-info answers { commit: CommitInfo } (revisionId, commitMessage,
 * commitTimeIso, the author's display name, user name and email, repoId, commentsCount), and GET /commit-info/files
 * answers { files } with the same FileInfo line counts as an issue's commits, from `skip` for `count`. A repository's
 * branches and tags come from GET /repository/branches as branchPairs and tagPairs, each a branch and its commitId,
 * with the mainBranch; an issue's tags from GET /issuegitdetails/issue/{issueKey}/tag as publicmodels.Tag.
 */

export interface CommitQuery {
  repositoryId: number;
  revision: string;
  withFiles?: boolean;
  fileOffset?: number;
  fileLimit?: number;
}

/** One commit by repository and revision, with a page of its changed files unless asked not to. */
export async function getCommit({ repositoryId, revision, withFiles = true, fileOffset = 0, fileLimit = 50 }: CommitQuery) {
  const subject = `Commit ${revision} in repository ${repositoryId}`;
  const info = asRecord(asRecord(await callGitIntegration({
    method: 'GET', url: '/commit-info', query: { repoId: repositoryId, revision },
  }, subject)).commit);
  const files = withFiles
    ? asArray(asRecord(await callGitIntegration({
      method: 'GET', url: '/commit-info/files', query: { repoId: repositoryId, revision, skip: fileOffset, count: fileLimit },
    }, subject)).files).map(describeFile)
    : undefined;
  return defined({
    revision: info.revisionId ?? revision,
    repositoryId,
    message: typeof info.commitMessage === 'string' ? info.commitMessage.trim() : undefined,
    author: info.authorDisplayName ?? info.authorUserName,
    authorEmail: info.authorEmail,
    date: info.commitTimeIso,
    comments: info.commentsCount || undefined,
    files,
    ...(files && files.length === fileLimit ? { nextFileOffset: fileOffset + fileLimit } : {}),
  });
}

const describeRef = (value: unknown) => defined({ name: asRecord(value).branch, commit: asRecord(value).commitId });

/** A repository's branches and tags, optionally only those whose name contains some text. */
export async function getRepositoryBranches(repositoryId: number, contains?: string, limit = 100) {
  const found = asRecord(await callGitIntegration({
    method: 'GET', url: '/repository/branches', query: { repoId: repositoryId },
  }, `Repository ${repositoryId}`));
  const text = contains?.toLowerCase();
  const pick = (refs: unknown) => asArray(refs).map(describeRef).filter((ref) => !text || String(ref.name).toLowerCase().includes(text));
  const branches = pick(found.branchPairs);
  const tags = pick(found.tagPairs);
  return defined({
    repositoryId,
    mainBranch: found.mainBranch,
    totalBranches: branches.length,
    branches: branches.slice(0, limit),
    totalTags: tags.length,
    tags: tags.slice(0, limit),
  });
}

/** The Git tags that contain an issue's commits, by repository. */
export async function getIssueTags(issueKey: string, perRepository = 10) {
  const found = asRecord(await callGitIntegration({
    method: 'GET', url: '/issuegitdetails/issue/{issueKey}/tag', path: { issueKey }, query: { tagsPerRepository: perRepository },
  }, `Issue ${issueKey}'s tags`));
  if (found.calculationError) throw new Error(`Git Integration could not work out the tags: ${found.calculationError}`);
  return defined({
    issueKey,
    tags: asArray(found.tags).map(asRecord).map((tag) => defined({
      name: tag.name,
      repository: tag.repoName,
      repositoryId: tag.repoId,
      commit: tag.commitId,
      date: isoTime(tag.creationDate ?? tag.commitDate),
      message: typeof tag.message === 'string' ? tag.message.trim() : undefined,
      tagger: tag.committerName,
    })),
    moreTags: found.moreTagsCount || undefined,
    tagsTurnedOff: found.isTagsFeatureEnabled === false ? true : undefined,
  });
}
