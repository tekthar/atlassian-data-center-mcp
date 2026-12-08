import { SearchService } from '../jira-client/index.js';
import { adminRequest, jiraReason } from './admin-requests.js';
import { asArray, asRecord } from './context.js';
import { isRefusal, statusOf, textOrUndefined } from './workflow-operations.js';

/*
 * A custom field's contexts and their options. Contexts come from the internal REST API behind the field's "Configure"
 * page (/rest/internal/2/field/{fieldId}/context, Jira administrators only); options from the documented
 * /rest/api/2/customFields/{id}/options, which answers the options of the context that applies to the projects and issue
 * types given. Jira's REST API has no route that adds, renames, disables or moves one option: the only change is
 * /rest/globalconfig/1/customfieldoptions/{fieldId}/setOptions, which deletes every option of the context and creates
 * the list given with new ids. Issues keep the ids of the options they held, so they lose those values, and options
 * that were disabled come back enabled. Read from the REST and project configuration plugins of Jira Software 11.3.13.
 */

type JsonRecord = Record<string, unknown>;

const WHO = 'Custom field contexts and options need a Jira administrator.';
const WHOLE = 1000;
const MAX_OPTION_LENGTH = 255;

export interface OptionsPage {
  contextId?: number;
  query?: string;
  page?: number;
  maxResults?: number;
}

/** The field's key (customfield_10001) from its key or its number. */
export function fieldKeyOf(fieldId: string): string {
  const match = /^(?:customfield_)?(\d+)$/.exec(fieldId.trim());
  if (!match) throw new Error(`"${fieldId}" isn't a custom field id. Give it as customfield_10001 or 10001; jira_searchFields finds it.`);
  return `customfield_${match[1]}`;
}

const numberOf = (fieldKey: string) => fieldKey.slice('customfield_'.length);

function explain(fieldKey: string, doing: string, error: unknown): unknown {
  const status = statusOf(error);
  if (isRefusal(error)) return new Error(`Jira refused to ${doing} ${fieldKey} (${status}). ${WHO}`);
  if (status === 404) return new Error(`Jira has no custom field ${fieldKey} (404), or you may not see it. jira_searchFields finds custom fields.`);
  if (status === 400) return new Error(`Jira didn't ${doing} ${fieldKey}: ${jiraReason(error) ?? 'it gave no reason'}. Nothing was changed.`);
  return error;
}

const listOf = <T>(all: boolean, items: unknown, shape: (item: JsonRecord) => T): T[] | 'all' => (all ? 'all' : asArray(items).map(asRecord).map(shape));

export function shapeContext(value: unknown) {
  const context = asRecord(value);
  return {
    id: context.id,
    name: context.name,
    description: textOrUndefined(context.description),
    projects: listOf(context.allProjects === true, context.projects, (project) => ({ id: project.id, key: project.key, name: project.name })),
    issueTypes: listOf(context.allIssueTypes === true, context.issueTypes, (type) => ({ id: type.id, name: type.name })),
    defaultValue: context.defaultValue ?? undefined,
  };
}

export type FieldContext = ReturnType<typeof shapeContext>;

export async function readContexts(fieldKey: string): Promise<JsonRecord[]> {
  const contexts = await adminRequest({ method: 'GET', url: `/internal/2/field/${fieldKey}/context` }, (error) => explain(fieldKey, 'read the contexts of', error));
  return asArray(contexts).map(asRecord);
}

/** A custom field's contexts: the projects and issue types each applies to, and its default value. */
export async function getCustomFieldContexts(fieldId: string) {
  const fieldKey = fieldKeyOf(fieldId);
  const contexts = await readContexts(fieldKey);
  return { fieldId: fieldKey, fieldName: asRecord(contexts[0]?.field).name, contexts: contexts.map(shapeContext) };
}

export async function contextFor(fieldKey: string, contextId?: number): Promise<FieldContext> {
  const contexts = (await readContexts(fieldKey)).map(shapeContext);
  const listed = contexts.map((context) => `${String(context.id)} (${String(context.name)})`).join(', ') || 'none';
  if (contextId === undefined) {
    if (contexts.length === 1) return contexts[0];
    throw new Error(`${fieldKey} has ${contexts.length} contexts: ${listed}. Give contextId to say which.`);
  }
  const found = contexts.find((context) => Number(context.id) === contextId);
  if (!found) throw new Error(`${fieldKey} has no context ${contextId}. Its contexts: ${listed}.`);
  return found;
}

/** A project and issue type the context applies to, which is how Jira picks a context's options. */
function issueContextOf(context: FieldContext): { projectId?: number; issueTypeId?: string } {
  const project = context.projects === 'all' ? undefined : context.projects[0];
  const issueType = context.issueTypes === 'all' ? undefined : context.issueTypes[0];
  return { projectId: project ? Number(project.id) : undefined, issueTypeId: issueType ? String(issueType.id) : undefined };
}

const shapeOption = (option: JsonRecord) => ({
  id: option.id,
  value: option.value,
  disabled: option.disabled === true || undefined,
  childrenIds: asArray(option.childrenIds).length ? option.childrenIds : undefined,
});

