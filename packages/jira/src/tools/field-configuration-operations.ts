import { adminRequest, jiraReason } from './admin-requests.js';
import { asArray, asRecord } from './context.js';
import { isRefusal, statusOf, textOrUndefined } from './workflow-operations.js';

/*
 * Field configurations through the internal REST API behind Jira's "Field Configurations" admin page:
 * /rest/internal/2/fieldConfiguration, read from the REST plugin bundled with Jira Software 11.3.13. The resource is
 * for Jira administrators only (AdminOnly), and the Administrator Access check it asks for is waived for personal access
 * tokens. `-1` is the default field configuration. Reading answers 404 for an id no configuration has; a change Jira
 * can't make (an unknown field, or a field the configuration may not hide or make optional) answers a bare 400.
 */

type JsonRecord = Record<string, unknown>;

const FIELD_CONFIGURATION = '/internal/2/fieldConfiguration';
/** A field configuration holds one item per field, so a single page this size reads it whole. */
const WHOLE = 1000;
const WHO = 'Field configurations need a Jira administrator.';
const FINDING_IDS = '-1 is the default field configuration. The id of another is in the address of its page under ' +
  'Jira administration > Issues > Field configurations (ConfigureFieldLayout!default.jspa?id=…).';

export interface FieldChanges {
  required?: boolean;
  hidden?: boolean;
}

export interface ConfigurationPage {
  query?: string;
  page?: number;
  maxResults?: number;
}

function explain(configurationId: number, doing: string, error: unknown): unknown {
  const status = statusOf(error);
  if (isRefusal(error)) return new Error(`Jira refused to ${doing} field configuration ${configurationId} (${status}). ${WHO}`);
  if (status === 404) return new Error(`Jira has no field configuration ${configurationId} (404). ${FINDING_IDS}`);
  if (status === 400) return new Error(`Jira didn't ${doing} field configuration ${configurationId}: ${jiraReason(error) ?? 'it gave no reason'}. Nothing was changed.`);
  return error;
}

export function shapeConfiguredField(value: unknown) {
  const item = asRecord(value);
  return {
    id: item.id,
    name: item.name,
    description: textOrUndefined(item.description),
    required: item.required === true,
    hidden: item.hidden === true,
    canRequire: item.requirable === true,
    canHide: item.hideable === true,
    locked: (item.locked ?? item.isLocked) === true || undefined,
    managed: (item.managed ?? item.isManaged) === true || undefined,
    renderer: textOrUndefined(item.rendererName),
    screens: asArray(item.screens).map(asRecord).map((screen) => ({ id: screen.id, name: screen.name, tab: textOrUndefined(screen.tabName) })),
  };
}

type ConfiguredField = ReturnType<typeof shapeConfiguredField>;

async function readConfiguration(configurationId: number, page: Required<ConfigurationPage>): Promise<JsonRecord> {
  return asRecord(await adminRequest({
    method: 'GET', url: `${FIELD_CONFIGURATION}/${configurationId}`, query: { page: page.page, maxResults: page.maxResults, query: page.query },
  }, (error) => explain(configurationId, 'read', error)));
}

async function readProjects(configurationId: number) {
  const result = asRecord(await adminRequest({ method: 'GET', url: `${FIELD_CONFIGURATION}/${configurationId}/projects` },
    (error) => explain(configurationId, 'read the projects of', error)));
  return asArray(result.associatedProjects).map(asRecord).map((project) => ({ id: project.id, key: project.key, name: project.name }));
}

/** A field configuration's fields, a page at a time, with the projects whose field configuration scheme uses it. */
export async function getFieldConfiguration(configurationId: number, options: ConfigurationPage = {}) {
  const page = { query: options.query ?? '', page: options.page ?? 1, maxResults: options.maxResults ?? 50 };
  const [configuration, projects] = await Promise.all([readConfiguration(configurationId, page), readProjects(configurationId)]);
  const fields = asArray(configuration.fields).map(shapeConfiguredField);
  const total = Number(configuration.total ?? fields.length);
  return {
    configurationId,
    name: configuration.configName,
    default: (configuration.default ?? configuration.isDefault) === true,
    total,
    page: page.page,
    isLast: page.page * page.maxResults >= total,
    fields,
    usedBy: projects,
    usedByNote: projects.length === 0 ? 'No project uses it for any issue type.' : undefined,
  };
}

