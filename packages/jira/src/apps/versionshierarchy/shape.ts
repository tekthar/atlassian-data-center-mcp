import { asArray, asRecord } from '../../tools/context.js';
import { shortText } from '../mail-text.js';
import { idOf, type Item, type Tree } from './tree.js';

/*
 * A version is given as Jira gives it to the caller, never as the app names it: its name, description, dates and
 * whether it is released or archived. A folder is given as the project's folder list names it. An item the caller
 * can't be shown is counted, with everything under it, so nothing of it or below it is given.
 */
export type Json = Record<string, unknown>;

export const defined = <T extends Json>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as Partial<T>;
export const positive = (value: number) => (value > 0 ? value : undefined);
const nonEmpty = <T>(items: T[]) => (items.length > 0 ? items : undefined);
const flag = (value: unknown) => (typeof value === 'boolean' ? value : undefined);
const dayOf = (value: unknown) => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10)
  : undefined);

/** The project's folders by id, as its folder list gives them; a folder of another project is left out. */
export function foldersOf(rows: unknown, projectId: string): Map<string, Json> {
  const folders = new Map<string, Json>();
  for (const row of asArray(rows).map(asRecord)) {
    const id = idOf(row.id);
    const project = idOf(row.projectId);
    if (id && (project === undefined || project === projectId) && !folders.has(id)) folders.set(id, row);
  }
  return folders;
}

export const folderView = (id: string, folder: Json) => defined({
  name: shortText(folder.name, 255), folderId: id, description: shortText(folder.description, 1000),
});

export function versionView(id: string, version: Json, projectId: string) {
  const project = idOf(version.projectId);
  return defined({
    type: 'version', name: shortText(version.name, 255), versionId: id,
    description: shortText(version.description, 1000), startDate: dayOf(version.startDate),
    releaseDate: dayOf(version.releaseDate), released: flag(version.released), archived: flag(version.archived),
    projectId: project !== undefined && project !== projectId ? project : undefined,
  });
}

/** What the tools know of a project's tree: the versions Jira was asked about, and the project's folders. */
export interface Known { projectId: string; versions: Map<string, Json | undefined>; folders: Map<string, Json> }

export interface Counts {
  versions: number; folders: number; versionsHidden: number; versionsNotChecked: number; foldersNotFound: number;
  itemsUnderHidden: number;
}

export const noCounts = (): Counts => ({
  versions: 0, folders: 0, versionsHidden: 0, versionsNotChecked: 0, foldersNotFound: 0, itemsUnderHidden: 0,
});

export const countsView = (counts: Counts) => defined({
  versions: counts.versions, folders: counts.folders, versionsHidden: positive(counts.versionsHidden),
  versionsNotChecked: positive(counts.versionsNotChecked), foldersNotFound: positive(counts.foldersNotFound),
  itemsUnderHidden: positive(counts.itemsUnderHidden),
});

/** The item itself as the caller may see it, counting it when they may not. */
export function itemView(item: Item, known: Known, counts: Counts): Json | undefined {
  if (item.kind === 'folder') {
    const folder = known.folders.get(item.refId);
    if (folder) counts.folders += 1;
    else counts.foldersNotFound += 1;
    return folder && { type: 'folder', ...folderView(item.refId, folder) };
  }
  if (!known.versions.has(item.refId)) {
    counts.versionsNotChecked += 1;
    return undefined;
  }
  const version = known.versions.get(item.refId);
  if (version) counts.versions += 1;
  else counts.versionsHidden += 1;
  return version && versionView(item.refId, version, known.projectId);
}

/** `item` and what is under it as the caller may see them; nothing, counted, for an item they may not. */
export function nodeOf(item: Item, tree: Tree, known: Known, counts: Counts): Json | undefined {
  const shown = itemView(item, known, counts);
  if (!shown) {
    counts.itemsUnderHidden += tree.size(item);
    return undefined;
  }
  const items = tree.childrenOf(item).map((child) => nodeOf(child, tree, known, counts));
  return defined({ ...shown, items: nonEmpty(items.filter((child): child is Json => child !== undefined)) });
}
