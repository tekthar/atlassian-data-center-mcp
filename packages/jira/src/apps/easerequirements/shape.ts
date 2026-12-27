import { htmlToPlainText } from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';

/*
 * The app answers a tree as nested folders, each with the folders and issues filed in it, and child requirements as
 * nested lists below an issue. The tools walk both depth first, in the app's order, and keep names, ids and positions;
 * URLs, icons and the app's display settings are left out. Descriptions may be HTML, given as plain text.
 */

type Json = Record<string, unknown>;

const MAX_TEXT = 20000;
const HTML_TAG = /<[a-z][^>]*>/i;

const isSet = (entry: unknown) => entry !== undefined && entry !== null && entry !== '';

export const defined = <T extends Json>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => isSet(entry))) as Partial<T>;

export const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

/** An id the app gives as a number or a string of digits, as a string. */
export const idOf = (value: unknown) => {
  const id = typeof value === 'number' && Number.isSafeInteger(value) ? String(value) : text(value);
  return id && /^-?\d+$/.test(id) ? id : undefined;
};

/** HTML as plain text, other text as written, cut when very long. */
export function plainText(value: unknown): string | undefined {
  const raw = text(value);
  if (!raw) return undefined;
  const plain = HTML_TAG.test(raw) ? htmlToPlainText(raw).trim() : raw;
  if (!plain) return undefined;
  return plain.length > MAX_TEXT ? `${plain.slice(0, MAX_TEXT)}… (cut at ${MAX_TEXT} characters)` : plain;
}

/** Epoch milliseconds as an ISO time. */
export const dateOf = (millis: unknown) =>
  (typeof millis === 'number' && Number.isFinite(millis) && millis > 0 ? new Date(millis).toISOString() : undefined);

const positionOf = (item: Json) => (typeof item.position === 'number' ? item.position : Number.MAX_SAFE_INTEGER);

/** A node of the tree: a folder or an issue, with the names of the folders above it. */
export interface TreeNode { item: Json; folder: boolean; path: string[] }

/** The folders and issues filed in `folder`, in the tree's order: by position, a folder before an issue. */
function childrenOf(folder: Json): { item: Json; folder: boolean }[] {
  const folders = asArray(folder.folders).map(asRecord).map((item) => ({ item, folder: true }));
  const issues = asArray(folder.issues).map(asRecord).map((item) => ({ item, folder: false }));
  return [...folders, ...issues]
    .sort((a, b) => positionOf(a.item) - positionOf(b.item) || Number(b.folder) - Number(a.folder));
}

/** Every folder and issue below `folder`, depth first. */
export function treeNodes(folder: Json, path: string[], numbered: boolean): TreeNode[] {
  return childrenOf(folder).flatMap(({ item, folder: isFolder }) => {
    if (!isFolder) return [{ item, folder: false, path }];
    const name = folderName(item, numbered) ?? '';
    return [{ item, folder: true, path }, ...treeNodes(item, [...path, name], numbered)];
  });
}

/** A folder's name, with the tree's numbering when asked. */
export const folderName = (folder: Json, numbered: boolean) =>
  (numbered ? text(folder.name_display) : undefined) ?? text(folder.name);

/** A child requirement and the issue id of the requirement it sits below. */
export interface ChildNode { item: Json; parentId?: string }

const childList = (value: unknown): Json[] => {
  if (Array.isArray(value)) return value.map(asRecord);
  const holder = asRecord(value);
  return asArray(holder.childReqs ?? holder.childReq).map(asRecord);
};

/** Every child requirement below a parent, depth first, from `{childReqs: [...]}` at each level, or `childReq`. */
export function childNodes(holder: unknown, parentId?: string): ChildNode[] {
  return childList(holder).flatMap((item) => [{ item, parentId }, ...childNodes(item.childReqs, idOf(item.issueId))]);
}
