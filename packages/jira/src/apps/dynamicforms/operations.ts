import { FieldService } from '../../jira-client/services/FieldService.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callDynamicForms, requireJiraAdministrator } from './client.js';
import { shapeGraph, shapeProblem, shapeTabRules } from './rule-shape.js';
import { dynamicFormsType, shapeContext, shapeField, shapeVisibilityRules } from './shape.js';

/*
 * The fields are found in Jira's own field list, which anyone may read, by their Dynamic Forms type. Everything else
 * is read from the API the app's administration pages call, after checking that the caller is a Jira administrator.
 * A field's rules are kept per context; without a context, each of the field's contexts is read, up to MAX_CONTEXTS.
 */

export const MAX_CONTEXTS = 10;

/** The numeric id Dynamic Forms' routes take, from customfield_10100 or 10100. */
export const numericFieldId = (fieldId: string) => Number(fieldId.replace(/^customfield_/, ''));

const nameMatches = (query?: string) => (field: Record<string, unknown>) =>
  !query || String(field.name ?? '').toLowerCase().includes(query.toLowerCase());

export async function getFields(query?: string) {
  const fields = asArray(await FieldService.getFields()).map(asRecord).filter((field) => dynamicFormsType(field)).filter(nameMatches(query));
  return { total: fields.length, fields: fields.map(shapeField) };
}

async function contextsToRead(fieldId: number, contextId?: number) {
  if (contextId !== undefined) return { ids: [contextId] };
  const contexts = asArray(await callDynamicForms({ method: 'GET', url: '/configuration/contexts', query: { customFieldId: fieldId } },
    `Field customfield_${fieldId}`)).map(shapeContext);
  const ids = contexts.map((context) => Number(context.id)).filter(Number.isFinite);
  const notRead = ids.length > MAX_CONTEXTS ? contexts.slice(MAX_CONTEXTS) : undefined;
  return { ids: ids.slice(0, MAX_CONTEXTS), notRead };
}

async function readRules(fieldId: string, url: string, shape: (value: unknown) => unknown, contextId?: number) {
  await requireJiraAdministrator();
  const id = numericFieldId(fieldId);
  const { ids, notRead } = await contextsToRead(id, contextId);
  const contexts = await Promise.all(ids.map(async (context) => shape(await callDynamicForms({
    method: 'GET', url, query: { id, contextId: context },
  }, `Field customfield_${id} in context ${context}`))));
  const note = notRead ? `The field has more than ${MAX_CONTEXTS} contexts; give a contextId to read the others.` : undefined;
  return { fieldId: `customfield_${id}`, contexts, ...(notRead ? { contextsNotRead: notRead, note } : {}) };
}

export const getVisibilityRules = (fieldId: string, contextId?: number) =>
  readRules(fieldId, '/configuration/select', shapeVisibilityRules, contextId);

export const getTabRules = (fieldId: string, contextId?: number) =>
  readRules(fieldId, '/configuration/tab', shapeTabRules, contextId);

export async function getRuleGraph(contextId: number) {
  await requireJiraAdministrator();
  return shapeGraph(await callDynamicForms({ method: 'GET', url: '/graph', query: { contextId } }, `Context ${contextId}`), contextId);
}

export async function getRuleProblems() {
  await requireJiraAdministrator();
  const problems = asArray(await callDynamicForms({ method: 'GET', url: '/relatedfields/integrity' }, 'The consistency check'))
    .map(shapeProblem);
  return { total: problems.length, problems };
}