async function readOptions(fieldKey: string, context: FieldContext, page: Required<Omit<OptionsPage, 'contextId'>>) {
  const where = issueContextOf(context);
  return asRecord(await adminRequest({
    method: 'GET',
    url: `/api/2/customFields/${numberOf(fieldKey)}/options`,
    query: { projectIds: where.projectId, issueTypeIds: where.issueTypeId, query: page.query || undefined, page: page.page, maxResults: page.maxResults },
  }, (error) => explain(fieldKey, 'read the options of', error)));
}

/** A context's options in their order, disabled ones included; a cascading field's child options follow their parent. */
export async function getCustomFieldOptions(fieldId: string, options: OptionsPage = {}) {
  const fieldKey = fieldKeyOf(fieldId);
  const context = await contextFor(fieldKey, options.contextId);
  const page = { query: options.query ?? '', page: options.page ?? 1, maxResults: options.maxResults ?? 100 };
  const result = await readOptions(fieldKey, context, page);
  const total = Number(result.total ?? 0);
  return {
    fieldId: fieldKey,
    context: { id: context.id, name: context.name },
    total,
    page: page.page,
    isLast: page.page * page.maxResults >= total,
    options: asArray(result.options).map(asRecord).map(shapeOption),
  };
}

export async function allOptions(fieldKey: string, context: FieldContext) {
  return asArray((await readOptions(fieldKey, context, { query: '', page: 1, maxResults: WHOLE })).options).map(asRecord).map(shapeOption);
}

export interface ReplaceOptions {
  contextId?: number;
  options: string[];
  issuesMayLoseValues?: boolean;
}

/** Problems Jira would refuse the list for, found before anything is sent. */
export function listProblem(names: string[]): string | undefined {
  const seen = new Set<string>();
  for (const name of names) {
    if (name.trim() === '') return 'An option can\'t be empty.';
    if (name.length > MAX_OPTION_LENGTH) return `"${name.slice(0, 40)}…" is longer than ${MAX_OPTION_LENGTH} characters.`;
    if (seen.has(name.trim().toLowerCase())) return `"${name}" is in the list twice (Jira ignores case).`;
    seen.add(name.trim().toLowerCase());
  }
  return undefined;
}

/** How many issues hold a value of the field, in any context; undefined when Jira can't search the field. */
async function issuesWithValues(fieldKey: string): Promise<number | undefined> {
  try {
    const result = asRecord(await SearchService.searchUsingSearchRequest({ jql: `cf[${numberOf(fieldKey)}] is not EMPTY`, maxResults: 0, fields: ['id'] }));
    return Number(result.total ?? 0);
  } catch {
    return undefined;
  }
}

function lossProblem(fieldKey: string, current: ReturnType<typeof shapeOption>[], holders: number | undefined): string | undefined {
  if (current.some((option) => option.childrenIds)) {
    return `${fieldKey} has child options (a cascading select), which this can't set: replacing the list would delete them.`;
  }
  if (current.length === 0 || holders === 0) return undefined;
  const who = holders === undefined ? 'Jira couldn\'t search the field, so issues may hold its options' : `${holders} issues hold a value of ${fieldKey} (in any context)`;
  return `${who}. Replacing the options gives every option a new id, so those issues lose the options they hold. ` +
    'Set issuesMayLoseValues to replace them anyway.';
}

async function sendOptions(fieldKey: string, context: FieldContext, names: string[]): Promise<void> {
  const where = issueContextOf(context);
  const issueContext = where.projectId === undefined && where.issueTypeId === undefined ? undefined : where;
  await adminRequest({
    method: 'POST', url: `/globalconfig/1/customfieldoptions/${fieldKey}/setOptions`,
    body: { options: names.map((name) => ({ name: name.trim() })), issueContext }, mediaType: 'application/json',
  }, (error) => explain(fieldKey, 'set the options of', error));
}

/** Replaces every option of a context with the list given, in its order; confirmed by reading the options back. */
export async function replaceCustomFieldOptions(fieldId: string, request: ReplaceOptions) {
  const fieldKey = fieldKeyOf(fieldId);
  const problem = listProblem(request.options);
  if (problem) throw new Error(`${problem} Nothing was changed.`);
  const context = await contextFor(fieldKey, request.contextId);
  const current = await allOptions(fieldKey, context);
  const holders = current.length ? await issuesWithValues(fieldKey) : 0;
  const loss = lossProblem(fieldKey, current, request.issuesMayLoseValues ? 0 : holders);
  if (loss) throw new Error(`${loss} Nothing was changed.`);
  await sendOptions(fieldKey, context, request.options);
  const after = await allOptions(fieldKey, context);
  const values = after.map((option) => String(option.value));
  if (values.join('\n') !== request.options.map((name) => name.trim()).join('\n')) {
    throw new Error(`Jira accepted the options of ${fieldKey}, but reading them back gives: ${values.join(', ') || 'none'}. Check them with jira_getCustomFieldOptions.`);
  }
  return { fieldId: fieldKey, context: { id: context.id, name: context.name }, options: after, replaced: current, issuesWithValues: holders };
}
