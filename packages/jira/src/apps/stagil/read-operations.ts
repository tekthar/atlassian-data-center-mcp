import { asArray, asRecord } from '../../tools/context.js';
import { callStagil } from './client.js';
import { shapeRow } from './rows.js';
import { AmbiguousLayoutError, findField, issueRows, layoutOf, stagilFields, type Column, type StagilField } from './tables.js';

const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined)) as Partial<T>;

export interface IssueTable {
  field: StagilField;
  rows: unknown[];
}

/** One STAGIL field on an issue, with its rows as Jira returns them. */
export async function tableOnIssue(issueKey: string, wanted: string): Promise<IssueTable> {
  const field = findField(await stagilFields(), wanted);
  const rows = await issueRows(issueKey, [field]);
  if (!(field.id in rows)) {
    throw new Error(`${issueKey} has no ${field.name}: the field isn't in the issue's project and issue type context, or isn't shown to you.`);
  }
  return { field, rows: rows[field.id] };
}

async function describeTable(field: StagilField, rows: unknown[]) {
  const base = { field: field.name, fieldId: field.id, rowCount: rows.length };
  try {
    return { ...base, ...(await layoutOf(field, rows)) };
  } catch (error) {
    if (error instanceof AmbiguousLayoutError) return { ...base, configurations: error.configurations };
    throw error;
  }
}

/** The STAGIL table and checklist fields an issue has, with their columns and select options. */
export async function getIssueTables(issueKey: string) {
  const fields = await stagilFields();
  if (!fields.length) return { issueKey, tables: [] };
  const rows = await issueRows(issueKey, fields);
  const present = fields.filter((field) => field.id in rows);
  return { issueKey, tables: await Promise.all(present.map((field) => describeTable(field, rows[field.id]))) };
}

async function tableSums(issueKey: string, field: StagilField, columns: Column[]) {
  const sums = asRecord(await callStagil({
    method: 'GET', url: '/api/table/sum/customfield/{customFieldId}/issue/{issueIdOrKey}', path: { customFieldId: field.numericId, issueIdOrKey: issueKey },
  }, `${field.name} on ${issueKey}`));
  const named = Object.entries(sums).map(([key, value]) => [columns.find((column) => `field-${column.id}` === key)?.name ?? key, value]);
  return named.length ? Object.fromEntries(named) : undefined;
}

/** A table's columns and rows on an issue, cells by column name, with the sums STAGIL works out. */
export async function getTableRows(issueKey: string, wanted: string, fieldConfigId?: number) {
  const { field, rows } = await tableOnIssue(issueKey, wanted);
  const layout = await layoutOf(field, rows, fieldConfigId);
  return defined({
    issueKey,
    field: field.name,
    fieldId: field.id,
    fieldConfigId: layout.fieldConfigId,
    columns: layout.columns,
    rows: rows.map((row) => shapeRow(row, layout.columns)),
    sums: await tableSums(issueKey, field, layout.columns),
  });
}

function shapeHistory(value: unknown) {
  const entry = asRecord(value);
  return {
    author: entry.author,
    timestamp: entry.timestamp,
    rows: asArray(entry.rows).map(asRecord).map((row) => ({
      rowId: row.rowId,
      event: row.event,
      cells: asArray(row.columns).map(asRecord).map((cell) =>
        defined({ column: cell.fieldName, from: cell.oldValue ?? undefined, to: cell.newValue ?? undefined, value: cell.stableValue ?? undefined })),
    })),
  };
}

/** A table's change history on an issue, as STAGIL records it. */
export async function getTableHistory(issueKey: string, wanted: string, limit: number) {
  const field = findField(await stagilFields(), wanted);
  const answer = asRecord(await callStagil({
    method: 'GET', url: '/api/table/history/customField/{customFieldId}/issue/{issueIdOrKey}', path: { customFieldId: field.numericId, issueIdOrKey: issueKey },
  }, `${field.name} on ${issueKey}`));
  const histories = asArray(answer.histories);
  return { issueKey, field: field.name, total: histories.length, changes: histories.slice(0, limit).map(shapeHistory) };
}
