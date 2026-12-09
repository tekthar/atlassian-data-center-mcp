import { z } from 'zod';

/*
 * What ScriptRunner's editions share. ScriptRunner for Jira and ScriptRunner for Confluence both serve the same REST
 * core at /rest/scriptrunner/latest: the script editor (/idea), built-in scripts (/canned), scheduled jobs, REST
 * endpoints and fragments, with the same answers. Each server calls it through its own client; the shaping of those
 * answers and the inputs of the tools that read them live here.
 */

const NOISE_KEYS = new Set(['self', '_links', '_expands', 'expand', 'avatarUrls', 'iconUrl']);

/** Drop links, avatars and icon URLs at any depth, for responses whose fields stay generic. */
export function stripNoise(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripNoise);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !NOISE_KEYS.has(key))
      .map(([key, item]) => [key, stripNoise(item)]),
  );
}

interface ScriptFileMeta {
  isFile?: boolean;
  file?: boolean;
}

export interface ScriptRoot {
  info?: { rootPath?: string; defaultRoot?: boolean };
  files?: Record<string, ScriptFileMeta>;
}

const isDirectory = (meta: ScriptFileMeta | undefined) => meta?.isFile === false || meta?.file === false;

/** The query of `GET /idea/scriptroots`. */
export const scriptRootsQuery = (groovyOnly: boolean, includeDirectories: boolean) =>
  ({ showDirectories: includeDirectories, groovyFilesOnly: groovyOnly });

/** The script editor's roots, each with the paths of its files; directories end with a slash. */
export function shapeScriptRoots(roots: ScriptRoot[] | undefined) {
  return (roots ?? []).map(({ info, files }) => ({
    rootPath: info?.rootPath,
    defaultRoot: info?.defaultRoot ?? false,
    files: Object.entries(files ?? {}).map(([filePath, meta]) => (isDirectory(meta) ? `${filePath}/` : filePath)),
  }));
}

/** One script editor file, decoded: ScriptRunner sends its content as base64. */
export const decodeScriptFile = (rootPath: string, filePath: string, file: { content?: string } | undefined) =>
  ({ rootPath, filePath, content: Buffer.from(file?.content ?? '', 'base64').toString('utf8') });

export interface BuiltInScript {
  className?: string;
  /** ScriptRunner 10.20 sends the class name as `class`. */
  class?: string;
  name?: string;
  description?: string;
  tags?: string[];
  helpUrl?: string;
}

const classNameOf = (script: BuiltInScript) => script.className ?? script.class;

const mentions = (script: BuiltInScript, text: string) =>
  [script.name, script.description, classNameOf(script), ...(script.tags ?? [])].some((value) => value?.toLowerCase().includes(text));

/** Built-in scripts with what an agent needs, optionally only those whose name, description or tags mention `search`. */
export function shapeBuiltInScripts(scripts: BuiltInScript[] | undefined, search: string | undefined) {
  const text = search?.trim().toLowerCase();
  return (scripts ?? [])
    .filter((script) => !text || mentions(script, text))
    .map((script) => ({ className: classNameOf(script), name: script.name, description: script.description, tags: script.tags, helpUrl: script.helpUrl }));
}

/** ScriptRunner 10.20 answers an unknown scripted field, job, REST endpoint or fragment with 200 and null. */
export function requireConfiguredItem(found: unknown, item: string, id: string, feature: string): unknown {
  if (found === null || found === undefined) {
    throw new Error(`${item} ${id} was not found. List the ${feature} without an id to see their ids.`);
  }
  return found;
}

const CLASS_NAME = /^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*$/;

export const builtInScriptClassName = z.string().regex(CLASS_NAME, 'Expected a class name from scriptrunner_listBuiltInScripts')
  .describe('The built-in script\'s className, from scriptrunner_listBuiltInScripts');

export const scriptRootPath = z.string().min(1).describe('The script root the file is in, as scriptrunner_listScriptFiles gives it');

/** An optional id that narrows a list tool to one configured item. */
export const configuredItemId = (item: string, list: string) =>
  z.string().min(1).optional().describe(`A ${item}'s id, from ${list} without one, to get only that ${item}; leave out to list them all`);

/** The inputs of the read tools both editions offer on the shared core. */
export const scriptRunnerSharedSchemas = {
  listScriptFiles: {
    groovyOnly: z.boolean().optional().describe('List only .groovy files (default false)'),
    includeDirectories: z.boolean().optional().describe('Also list directories, ending with "/" (default false)'),
  },
  getScriptFile: {
    rootPath: scriptRootPath,
    filePath: z.string().min(1).describe('The file\'s path inside that root, as scriptrunner_listScriptFiles gives it, e.g. "com/acme/Escalate.groovy"'),
  },
  listBuiltInScripts: {
    search: z.string().optional().describe('Only built-in scripts whose name, description or tags contain this text, e.g. "bulk"'),
  },
  getBuiltInScriptParams: {
    className: builtInScriptClassName,
    values: z.record(z.string(), z.unknown()).optional()
      .describe('Values chosen so far, keyed by parameter name. Some parameters appear only after others are set, so call again with them.'),
  },
  getScheduledJobs: { id: configuredItemId('job', 'scriptrunner_getScheduledJobs') },
  getRestEndpoints: { id: configuredItemId('REST endpoint', 'scriptrunner_getRestEndpoints') },
  getFragments: { id: configuredItemId('fragment', 'scriptrunner_getFragments') },
};
