import { asArray, asRecord } from '../../tools/context.js';
import { browsableProjectId } from '../browse-access.js';
import { issueIdOf, issuesShown, type Shown } from './access.js';
import { callRtm } from './client.js';
import { DEFAULT_NODES, type TreeType } from './schemas.js';
import { text } from './shape.js';

/*
 * The app keeps a tree for each kind of item in a project, of folders and the issues filed in them, and serves it to
 * anyone signed in without checking the project, so the tools ask for it only once Jira says the caller may browse
 * the project. An issue in it is shown only when Jira's search finds it for the caller, as issue security can hide
 * some issues of a project the caller may browse; the others are counted. The tree comes whole, so the tools walk it
 * depth first, in the app's order, and give a page at a time. A path names only the folders above a node.
 */

interface Node { node: Record<string, unknown>; path: string[] }

/** Every node under `node`, depth first, each with the names of the folders above it. */
function nodesUnder(node: Record<string, unknown>, path: string[]): Node[] {
  return asArray(node.children).map(asRecord).flatMap((child) => {
    const folder = issueIdOf(child.issueId) === undefined;
    const below = folder ? [...path, text(child.folderName) ?? ''] : path;
    return [{ node: child, path }, ...nodesUnder(child, below)];
  });
}

const pathOf = (path: string[]) => (path.length > 0 ? path.join(' / ') : undefined);

/** A node as the tools show it: a folder, or an issue Jira shows the caller. */
interface NodeView { folder?: string; issueKey?: string; summary?: string; testKey?: string; path?: string }

/** A folder, or an issue Jira shows the caller; nothing for an issue it doesn't. */
function nodeOf(node: Record<string, unknown>, path: string[], shown: Shown): NodeView[] {
  const id = issueIdOf(node.issueId);
  const at = { testKey: text(node.testKey), path: pathOf(path) };
  if (id === undefined) return [{ folder: text(node.folderName), ...at }];
  const issue = shown.get(id);
  return issue ? [{ issueKey: issue.key, summary: issue.summary, ...at }] : [];
}

export interface GetTreeArgs { projectKey: string; tree: TreeType; startAt?: number; maxResults?: number }

export async function getTree({ projectKey, tree, startAt = 0, maxResults = DEFAULT_NODES }: GetTreeArgs) {
  const project = projectKey.toUpperCase();
  const projectId = await browsableProjectId(project);
  const across = tree === 'defects' ? ', or it keeps defects across projects' : '';
  const notFound = `Requirements & Test Management has no ${tree} tree in project ${project}: it may not be on for `
    + `the project${across}.`;
  const root = asRecord(await callRtm({ method: 'GET', url: `/api/v2/tree/${projectId}/${tree}` }, notFound));
  const nodes = nodesUnder(root, []);
  const page = nodes.slice(startAt, startAt + maxResults);
  const shown = await issuesShown(page.map(({ node }) => node.issueId));
  const items = page.flatMap(({ node, path }) => nodeOf(node, path, shown));
  const next = startAt + page.length < nodes.length ? startAt + page.length : undefined;
  return {
    project, tree, rootTestKey: text(root.testKey), total: nodes.length, startAt,
    nodes: items, issuesHidden: page.length - items.length || undefined, nextStartAt: next,
  };
}
