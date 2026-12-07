import { lstat, mkdir } from 'node:fs/promises';
import { basename, delimiter, dirname, extname, isAbsolute, join, normalize, relative, resolve, sep } from 'node:path';
import type { ProductDefinition } from './config/source.js';
import { canonicalizePath } from './canonicalize-path.js';
import type { FilesSettings } from './files/files-folder.js';

/**
 * The gateway that lets the attachment tools read from / write to the local filesystem, confined to canonical root
 * directories the model cannot choose. By default that is the files folder (see files/files-folder.ts), passed in
 * as `files`. The older settings (e.g. JIRA_ATTACHMENTS_UPLOAD_ENABLED with its roots) still decide a direction
 * when they are set.
 */
export const DEFAULT_MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024; // 25 MiB
/** Limits for the files folder: videos and screen recordings are often larger than 25 MiB. */
export const FILES_MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
export const FILES_MAX_DOWNLOAD_BYTES = 500 * 1024 * 1024;

export interface AttachmentGatewaySide {
  /** Whether this direction (upload/download) is enabled with a valid root. */
  enabled: boolean;
  /** Canonical (realpath-resolved) absolute root directories. */
  roots: string[];
  /** Hard byte limit for a single file in this direction. */
  maxBytes: number;
  /** When disabled: why, and the setting lines that would turn it on. */
  offReason?: string;
  turnOn?: Record<string, string>;
}

export interface AttachmentGateway {
  upload: AttachmentGatewaySide;
  download: AttachmentGatewaySide;
}

type Env = Record<string, string | undefined>;
type Warn = (message: string) => void;

function envPrefix(product: ProductDefinition): string {
  return product.id.toUpperCase();
}

function readBool(env: Env, name: string): boolean {
  const value = env[name]?.trim().toLowerCase();
  return value === 'true' || value === '1' || value === 'yes';
}

function readBytes(env: Env, name: string): number | undefined {
  const raw = env[name]?.trim();
  if (!raw || !/^\d+$/.test(raw)) {
    return undefined;
  }
  const parsed = Number.parseInt(raw, 10);
  return parsed > 0 ? parsed : undefined;
}

function readRoots(env: Env, names: string[]): string[] {
  const roots: string[] = [];
  for (const name of names) {
    const raw = env[name];
    if (!raw) {
      continue;
    }
    for (const part of raw.split(delimiter)) {
      const trimmed = part.trim();
      if (trimmed) {
        roots.push(trimmed);
      }
    }
  }
  return roots;
}

function canonicalizeRoots(rawRoots: string[], warn: Warn): string[] {
  const canonical: string[] = [];
  for (const root of rawRoots) {
    if (!isAbsolute(root)) {
      warn(`Ignoring attachment root that is not an absolute path: "${root}"`);
      continue;
    }
    try {
      const real = canonicalizePath(root, 'sync');
      if (!canonical.includes(real)) {
        canonical.push(real);
      }
    } catch {
      warn(`Ignoring attachment root that does not exist or cannot be resolved: "${root}"`);
    }
  }
  return canonical;
}

function resolveSide(args: {
  enabledFlag: boolean;
  rawRoots: string[];
  maxBytes: number;
  label: string;
  rootEnvHint: string;
  warn: Warn;
}): AttachmentGatewaySide {
  if (!args.enabledFlag) {
    return { enabled: false, roots: [], maxBytes: args.maxBytes };
  }
  const roots = canonicalizeRoots(args.rawRoots, args.warn);
  if (roots.length === 0) {
    args.warn(
      `${args.label} attachments were enabled but no valid directory is configured ` +
        `(set ${args.rootEnvHint}); the ${args.label} tool will stay disabled.`,
    );
    return { enabled: false, roots: [], maxBytes: args.maxBytes };
  }
  return { enabled: true, roots, maxBytes: args.maxBytes };
}

type Direction = 'UPLOAD' | 'DOWNLOAD';

