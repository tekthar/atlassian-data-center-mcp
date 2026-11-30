import { asArray, asRecord, stripNoise } from '../../tools/context.js';
import { userKeyFor } from '../user-key.js';
import { callJmwe } from './client.js';
import { shapeItem, shapeLogDetail, shapeLogSummary } from './shape.js';

export { getWorkflowExtensions } from './workflow-extensions.js';

type Query = Record<string, string | number | boolean | undefined>;

const get = async (url: string, subject: string, path?: Record<string, string>, query?: Query) =>
  stripNoise(await callJmwe({ method: 'GET', url, path, query }, subject));

/** Shapes a list or a single item. */
const shaped = (value: unknown, contentSkipped = false) =>
  (Array.isArray(value) ? value.map((item) => shapeItem(item, contentSkipped)) : shapeItem(value, contentSkipped));

export type SharedKind = 'actions' | 'conditions' | 'validators' | 'scripts';

/** JMWE answers an unknown shared script name with 400 {"errors":{"key":"Not found"}}, where the other kinds answer 404. */
async function getSharedScript(name: string) {
  try {
    return await get('/shared-scripts/{id}', `Shared script ${name}`, { id: name });
  } catch (error) {
    if (asRecord(error).status !== 400) throw error;
    throw new Error(`Shared script ${name} was not found. List the shared scripts without an id to see their names.`);
  }
}

/** Shared items of one kind, or one of them. Scripts are listed whole; the others can leave out their content. */
export async function getSharedItems(kind: SharedKind, id: string | undefined, includeContent: boolean) {
  if (kind === 'scripts') return id === undefined ? get('/shared-scripts', 'The shared scripts') : getSharedScript(id);
  const url = `/shared-${kind}`;
  if (id !== undefined) return shaped(await get(`${url}/{id}`, `Shared ${kind.replace(/s$/, '')} ${id}`, { id }));
  return shaped(await get(url, `The shared ${kind}`, undefined, { skipContent: !includeContent }), !includeContent);
}

/*
 * Each action's own route, GET /scheduled-actions/{id}/run, runs it. These read tools only ever call the list
 * and get routes; only the opt-in jmwe_runScheduledAction calls the run route.
 */
const actions = async (url: string, what: string, actionId?: string) => shaped(actionId === undefined
  ? await get(url, `The ${what}`)
  : await get(`${url}/{actionId}`, `${what.replace(/s$/, '')} ${actionId}`, { actionId }));

export const getEventBasedActions = (actionId?: string) => actions('/event-actions', 'event-based actions', actionId);

export const getScheduledActions = (actionId?: string) => actions('/scheduled-actions', 'scheduled actions', actionId);

export const getScheduledActionStatus = () => get('/scheduled-actions/status', 'The scheduled actions\' run status');

export interface LogSearch {
  issueKey?: string;
  extensionName?: string;
  triggeredBy?: string;
  errors?: boolean;
  warnings?: boolean;
  successes?: boolean;
  skipped?: boolean;
  page?: number;
  pageSize?: number;
}

/**
 * JMWE's own defaults apply to what is left out: errors and warnings, 20 to a page. JMWE matches `triggeredBy`
 * against the user key, so a username is turned into one first.
 */
export async function getLogs({ triggeredBy, ...search }: LogSearch) {
  const query = { ...search, triggeredBy: triggeredBy === undefined ? undefined : await userKeyFor(triggeredBy) };
  return asArray(await get('/logs', 'The JMWE logs', undefined, query)).map(shapeLogSummary);
}

export const getLogDetails = async (correlationId: string) =>
  asArray(await get('/logs/{correlationId}', `Log ${correlationId}`, { correlationId })).map(shapeLogDetail);
