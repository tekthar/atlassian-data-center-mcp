import { asRecord } from '../../tools/context.js';
import { browsableProjectId } from '../browse-access.js';
import { browsableIssue, issueIdOf, issuesShown, type Shown } from '../issue-access.js';
import { callEaseRequirements } from './client.js';
import { DEFAULT_PAGE, MAX_PAGE } from './schemas.js';
import { childNodes, defined, folderName, idOf, plainText, text, treeNodes, type TreeNode } from './shape.js';

/*
 * The app answers a project's tree only to those Jira lets browse the project, and leaves an issue's key and summary
 * out of it for those who may not browse the issue. The tools still ask Jira about the project first, and name an
 * issue of the tree, which may be in another project, only when Jira's own search finds it for the caller, counting
 * the others. Child requirements are read the same way, once Jira shows the caller the issue they sit below.
 */

const ROOT = '-1';

export interface GetTreeArgs {
  projectKey: string;
  folderId?: string;
  foldersOnly?: boolean;
  numbered?: boolean;
  startAt?: number;
  maxResults?: number;
}

const pathOf = (path: string[]) => (path.length ? path.join(' / ') : undefined);

/** A folder, or an issue Jira shows the caller; nothing for one it doesn't. */
function nodeOf({ item, folder, path }: TreeNode, shown: Shown, numbered: boolean) {
  if (folder) {
    return [defined({
      folderId: idOf(item.id), folder: folderName(item, numbered), description: plainText(item.description),
      path: pathOf(path),
    })];
  }
  const issue = shown.get(issueIdOf(item.issueId) ?? '');
  if (!issue) return [];
  return [defined({
    issueKey: issue.key, summary: issue.summary, issueType: text(item.issueType), path: pathOf(path),
  })];
}

/** A project's requirements tree, or a folder's part of it, depth first in the tree's order, a page at a time. */
export async function getTree(args: GetTreeArgs) {
  const { folderId, foldersOnly = false, numbered = false, startAt = 0, maxResults = DEFAULT_PAGE } = args;
  const project = args.projectKey.toUpperCase();
  await browsableProjectId(project);
  const subject = folderId ? `Folder ${folderId} of the requirements tree of ${project}`
    : `The requirements tree of ${project}`;
  const query = { folderOnly: foldersOnly ? '1' : '0', n: numbered ? '1' : '0' };
  const root = asRecord(await callEaseRequirements('/tree/{prjKey}/foldertree/{id}',
    { prjKey: project, id: folderId ?? ROOT }, subject, query));
  const nodes = treeNodes(root, [], numbered).filter((node) => node.folder || !foldersOnly);
  const page = nodes.slice(startAt, startAt + maxResults);
  const shown = await issuesShown(page.filter((node) => !node.folder).map((node) => node.item.issueId));
  const items = page.flatMap((node) => nodeOf(node, shown, numbered));
  const next = startAt + page.length < nodes.length ? startAt + page.length : undefined;
  return defined({
    projectKey: project, folderId, folder: folderId ? folderName(root, numbered) : undefined, total: nodes.length,
    startAt, nodes: items, issuesHidden: page.length - items.length || undefined, nextStartAt: next,
  });
}

/** The child requirements below an issue in a project's tree, at every level, each with the issue it sits below. */
export async function listChildRequirements({ projectKey, issueKey }: { projectKey: string; issueKey: string }) {
  const project = projectKey.toUpperCase();
  await browsableProjectId(project);
  const parent = await browsableIssue(issueKey);
  const answer = await callEaseRequirements('/child-req/{prjKey}/{parentKey}',
    { prjKey: project, parentKey: parent.key }, `Issue ${parent.key} in the requirements tree of ${project}`);
  const nodes = childNodes(answer, parent.id);
  const listed = nodes.slice(0, MAX_PAGE);
  const shown = await issuesShown(listed.map((node) => node.item.issueId));
  const keyOf = (id?: string) => (id === parent.id ? parent.key : shown.get(id ?? '')?.key);
  const children = listed.flatMap(({ item, parentId }) => {
    const issue = shown.get(issueIdOf(item.issueId) ?? '');
    if (!issue) return [];
    return [defined({
      issueKey: issue.key, summary: issue.summary, issueType: text(item.issueType), parent: keyOf(parentId),
    })];
  });
  return defined({
    projectKey: project, issueKey: parent.key, summary: parent.summary, childRequirements: children,
    issuesHidden: listed.length - children.length || undefined,
    notListed: nodes.length > MAX_PAGE ? nodes.length - MAX_PAGE : undefined,
  });
}
