import { lstat, realpath } from 'node:fs/promises';
import os from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import type { CheckedFile } from './file-copy.js';

/*
 * What the server checks about a file on the person's computer before it asks them about it: that the path is a
 * full one, and that it names an ordinary file (not a folder, link or device).
 */

export interface Refusal {
  why: string;
  howToTurnOn?: string[];
}

export interface LocalFile extends CheckedFile {
  name: string;
  folder: string;
}

const expandHome = (path: string) => (path === '~' || path.startsWith('~/') || path.startsWith('~\\') ? join(os.homedir(), path.slice(1)) : path);

export const isRefusal = (value: unknown): value is Refusal => typeof (value as Refusal)?.why === 'string';

/** The file at `requested`, or why the server won't use it. */
export async function inspectLocalFile(requested: string): Promise<LocalFile | Refusal> {
  const path = expandHome(requested.trim().replace(/^"(.*)"$/, '$1'));
  if (!isAbsolute(path)) return { why: `"${requested}" isn't a full path. Give the whole path, such as C:\\Users\\you\\Desktop\\bug.mp4 or /Users/you/Desktop/bug.mp4.` };
  const info = await lstat(path).catch(() => undefined);
  if (!info) return { why: `There's no file at ${path}. Check the path and its spelling.` };
  if (info.isSymbolicLink()) return { why: `${path} is a link to another file. Give the path of the file itself.` };
  if (info.isDirectory()) return { why: `${path} is a folder. Pick one file; to send several, put them in a zip file first.` };
  if (!info.isFile()) return { why: `${path} isn't an ordinary file.` };
  const real = await realpath(path);
  const checked = await lstat(real, { bigint: true });
  return { path: real, name: basename(real), folder: dirname(real), size: Number(checked.size), dev: checked.dev, ino: checked.ino };
}

/** The file's path inside `root` (with forward slashes), when it is inside it. */
export function insideFolder(path: string, root: string): string | undefined {
  const rel = relative(root, resolve(path));
  if (!rel || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) return undefined;
  return rel.split(sep).join('/');
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} bytes`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit += 1; }
  return `${value >= 10 ? Math.round(value) : Math.round(value * 10) / 10} ${units[unit]}`;
}
