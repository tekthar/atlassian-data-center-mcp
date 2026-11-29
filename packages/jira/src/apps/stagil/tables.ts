import { FieldService, IssueService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callStagil } from './client.js';

/*
 * A STAGIL table is a Jira custom field of STAGIL's type. Its columns belong to a field configuration (one per context),
 * so the configuration that applies to an issue decides the columns. Jira's issue REST returns the field's rows, as
 * STAGIL's TableCF.getJsonFromIssue writes them: { id, orderPosition, "field-<columnId>": value, ... }.
 */
export const STAGIL_FIELD_TYPE = 'de.stagil.jira.stagil-table-field:stagil-table-field';

export interface StagilField {
  id: string;
  numericId: number;
  name: string;
}

export interface Column {
  id: number;
  name: string;
  type: string;
  mandatory?: boolean;
  readonly?: boolean;
  options?: string[];
  formula?: string;
}

export interface Layout {
  fieldConfigId: number;
  columns: Column[];
}

/** The configurations of a field when the issue's rows don't show which one applies to it. */
export class AmbiguousLayoutError extends Error {
  constructor(readonly field: StagilField, readonly configurations: { id: unknown; name: unknown }[]) {
    super(`${field.name} has ${configurations.length} configurations (${configurations.map((config) => `${config.id} "${config.name}"`).join(', ')}), `
      + 'and this issue\'s rows don\'t show which applies. Pass the right one as fieldConfigId.');
  }
}

/** STAGIL's table fields on the instance. */
export async function stagilFields(): Promise<StagilField[]> {
  return asArray(await FieldService.getFields()).map(asRecord)
    .filter((field) => asRecord(field.schema).custom === STAGIL_FIELD_TYPE)
    .map((field) => ({ id: String(field.id), numericId: Number(String(field.id).replace('customfield_', '')), name: String(field.name) }));
}

/** A STAGIL field by its id (customfield_10200 or 10200) or its name, in any case. */
export function findField(fields: StagilField[], wanted: string): StagilField {
  const text = wanted.trim();
  const match = fields.find((field) => field.id === text || String(field.numericId) === text)
    ?? fields.find((field) => field.name.toLowerCase() === text.toLowerCase());
  if (match) return match;
  const known = fields.map((field) => `"${field.name}" (${field.id})`).join(', ') || 'none';
  throw new Error(`No STAGIL table field is called "${wanted}". STAGIL fields: ${known}.`);
}

/** The given STAGIL fields' rows on an issue, keyed by field id; a field the issue doesn't have is left out. */
export async function issueRows(issueKey: string, fields: StagilField[]): Promise<Record<string, unknown[]>> {
  const issue = asRecord(await IssueService.getIssue1(issueKey, undefined, fields.map((field) => field.id).join(',')));
  const values = asRecord(issue.fields);
  return Object.fromEntries(fields.filter((field) => field.id in values).map((field) => [field.id, asArray(values[field.id])]));
}

function shapeColumn(value: unknown): Column {
  const column = asRecord(value);
  const options = asArray(column.fieldOptions).map(asRecord).filter((option) => option.disabled !== true).map((option) => String(option.optionValue));
  return {
    id: Number(column.id),
    name: String(column.fieldName),
    type: String(column.fieldType),
    ...(column.mandatory === true ? { mandatory: true } : {}),
    ...(column.readonly === true ? { readonly: true } : {}),
    ...(options.length ? { options } : {}),
    ...(column.formula ? { formula: String(column.formula) } : {}),
  };
}

/** A field configuration's columns, in STAGIL's order. */
export async function columnsOf(fieldConfigId: number): Promise<Column[]> {
  const columns = await callStagil({ method: 'GET', url: '/api/table/fields/{fieldConfigId}', path: { fieldConfigId } }, `STAGIL field configuration ${fieldConfigId}`);
  return asArray(columns).map(shapeColumn);
}

async function configurationsOf(field: StagilField) {
  const configs = await callStagil({ method: 'GET', url: '/api/table/customField/{customFieldId}', path: { customFieldId: field.numericId } }, `STAGIL field ${field.name}`);
  return asArray(configs).map(asRecord).map((config) => ({ id: config.id, name: config.name }));
}

const columnIdsIn = (rows: unknown[]) => new Set(rows.flatMap((row) => Object.keys(asRecord(row)))
  .map((key) => /^field-(\d+)$/.exec(key)?.[1]).filter((id): id is string => Boolean(id)).map(Number));

/** The columns that apply to an issue's table: of the given configuration, the only one, or the one its rows use. */
export async function layoutOf(field: StagilField, rows: unknown[], fieldConfigId?: number): Promise<Layout> {
  if (fieldConfigId) return { fieldConfigId, columns: await columnsOf(fieldConfigId) };
  const configs = await configurationsOf(field);
  if (configs.length === 1) return { fieldConfigId: Number(configs[0].id), columns: await columnsOf(Number(configs[0].id)) };
  if (!configs.length) throw new Error(`${field.name} has no STAGIL field configuration, so it has no columns yet.`);
  const used = columnIdsIn(rows);
  if (!used.size) throw new AmbiguousLayoutError(field, configs);
  const layouts = await Promise.all(configs.map(async (config) => ({ fieldConfigId: Number(config.id), columns: await columnsOf(Number(config.id)) })));
  const matches = layouts.filter((layout) => [...used].every((id) => layout.columns.some((column) => column.id === id)));
  if (matches.length !== 1) throw new AmbiguousLayoutError(field, configs);
  return matches[0];
}
