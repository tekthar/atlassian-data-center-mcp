import {
  decodeScriptFile, requireConfiguredItem, scriptRootsQuery, shapeBuiltInScripts, shapeScriptRoots, stripNoise,
  type BuiltInScript, type ScriptRoot,
} from '@mcp-dc/common';
import { callScriptRunner, type ScriptRunnerApi } from './client.js';

const get = async (api: ScriptRunnerApi, url: string, subject: string, path?: Record<string, string>) =>
  stripNoise(await callScriptRunner(api, { method: 'GET', url, path }, subject));

/** The script editor's roots, each with the paths of its files; directories end with a slash. */
export async function listScriptFiles(groovyOnly: boolean, includeDirectories: boolean) {
  const roots = await callScriptRunner<ScriptRoot[] | undefined>('scriptrunner', {
    method: 'GET',
    url: '/idea/scriptroots',
    query: scriptRootsQuery(groovyOnly, includeDirectories),
  }, 'The script roots');
  return shapeScriptRoots(roots);
}

/** One script editor file, decoded. */
export async function getScriptFile(rootPath: string, filePath: string) {
  const file = await callScriptRunner<{ content?: string } | undefined>('scriptrunner', {
    method: 'GET',
    url: '/idea/file',
    query: { rootPath, filePath },
  }, `Script file ${filePath}`);
  return decodeScriptFile(rootPath, filePath, file);
}

/**
 * The built-in scripts, optionally only those mentioning `search`. Space administrators have their own list, of the
 * built-in scripts ScriptRunner lets them run in the spaces they administer.
 */
export async function listBuiltInScripts(search: string | undefined, forSpaceAdmins: boolean) {
  const [api, subject] = forSpaceAdmins
    ? ['scriptrunner-confluence', 'The built-in scripts for space administrators'] as const
    : ['scriptrunner', 'The built-in scripts'] as const;
  const url = forSpaceAdmins ? '/space_administrator/canned/available' : '/canned/available';
  return shapeBuiltInScripts(await callScriptRunner<BuiltInScript[] | undefined>(api, { method: 'GET', url }, subject), search);
}

/** The parameters a built-in script asks for, given the values chosen so far; ScriptRunner computes them and runs nothing. */
export async function getBuiltInScriptParams(className: string, values: Record<string, unknown>) {
  return stripNoise(await callScriptRunner('scriptrunner', {
    method: 'POST',
    url: '/canned/{scriptName}/params',
    path: { scriptName: className },
    body: values,
  }, `Built-in script ${className}`));
}

/** Every configured item of a ScriptRunner feature, or one by id: each route answers `GET <url>` and `GET <url>/{id}`. */
async function getConfigured(api: ScriptRunnerApi, url: string, feature: string, item: string, id: string | undefined) {
  if (id === undefined) return get(api, url, `The ScriptRunner ${feature}`);
  return requireConfiguredItem(await get(api, `${url}/{id}`, `${item} ${id}`, { id }), item, id, feature);
}

export const getListeners = (id?: string) => getConfigured('scriptrunner-confluence', '/listeners', 'event listeners', 'Listener', id);

export const getScheduledJobs = (id?: string) => getConfigured('scriptrunner', '/scheduled-jobs', 'scheduled jobs', 'Scheduled job', id);

export const getRestEndpoints = (id?: string) => getConfigured('scriptrunner', '/custom/customadmin', 'REST endpoints', 'REST endpoint', id);

export const getFragments = (id?: string) => getConfigured('scriptrunner', '/fragments', 'fragments', 'Fragment', id);

/** The script macros configured in ScriptRunner, with their parameters and scripts. */
export const getScriptMacros = () => get('scriptrunner-confluence', '/macros', 'The ScriptRunner script macros');

/** The CQL functions configured in ScriptRunner, with their scripts. */
export const getCqlFunctions = () => get('scriptrunner-confluence', '/cql-functions', 'The ScriptRunner CQL functions');
