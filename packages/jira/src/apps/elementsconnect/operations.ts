import { FieldService } from '../../jira-client/services/FieldService.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callElementsConnect, callElementsConnectAdmin, RENDER_PATH, RUNTIME_PATH } from './client.js';
import { shapeFieldConfiguration, shapeOptions } from './config-shape.js';
import { connectedType, plain, shapeDataSource, shapeFieldSummary, shapeJiraField, text } from './shape.js';

/*
 * The connected fields are found in Jira's own field list, which anyone may read, by their Elements Connect type.
 * A field's values come from the documented rendering route, which checks that the caller may browse the issue; its
 * options from the route the edit and search screens call, a POST that only runs the field's query, and checks that
 * the caller may edit or transition the issue, or browse the project. The rest is read from the admin pages' API.
 */

const DEFAULT_OPTIONS = 25;

/** A custom field id as Elements Connect's routes take it, with its customfield_ prefix. */
export const customFieldId = (fieldId: string) => (fieldId.startsWith('customfield_') ? fieldId : `customfield_${fieldId}`);

const nameMatches = (query?: string) => (field: Record<string, unknown>) =>
  !query || String(field.name ?? '').toLowerCase().includes(query.toLowerCase());

export async function getConnectedFields(query?: string) {
  const fields = asArray(await FieldService.getFields()).map(asRecord).filter((field) => connectedType(field)).filter(nameMatches(query));
  return { total: fields.length, fields: fields.map(shapeJiraField) };
}

export async function getFieldValue(issueKey: string, fieldId: string, view = 'VIEW') {
  const id = customFieldId(fieldId);
  const result = asRecord(await callElementsConnect(RENDER_PATH, {
    method: 'GET', url: '/customfield/{issue}/{fieldId}/{view}', path: { issue: issueKey, fieldId: id, view },
  }, `Issue ${issueKey}`));
  const error = text(result.error);
  if (error) throw new Error(`Elements Connect could not render ${id} on ${issueKey}: ${error}`);
  const values = asArray(result.displays).map(plain).filter((value): value is string => Boolean(value));
  return { issueKey, fieldId: id, view, total: values.length, values };
}

export interface OptionSearchArgs {
  fieldId: string;
  issueKey?: string;
  projectKey?: string;
  issueTypeId?: string;
  search?: string;
  parentValues?: Record<string, string[]>;
  forSearch?: boolean;
  maxResults?: number;
  startAt?: number;
}

function optionRequest(args: OptionSearchArgs, startAt: number) {
  const formData = { ...args.parentValues, ...(args.issueTypeId ? { issuetype: [args.issueTypeId] } : {}) };
  const fieldContext = Object.fromEntries(Object.entries({ issueKeyOrId: args.issueKey, projectKey: args.projectKey })
    .filter(([, value]) => value !== undefined));
  return {
    customFieldId: customFieldId(args.fieldId), userInput: args.search ?? '', view: args.forSearch ? 'SEARCH' : 'EDIT',
    startIndex: startAt, length: args.maxResults ?? DEFAULT_OPTIONS, formData, fieldContext,
  };
}

export async function searchFieldOptions(args: OptionSearchArgs) {
  const startAt = args.startAt ?? 0;
  const result = await callElementsConnect(RUNTIME_PATH, {
    method: 'POST', url: '/nFeed/field/input/options', body: optionRequest(args, startAt),
  }, `Field ${customFieldId(args.fieldId)}`);
  return { fieldId: customFieldId(args.fieldId), ...shapeOptions(result, startAt) };
}

export async function getFieldConfigurations(query?: string) {
  const fields = asArray(await callElementsConnectAdmin({ method: 'GET', url: '/nfeed/admin/fields' }, 'The connected field list'))
    .map(asRecord).filter(nameMatches(query));
  return { total: fields.length, fields: fields.map(shapeFieldSummary) };
}

export async function getFieldConfiguration(fieldId: string) {
  const id = customFieldId(fieldId);
  return shapeFieldConfiguration(await callElementsConnectAdmin({
    method: 'GET', url: '/nfeed/admin/fields/{customFieldId}', path: { customFieldId: id },
  }, `Field ${id}`));
}

export async function getDataSources() {
  const sources = asArray(await callElementsConnectAdmin({ method: 'GET', url: '/nfeed/admin/datasources' }, 'The data source list'));
  return { total: sources.length, dataSources: sources.map(shapeDataSource).filter(Boolean) };
}
