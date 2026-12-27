/*
 * The SIL Manager names each file by its path on the Jira server, and the tools take such a path from the caller. They
 * send one to the app only when it is a top directory of the tree it is asked of, as the app lists it, or lies under
 * one. Paths are split on both / and \ and compared a whole segment at a time, and a path with NUL, a . or ..
 * segment, or a drive letter past its start is refused, so a path written into an issue or a page can't lead the
 * tools to the server's other files.
 */
interface SplitPath { rooted: boolean; segments: string[] }

const DRIVE = /^[A-Za-z]:/;
const ONLY_DOTS = /^[.\s]+$/;

const split = (path: string): SplitPath => ({
  rooted: /^[\\/]/.test(path),
  segments: path.split(/[\\/]+/).filter((segment) => segment.length > 0),
});

/** False for an empty path, NUL, a segment of only dots and spaces (such as `..`), or a drive letter past the start. */
export function isPlainPath(path: string): boolean {
  const { segments } = split(path);
  return !path.includes('\0') && segments.length > 0
    && segments.every((segment, index) => !ONLY_DOTS.test(segment) && (index === 0 || !DRIVE.test(segment)));
}

const isUnder = (path: SplitPath, root: SplitPath) => path.rooted === root.rooted
  && root.segments.length <= path.segments.length
  && root.segments.every((segment, index) => segment === path.segments[index]);

/** Whether a plain path is one of the tree's roots or lies under one; a root that isn't plain counts for nothing. */
export const isInTree = (path: string, roots: (string | undefined)[]) => isPlainPath(path)
  && roots.some((root) => root !== undefined && isPlainPath(root) && isUnder(split(path), split(root)));

export const outsideTree = (tree: string, path: string) =>
  `Path ${path} is not in the SIL Manager tree ${tree}. List the tree with silengine_listScriptFiles.`;
