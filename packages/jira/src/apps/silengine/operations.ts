import { asArray, asRecord } from '../../tools/context.js';
import { callSil, MISSING } from './client.js';
import { isInTree, isPlainPath, outsideTree } from './paths.js';
import { DEFAULT_PAGE } from './schemas.js';
import { articleOf, articleRefOf, byKindAndName, entryOf, scriptFileOf, treeOf } from './shape.js';

/*
 * The SIL Manager's files and the documentation are read through the routes its own pages call. They answer only
 * Jira administrators, and the app also keeps a file from them when its SIL security settings don't let them read it;
 * the tools leave both checks to the app. A file or directory is named by its path on the Jira server, so the tools
 * keep every path they send to the SIL Manager's trees: before the app is asked for one, its tree's top directories
 * are listed and the path must be one of them or lie under one (see paths.ts). The routes the tools call only read.
 */

const notFoundIn = (tree: string, what: string) =>
  `${what} was not found in the SIL Manager tree ${tree}. List the tree with silengine_listScriptFiles.`;

/** GET /explorer/tree/{tree}/children: a directory's entries, or without a directory the tree's top directories. */
const childrenOf = async (tree: string, directory?: string) => asArray(await callSil('refapp', {
  method: 'GET', url: '/explorer/tree/{tree}/children', path: { tree }, query: { key: directory },
}, notFoundIn(tree, directory ? `Directory ${directory}` : 'The top'))).map(entryOf);

/** Refuses a path outside the tree before the app is asked for it; one with `..` and the like before anything. */
async function keepToTree(tree: string, path: string): Promise<void> {
  if (!isPlainPath(path)) throw new Error(outsideTree(tree, path));
  const roots = (await childrenOf(tree)).map((entry) => entry.path);
  if (!isInTree(path, roots)) throw new Error(outsideTree(tree, path));
}

export interface ListScriptFilesArgs { tree?: string; directory?: string; startAt?: number; maxResults?: number }

/** GET /explorer/tree: the trees the SIL Manager shows, by name. */
async function listTrees() {
  const trees = asArray(await callSil('refapp', { method: 'GET', url: '/explorer/tree' }, MISSING));
  return { trees: trees.map(treeOf).filter((tree) => tree.tree !== undefined) };
}

export async function listScriptFiles(args: ListScriptFilesArgs) {
  const { tree, directory, startAt = 0, maxResults = DEFAULT_PAGE } = args;
  if (!tree) {
    if (directory) throw new Error('Name the tree the directory is in, as silengine_listScriptFiles gives it.');
    return listTrees();
  }
  if (directory) await keepToTree(tree, directory);
  const entries = (await childrenOf(tree, directory)).filter((entry) => entry.path !== undefined).sort(byKindAndName);
  const page = entries.slice(startAt, startAt + maxResults);
  const next = startAt + page.length;
  return {
    tree, directory, total: entries.length, startAt, entries: page,
    nextStartAt: next < entries.length ? next : undefined,
  };
}

/** GET /explorer/content/{tree}: a file's text; the app answers a path its tree doesn't have with nothing. */
export async function getScriptFile({ tree, path }: { tree: string; path: string }) {
  await keepToTree(tree, path);
  const notFound = notFoundIn(tree, `File ${path}`);
  const content = await callSil('refapp', {
    method: 'GET', url: '/explorer/content/{tree}', path: { tree }, query: { key: path },
  }, notFound);
  if (typeof asRecord(content).text !== 'string') throw new Error(notFound);
  return scriptFileOf(tree, path, content);
}

export async function searchHelp({ search, maxResults = DEFAULT_PAGE }: { search: string; maxResults?: number }) {
  const found = asArray(await callSil('refapp', { method: 'GET', url: '/help/search', query: { q: search } }, MISSING))
    .map(articleRefOf).filter((article) => article.id !== undefined);
  return { search, total: found.length, articles: found.slice(0, maxResults) };
}

/** GET /help/article: one article; the app answers an id it doesn't know with an article of its own, `no-article`. */
export async function getHelpArticle({ id }: { id: string }) {
  const notFound = `Help article ${id} was not found. Look it up with silengine_searchHelp.`;
  const article = asRecord(await callSil('refapp', { method: 'GET', url: '/help/article', query: { id } }, notFound));
  if (article.id === 'no-article' || article.id === undefined) throw new Error(notFound);
  return articleOf(article);
}
