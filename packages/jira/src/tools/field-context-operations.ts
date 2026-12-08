import { adminRequest, jiraReason } from './admin-requests.js';
import { asArray, asRecord } from './context.js';
import { fieldKeyOf, shapeContext } from './field-option-operations.js';
import { isRefusal, statusOf } from './workflow-operations.js';

/*
 * Adding, changing and deleting a custom field's contexts through the internal REST API behind the field's "Configure"
 * page (/rest/internal/2/field/{fieldId}/context). A change sends the whole context: Jira refuses a partial one with
 * no reason given. A project can be in only one context of a field.
 */

type JsonRecord = Record<string, unknown>;

export interface ContextScope {
  /** Project keys or ids; empty or left out means every project. */
  projects?: string[];
  /** Issue type names or ids; empty or left out means every issue type. */
  issueTypes?: string[];
}

export interface ContextValues extends ContextScope {
  name?: string;
  description?: string;
}

function explain(fieldKey: string, doing: string, error: unknown): unknown {
  const status = statusOf(error);
  if (isRefusal(error)) return new Error(`Jira refused to ${doing} of ${fieldKey} (${status}). Custom field contexts need a Jira administrator.`);
  if (status === 404) return new Error(`Jira has no such context of ${fieldKey} (404). jira_getCustomFieldContexts lists them.`);
  if (status === 400) {
    const reason = jiraReason(error) ?? 'it gave no reason';
    const hint = /selected projects/i.test(reason) ? ' A project can be in only one context of a field: change or delete the context it is in now.' : '';
    return new Error(`Jira didn't ${doing} of ${fieldKey}: ${reason}.${hint} Nothing was changed.`);
  }
  return error;
}

const url = (fieldKey: string, contextId?: number) => `/internal/2/field/${fieldKey}/context${contextId === undefined ? '' : `/${contextId}`}`;

async function projectIds(keys: string[]): Promise<{ id: number }[]> {
  return Promise.all(keys.map(async (key) => {
    const project = asRecord(await adminRequest({ method: 'GET', url: `/api/2/project/${encodeURIComponent(key)}` }, (error) =>
      (statusOf(error) === 404 ? new Error(`Jira has no project "${key}", or you may not see it.`) : error)));
    return { id: Number(project.id) };
  }));
}

/** Issue types by name or id, as Jira has them. */
export async function resolveIssueTypes(names: string[]): Promise<{ id: string; name: string }[]> {
  const types = asArray(await adminRequest({ method: 'GET', url: '/api/2/issuetype' }, (error) => error)).map(asRecord);
  return names.map((name) => {
    const found = types.find((type) => String(type.id) === name) ?? types.find((type) => String(type.name).toLowerCase() === name.toLowerCase());
    if (!found) throw new Error(`Jira has no issue type "${name}". Its issue types: ${types.map((type) => String(type.name)).join(', ')}.`);
    return { id: String(found.id), name: String(found.name) };
  });
}

/** The scope as Jira takes it: all projects (or issue types) when the list is empty. */
async function scopeBody(scope: Required<ContextScope>): Promise<JsonRecord> {
  return {
    allProjects: scope.projects.length === 0,
    projects: await projectIds(scope.projects),
    allIssueTypes: scope.issueTypes.length === 0,
    issueTypes: (await resolveIssueTypes(scope.issueTypes)).map(({ id }) => ({ id })),
  };
}

async function readContext(fieldKey: string, contextId: number): Promise<JsonRecord> {
  const contexts = asArray(await adminRequest({ method: 'GET', url: url(fieldKey) }, (error) => explain(fieldKey, 'read the contexts', error))).map(asRecord);
  const found = contexts.find((context) => Number(context.id) === contextId);
  if (!found) throw new Error(`${fieldKey} has no context ${contextId}. Its contexts: ${contexts.map((context) => `${String(context.id)} (${String(context.name)})`).join(', ') || 'none'}.`);
  return found;
}

const idsOf = (all: unknown, items: unknown) => (all === true ? [] : asArray(items).map((item) => String(asRecord(item).id)));

export async function createCustomFieldContext(fieldId: string, values: ContextValues & { name: string }) {
  const fieldKey = fieldKeyOf(fieldId);
  const body = { name: values.name, description: values.description ?? '', ...(await scopeBody({ projects: values.projects ?? [], issueTypes: values.issueTypes ?? [] })) };
  const created = await adminRequest({ method: 'POST', url: url(fieldKey), body, mediaType: 'application/json' }, (error) => explain(fieldKey, 'add a context', error));
  return { done: true, fieldId: fieldKey, context: shapeContext(created), next: 'The new context has no options yet: add them with jira_setCustomFieldOptions or jira_replaceCustomFieldOptions.' };
}

/** Changes what is given and keeps the rest, sending the whole context as Jira needs. */
export async function updateCustomFieldContext(fieldId: string, contextId: number, values: ContextValues) {
  const fieldKey = fieldKeyOf(fieldId);
  const current = await readContext(fieldKey, contextId);
  const scope = {
    projects: values.projects ?? idsOf(current.allProjects, current.projects),
    issueTypes: values.issueTypes ?? idsOf(current.allIssueTypes, current.issueTypes),
  };
  const body = { name: values.name ?? current.name, description: values.description ?? current.description ?? '', ...(await scopeBody(scope)) };
  await adminRequest({ method: 'PUT', url: url(fieldKey, contextId), body, mediaType: 'application/json' }, (error) => explain(fieldKey, `change context ${contextId}`, error));
  return { done: true, fieldId: fieldKey, context: shapeContext(await readContext(fieldKey, contextId)) };
}

export async function deleteCustomFieldContext(fieldId: string, contextId: number) {
  const fieldKey = fieldKeyOf(fieldId);
  const current = await readContext(fieldKey, contextId);
  await adminRequest({ method: 'DELETE', url: url(fieldKey, contextId) }, (error) => explain(fieldKey, `delete context ${contextId}`, error));
  return { done: true, fieldId: fieldKey, deleted: shapeContext(current) };
}