async function findField(configurationId: number, fieldId: string): Promise<{ name: unknown; field: ConfiguredField }> {
  const configuration = await readConfiguration(configurationId, { query: '', page: 1, maxResults: WHOLE });
  const field = asArray(configuration.fields).map(shapeConfiguredField).find((item) => item.id === fieldId);
  if (!field) throw new Error(`Field configuration ${configurationId} has no field "${fieldId}". Field ids look like summary or customfield_10001; jira_getFieldConfiguration lists them.`);
  return { name: configuration.configName, field };
}

/** Why Jira can't make a change, before anything is sent; undefined when it can. */
function refusalOf(field: ConfiguredField, changes: FieldChanges): string | undefined {
  const name = `${String(field.name)} (${String(field.id)})`;
  if (changes.required === true && changes.hidden === true) return 'A field can\'t be required and hidden at once.';
  if (field.locked || field.managed) return `${name} is locked by the app that manages it, so its configuration can't be changed.`;
  if (changes.required !== undefined && changes.required !== field.required && !field.canRequire) {
    return `${name} can't be made ${changes.required ? 'required' : 'optional'} in a field configuration${field.required ? ': Jira always requires it' : ''}.`;
  }
  if (changes.hidden !== undefined && changes.hidden !== field.hidden && !field.canHide) return `${name} can't be hidden: Jira always shows it.`;
  if (changes.hidden === true && field.required && changes.required !== false) return `${name} is required. Give required: false as well to make it optional and hide it.`;
  if (changes.required === true && field.hidden && changes.hidden !== false) return `${name} is hidden. Give hidden: false as well to show it and make it required.`;
  return undefined;
}

/** The toggles to send, in an order Jira accepts: make optional before hiding, show before making required. */
function togglesFor(field: ConfiguredField, changes: FieldChanges): string[] {
  const toggles: string[] = [];
  if (changes.required === false && field.required) toggles.push('require/false');
  if (changes.hidden === false && field.hidden) toggles.push('hide/false');
  if (changes.hidden === true && !field.hidden) toggles.push('hide/true');
  if (changes.required === true && !field.required) toggles.push('require/true');
  return toggles;
}

const matches = (field: ConfiguredField, changes: FieldChanges) =>
  (changes.required === undefined || field.required === changes.required) && (changes.hidden === undefined || field.hidden === changes.hidden);

/** Makes a field required or optional, or hides or shows it, in a field configuration; confirmed by reading it back. */
export async function updateConfiguredField(configurationId: number, fieldId: string, changes: FieldChanges) {
  if (changes.required === undefined && changes.hidden === undefined) throw new Error('Give required, hidden or both. Nothing was changed.');
  const before = await findField(configurationId, fieldId);
  const refusal = refusalOf(before.field, changes);
  if (refusal) throw new Error(`${refusal} Nothing was changed.`);
  const toggles = togglesFor(before.field, changes);
  for (const toggle of toggles) {
    await adminRequest({ method: 'PUT', url: `${FIELD_CONFIGURATION}/${configurationId}/${encodeURIComponent(fieldId)}/${toggle}` },
      (error) => explain(configurationId, `change ${fieldId} in`, error));
  }
  const after = toggles.length ? await findField(configurationId, fieldId) : before;
  if (!matches(after.field, changes)) {
    throw new Error(`Jira accepted the change to ${fieldId} in field configuration ${configurationId}, but reading it back shows ` +
      `required ${after.field.required} and hidden ${after.field.hidden}. Check it with jira_getFieldConfiguration.`);
  }
  return {
    configurationId,
    configurationName: after.name,
    field: after.field,
    changed: toggles.length > 0,
    note: toggles.length ? undefined : 'The field was already like this; nothing was sent.',
  };
}
