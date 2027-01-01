import { browsableProjectId } from '../browse-access.js';
import { visibleVersion } from '../version-access.js';
import { readVersionsHierarchy } from './client.js';
import { MAX_FOLDERS, MAX_VERSIONS, VERSION_BATCH } from './schemas.js';
import {
  countsView, defined, folderView, foldersOf, itemView, nodeOf, noCounts, positive, type Json, type Known,
} from './shape.js';
import { Tree, type Item } from './tree.js';

/*
 * The app shows a project's tree and folders to anyone who may browse the project or is a Jira administrator; the tools
 * ask Jira first whether the caller may browse it. The tree's items keep Jira versions by id, so each version is read
 * from Jira as the caller, which answers 404 for one they may not see or that is gone; such a version is counted, with
 * what is under it. Reading the tree runs the app's own tidy-up, as opening its page does: see the docs.
 */
interface Project { key: string; id: string }

async function projectOf(projectKey: string): Promise<Project> {
  const key = projectKey.toUpperCase();
  const id = await browsableProjectId(key);
  if (!/^\d{1,19}$/.test(id)) throw new Error(`Project ${key} was not found, or you may not browse it.`);
  return { key, id };
}

const readItems = (project: Project) => readVersionsHierarchy(`/versions-hierarchy/${project.id}`,
  `the version tree of project ${project.key}`, { view: 'list' });

const readFolders = (project: Project) =>
  readVersionsHierarchy(`/folder/${project.id}`, `the folders of project ${project.key}`);

/** Asks Jira as the caller about the versions among `ids` it wasn't asked about yet, a few at a time. */
async function askJira(ids: string[], versions: Map<string, Json | undefined>): Promise<void> {
  const asked = [...new Set(ids)].filter((id) => !versions.has(id)).slice(0, MAX_VERSIONS - versions.size);
  for (let start = 0; start < asked.length; start += VERSION_BATCH) {
    const batch = asked.slice(start, start + VERSION_BATCH);
    const answers = await Promise.all(batch.map(visibleVersion));
    batch.forEach((id, index) => versions.set(id, answers[index]));
  }
}

/**
 * The versions of `start` and the items under it that are shown, level by level, so that nothing under an item that
 * isn't shown is asked about, and at most MAX_VERSIONS in all.
 */
async function versionsUnder(tree: Tree, start: Item[], known: Known): Promise<void> {
  const shown = (item: Item) => (item.kind === 'folder' ? known.folders.has(item.refId)
    : known.versions.get(item.refId) !== undefined);
  for (let level = start; level.length > 0; level = level.filter(shown).flatMap((item) => tree.childrenOf(item))) {
    await askJira(level.filter((item) => item.kind === 'version').map((item) => item.refId), known.versions);
  }
}

async function treeOf(project: Project) {
  const [rows, folderRows] = await Promise.all([readItems(project), readFolders(project)]);
  return { tree: new Tree(rows), folders: foldersOf(folderRows, project.id) };
}

export async function getTree(args: { projectKey: string; versionId?: string }) {
  const project = await projectOf(args.projectKey);
  const { tree, folders } = await treeOf(project);
  if (args.versionId) return branchOf(tree, folders, project, args.versionId);
  const known: Known = { projectId: project.id, versions: new Map(), folders };
  await versionsUnder(tree, tree.roots, known);
  const counts = noCounts();
  const items = tree.roots.map((item) => nodeOf(item, tree, known, counts))
    .filter((node): node is Json => node !== undefined);
  return { project: project.key, items, ...countsView(counts) };
}

async function branchOf(tree: Tree, folders: Map<string, Json>, project: Project, versionId: string) {
  const refusal = `Version ${versionId} isn't in the version tree of project ${project.key}, or Jira doesn't show it `
    + 'to you.';
  const item = tree.findVersion(versionId);
  if (!item) throw new Error(refusal);
  const ancestors = tree.ancestorsOf(item);
  const known: Known = { projectId: project.id, versions: new Map(), folders };
  await askJira([...ancestors, item].filter((found) => found.kind === 'version').map((found) => found.refId),
    known.versions);
  if (!known.versions.get(versionId)) throw new Error(refusal);
  const path = ancestors.map((found) => itemView(found, known, noCounts()));
  if (path.some((step) => step === undefined)) {
    throw new Error(`Version ${versionId} is under a version or folder of project ${project.key}'s version tree that `
      + 'can\'t be shown to you, so its branch isn\'t given.');
  }
  await versionsUnder(tree, tree.childrenOf(item), known);
  const counts = noCounts();
  const node = nodeOf(item, tree, known, counts);
  const steps = path.length > 0 ? path.map(stepOf) : undefined;
  return defined({ project: project.key, path: steps, version: node, ...countsView(counts) });
}

const stepOf = (step: Json | undefined) => defined({
  type: step?.type, name: step?.name, versionId: step?.versionId, folderId: step?.folderId,
});

export async function listFolders(args: { projectKey: string }) {
  const project = await projectOf(args.projectKey);
  const folders = [...foldersOf(await readFolders(project), project.id)];
  const listed = folders.slice(0, MAX_FOLDERS).map(([id, folder]) => folderView(id, folder));
  return defined({ project: project.key, folders: listed, foldersNotListed: positive(folders.length - MAX_FOLDERS) });
}
