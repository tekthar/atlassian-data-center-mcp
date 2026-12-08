import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import os from 'node:os';
import { isAbsolute, join } from 'node:path';
import { applySettingsFiles } from '../config/settings-files.js';
import type { ProductDefinition } from '../config/source.js';
import { parseFileTypes } from './file-types.js';

/*
 * The folder each server reads uploads from and saves downloads to, with no setting needed: "Jira files" (or
 * "Confluence files") in the person's Documents folder, created on first use. On Windows that is the Documents folder
 * Explorer shows, even when OneDrive has moved it.
 */

type Env = Record<string, string | undefined>;

export type FilesAsk = 'auto' | 'page' | 'never';

export interface FilesSettings {
  /** False when `<PRODUCT>_FILES=off`, or when the folder can't be created. */
  enabled: boolean;
  /** Absolute path of the folder. */
  dir: string;
  /** Extensions the server may copy in from elsewhere; see file-types.ts. */
  types: Set<string>;
  /**
   * `page` always asks through the browser page, even where the chat could ask; `never` copies files of the allowed
   * types without asking, which is what the person's "Always allow" saves.
   */
  ask: FilesAsk;
  /** Setting names, for the steps that change them. */
  settings: { files: string; types: string; dir: string; ask: string };
  /** Why files are off, and the setting lines that turn them back on, when they are off. */
  offReason?: string;
  turnOn?: Record<string, string>;
}

export interface FilesFolderDeps {
  platform: NodeJS.Platform;
  homedir: () => string;
  exists: (path: string) => boolean;
  /** The Documents folder Windows Explorer shows, from the registry. */
  windowsDocuments: () => string | undefined;
}

const SHELL_FOLDERS = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders';

export function windowsDocumentsFolder(env: Env = process.env): string | undefined {
  try {
    const out = execFileSync('reg', ['query', SHELL_FOLDERS, '/v', 'Personal'], { encoding: 'utf8', timeout: 3000, windowsHide: true });
    const value = /Personal\s+REG_(?:EXPAND_)?SZ\s+(.+)/.exec(out)?.[1]?.trim();
    return value?.replace(/%([^%]+)%/g, (whole, name: string) => env[name] ?? whole);
  } catch {
    return undefined;
  }
}

const defaultDeps: FilesFolderDeps = {
  platform: process.platform,
  homedir: () => os.homedir(),
  exists: (path) => existsSync(path),
  windowsDocuments: () => windowsDocumentsFolder(),
};

export function documentsFolder(deps: FilesFolderDeps = defaultDeps): string {
  const candidates = [deps.platform === 'win32' ? deps.windowsDocuments() : undefined, join(deps.homedir(), 'Documents')];
  return candidates.find((path): path is string => !!path && isAbsolute(path) && deps.exists(path)) ?? deps.homedir();
}

const folderName = (product: ProductDefinition) => `${product.id[0].toUpperCase()}${product.id.slice(1)} files`;

const isOff = (value: string | undefined) => ['0', 'false', 'no', 'off'].includes((value ?? '').trim().toLowerCase());

function parseAsk(value: string | undefined): FilesAsk {
  const ask = (value ?? '').trim().toLowerCase();
  return ask === 'page' || ask === 'never' ? ask : 'auto';
}

/** The files settings from the environment; the folder isn't created here. */
export function resolveFilesSettings(product: ProductDefinition, env: Env = process.env, deps: FilesFolderDeps = defaultDeps): FilesSettings {
  const p = product.id.toUpperCase();
  const settings = { files: `${p}_FILES`, types: `${p}_FILES_TYPES`, dir: `${p}_FILES_DIR`, ask: `${p}_FILES_ASK` };
  const chosen = [env[settings.dir], env[`${p}_ATTACHMENTS_DIR`]].map((value) => value?.trim()).find((value) => value && isAbsolute(value));
  const off = isOff(env[settings.files]);
  return {
    enabled: !off,
    dir: chosen ?? join(documentsFolder(deps), folderName(product)),
    types: parseFileTypes(env[settings.types]),
    ask: parseAsk(env[settings.ask]),
    settings,
    ...(off ? { offReason: `${settings.files} is off.`, turnOn: { [settings.files]: 'on' } } : {}),
  };
}

/** The products whose servers have a files folder. */
export const hasFilesFolder = (product: ProductDefinition): boolean => product.id === 'jira' || product.id === 'confluence';

/** For setup and doctor: the files settings as the server will see them (with the settings files), folder created. */
export function prepareFilesFolder(product: ProductDefinition, env: Env = process.env): FilesSettings {
  const withFiles = { ...env };
  applySettingsFiles(product, withFiles);
  return ensureFilesFolder(resolveFilesSettings(product, withFiles), () => undefined);
}

/** One line on the folder, for setup and doctor. */
export function describeFilesFolder(files: FilesSettings): string {
  return files.enabled
    ? `${files.dir}: put files here to attach them; downloads are saved here too`
    : `off: ${files.offReason ?? 'local files are off'}`;
}

/** Creates the folder when files are on; if that fails, files are off and say why. */
export function ensureFilesFolder(files: FilesSettings, warn: (message: string) => void = (message) => console.error(message)): FilesSettings {
  if (!files.enabled) return files;
  try {
    mkdirSync(files.dir, { recursive: true });
    return files;
  } catch (error) {
    const offReason = `The folder ${files.dir} couldn't be created (${(error as Error).message}).`;
    warn(`[files] ${offReason} Uploading and saving files is off.`);
    return { ...files, enabled: false, offReason, turnOn: { [files.settings.dir]: '<full path of a folder you can write to>' } };
  }
}