/** One direction: the older flag decides when it is set; otherwise the files folder, when given. */
function resolveDirection(env: Env, p: string, direction: Direction, files: FilesSettings | undefined, warn: Warn): AttachmentGatewaySide {
  const flag = `${p}_ATTACHMENTS_${direction}_ENABLED`;
  const label = direction.toLowerCase();
  const exchangeDir = env[`${p}_ATTACHMENTS_DIR`]?.trim();
  const rawRoots = [...readRoots(env, [`${p}_ATTACHMENTS_${direction}_ROOTS`]), ...(exchangeDir ? [exchangeDir] : [])];
  const configuredMax = readBytes(env, `${p}_ATTACHMENTS_MAX_${direction}_BYTES`);
  if (env[flag]?.trim() || !files) {
    // With the older settings on, the files folder still counts, so a file copied into it can be sent.
    const withFolder = files?.enabled ? [...rawRoots, files.dir] : rawRoots;
    const side = resolveSide({
      enabledFlag: readBool(env, flag), rawRoots: withFolder, maxBytes: configuredMax ?? DEFAULT_MAX_ATTACHMENT_BYTES, label,
      rootEnvHint: `${p}_ATTACHMENTS_${direction}_ROOTS or ${p}_ATTACHMENTS_DIR`, warn,
    });
    if (side.enabled) return side;
    const offReason = readBool(env, flag) ? `None of the folders in ${p}_ATTACHMENTS_${direction}_ROOTS or ${p}_ATTACHMENTS_DIR can be used.` : `${flag} is off.`;
    return { ...side, offReason, turnOn: readBool(env, flag) ? { [`${p}_ATTACHMENTS_DIR`]: '<full path of a folder you can write to>' } : { [flag]: 'true' } };
  }
  const maxBytes = configuredMax ?? (direction === 'UPLOAD' ? FILES_MAX_UPLOAD_BYTES : FILES_MAX_DOWNLOAD_BYTES);
  if (!files.enabled) return { enabled: false, roots: [], maxBytes, offReason: files.offReason, turnOn: files.turnOn };
  const roots = canonicalizeRoots([files.dir, ...rawRoots], warn);
  if (roots.length === 0) {
    return { enabled: false, roots: [], maxBytes, offReason: `The folder ${files.dir} can't be used.`, turnOn: { [files.settings.dir]: '<full path of a folder you can write to>' } };
  }
  return { enabled: true, roots, maxBytes };
}

/**
 * Reads the attachment gateway configuration for a product from the environment. Roots are canonicalized once
 * here. Without `files`, a direction is only enabled when its flag is set and at least one valid root resolves.
 */
export function resolveAttachmentGateway(
  product: ProductDefinition,
  options?: { env?: Env; warn?: Warn; files?: FilesSettings },
): AttachmentGateway {
  const env = options?.env ?? process.env;
  const warn = options?.warn ?? ((message: string) => console.error(`[attachment-gateway] ${message}`));
  const p = envPrefix(product);
  return {
    upload: resolveDirection(env, p, 'UPLOAD', options?.files, warn),
    download: resolveDirection(env, p, 'DOWNLOAD', options?.files, warn),
  };
}

function normalizeRelative(requested: string): string {
  if (!requested || !requested.trim()) {
    throw new Error('A file path is required');
  }
  if (isAbsolute(requested)) {
    throw new Error(`Path must be relative to a configured attachment root, not absolute: "${requested}"`);
  }
  const norm = normalize(requested);
  if (norm === '.' || norm === '..' || norm === '' || norm.startsWith(`..${sep}`) || norm.startsWith('../')) {
    throw new Error(`Path must stay within the configured attachment root: "${requested}"`);
  }
  return norm;
}

function withinRoot(candidate: string, root: string): boolean {
  const prefix = root.endsWith(sep) ? root : root + sep;
  return candidate === root || candidate.startsWith(prefix);
}

/**
 * Canonicalizes the deepest existing ancestor of `target` (resolving symlinked
 * directories) and re-attaches the not-yet-existing tail. Used to confirm a path
 * cannot escape a root through a symlinked parent directory.
 */
async function canonicalizeDeepestExisting(target: string): Promise<string> {
  let current = target;
  while (true) {
    try {
      const real = await canonicalizePath(current);
      const tail = relative(current, target);
      return tail ? join(real, tail) : real;
    } catch {
      const parent = dirname(current);
      if (parent === current) {
        throw new Error(`Cannot resolve path: "${target}"`);
      }
      current = parent;
    }
  }
}

