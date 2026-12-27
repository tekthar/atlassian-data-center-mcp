import {
  decodeScriptFile, requireConfiguredItem, scriptRootsQuery, shapeBuiltInScripts, shapeScriptRoots, stripNoise,
  type BuiltInScript, type ScriptRoot,
} from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';
import { callScriptRunner, type ScriptRunnerApi } from './client.js';

type Query = Record<string, string | boolean | undefined>;

const get = async (api: ScriptRunnerApi, url: string, subject: string, query?: Query, path?: Record<string, string>) =>
  stripNoise(await callScriptRunner(api, { method: 'GET', url, query, path }, subject));

/** The script editor's roots, each with the paths of its files; directories end with a slash. */
export async function listScriptFiles(groovyOnly: boolean, includeDirectories: boolean) {
  const roots = await callScriptRunner<ScriptRoot[] | undefined>('scriptrunner', {
    method: 'GET',
    url: '/idea/scriptroots',
    query: scriptRootsQuery(groovyOnly, includeDirectories),
  }, 'The script roots');
  return shapeScriptRoots(roots);
}

/** One script editor file, decoded: ScriptRunner sends its content as base64. */
export async function getScriptFile(rootPath: string, filePath: string) {
  const file = await callScriptRunner<{ content?: string } | undefined>('scriptrunner', {
    method: 'GET',
    url: '/idea/file',
    query: { rootPath, filePath },
  }, `Script file ${filePath}`);
  return decodeScriptFile(rootPath, filePath, file);
}

/** The built-in scripts this ScriptRunner offers, optionally only those whose name, description or tags mention `search`. */
export async function listBuiltInScripts(search: string | undefined) {
  const scripts = await callScriptRunner<BuiltInScript[] | undefined>('scriptrunner', { method: 'GET', url: '/canned/available' }, 'The built-in scripts');
  return shapeBuiltInScripts(scripts, search);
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

export const getListeners = () => get('scriptrunner-jira', '/listeners', 'The ScriptRunner listeners');

/** The documentation of ScriptRunner's JQL functions; this route leaves out each function's script file. */
export const getJqlFunctions = () => get('scriptrunner-jira', '/jqlfunctions/docs', 'The ScriptRunner JQL functions');

/** Every configured item of a ScriptRunner feature, or one by id: each route answers `GET <url>` and `GET <url>/{id}`. */
async function getConfigured(api: ScriptRunnerApi, url: string, feature: string, item: string, id: string | undefined) {
  if (id === undefined) return get(api, url, `The ScriptRunner ${feature}`);
  return requireConfiguredItem(await get(api, `${url}/{id}`, `${item} ${id}`, undefined, { id }), item, id, feature);
}

/*
 * ScriptRunner 10.20 answers disabled: false for one behaviour even when it is switched off. The list has the
 * state its admin page shows, so one behaviour's state is taken from the list.
 */
async function getBehaviour(id: string) {
  const [behaviour, all] = await Promise.all([
    getConfigured('scriptrunner/behaviours', '/admin/behaviour', 'behaviours', 'Behaviour', id),
    callScriptRunner('scriptrunner/behaviours', { method: 'GET', url: '/admin/behaviour' }, 'The ScriptRunner behaviours'),
  ]);
  const listed = asArray(all).map(asRecord).find((item) => item.id === id);
  return typeof listed?.disabled === 'boolean' ? { ...asRecord(behaviour), disabled: listed.disabled } : behaviour;
}

export const getBehaviours = (id?: string) =>
  id === undefined ? getConfigured('scriptrunner/behaviours', '/admin/behaviour', 'behaviours', 'Behaviour', id) : getBehaviour(id);

export const getScriptedFields = (id?: string) => getConfigured('scriptrunner-jira', '/scriptfields', 'scripted fields', 'Scripted field', id);

export const getScheduledJobs = (id?: string) => getConfigured('scriptrunner', '/scheduled-jobs', 'scheduled jobs', 'Scheduled job', id);

export const getRestEndpoints = (id?: string) => getConfigured('scriptrunner', '/custom/customadmin', 'REST endpoints', 'REST endpoint', id);

export const getFragments = (id?: string) => getConfigured('scriptrunner', '/fragments', 'fragments', 'Fragment', id);

/** The script workflow functions (conditions, validators, post functions) of every workflow, or of one. */
export function getWorkflowFunctions(workflowName: string | undefined) {
  return workflowName === undefined
    ? get('scriptrunner-jira', '/workflowFunctions', 'The ScriptRunner workflow functions')
    : get('scriptrunner-jira', '/workflowFunctions/{workflowName}', `Workflow ${workflowName}`, undefined, { workflowName });
}