/**
 * Resolves `requested` (relative) against the allowed roots, returning an absolute
 * path whose parent directory is canonically inside a root. The final path
 * component is NOT symlink-resolved, so callers can still detect a symlinked leaf.
 */
async function resolveLeafWithinRoots(requested: string, roots: string[]): Promise<string> {
  const norm = normalizeRelative(requested);
  for (const root of roots) {
    const lexical = resolve(root, norm);
    if (!withinRoot(lexical, root)) {
      continue;
    }
    const parentReal = await canonicalizeDeepestExisting(dirname(lexical));
    if (withinRoot(parentReal, root)) {
      return join(parentReal, basename(lexical));
    }
  }
  throw new Error(`Path resolves outside the configured attachment root(s): "${requested}"`);
}

/**
 * Resolves and validates a file to upload: it must live inside an allowed upload
 * root, be a regular file (never a symlink or special file), and be within the
 * size limit. Returns the absolute path to read.
 */
export async function resolveUploadSource(params: {
  requestedPath: string;
  side: AttachmentGatewaySide;
}): Promise<{ absolutePath: string; size: number }> {
  if (!params.side.enabled) {
    throw new Error('Attachment upload from the local filesystem is disabled on this server');
  }
  const absolutePath = await resolveLeafWithinRoots(params.requestedPath, params.side.roots);
  const info = await lstat(absolutePath);
  if (info.isSymbolicLink()) {
    throw new Error(`Refusing to upload a symlink: "${params.requestedPath}"`);
  }
  if (!info.isFile()) {
    throw new Error(`Refusing to upload a non-regular file: "${params.requestedPath}"`);
  }
  if (info.size > params.side.maxBytes) {
    throw new Error(
      `File size ${info.size} bytes exceeds the configured upload limit of ${params.side.maxBytes} bytes`,
    );
  }
  return { absolutePath, size: info.size };
}

async function exists(path: string): Promise<boolean> {
  try {
    await lstat(path);
    return true;
  } catch {
    return false;
  }
}

/** `path`, or `name (2).ext`, `name (3).ext` … next to it, whichever doesn't exist yet. */
export async function freeFileName(path: string): Promise<string> {
  const ext = extname(path);
  const stem = path.slice(0, path.length - ext.length);
  let candidate = path;
  for (let n = 2; await exists(candidate); n++) candidate = `${stem} (${n})${ext}`;
  return candidate;
}

/** A folder name made from an issue key or a page id: letters, digits, dot, dash and underscore. */
const safeSegment = (name: string): string => {
  const cleaned = name.replace(/[^A-Za-z0-9._-]/g, '_').replace(/^\.+/, '');
  return cleaned || '_';
};

/**
 * Resolves a destination path to save a downloaded attachment into: the first configured download root, or a
 * subfolder of it named after the issue or page. A name already taken gets " (2)", " (3)" …; the caller still writes
 * with an exclusive flag, so an existing file (including a symlink) is never overwritten.
 */
export async function resolveDownloadDestination(params: {
  requestedName: string;
  side: AttachmentGatewaySide;
  subfolder?: string;
}): Promise<string> {
  if (!params.side.enabled) {
    throw new Error('Saving attachments to the local filesystem is disabled on this server');
  }
  const safeName = basename(params.requestedName);
  if (!safeName || safeName === '.' || safeName === '..') {
    throw new Error(`Invalid attachment file name: "${params.requestedName}"`);
  }
  const root = params.side.roots[0];
  const folder = params.subfolder ? safeSegment(params.subfolder) : '';
  if (folder) await mkdir(join(root, folder), { recursive: true });
  return freeFileName(await resolveLeafWithinRoots(folder ? join(folder, safeName) : safeName, [root]));
}

/** Resolves a path within roots, throwing if it escapes. Exported for verification/tests. */
export async function assertWithinRoots(requested: string, roots: string[]): Promise<string> {
  return resolveLeafWithinRoots(requested, roots);
}
