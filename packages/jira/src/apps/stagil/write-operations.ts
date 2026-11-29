import { asRecord } from '../../tools/context.js';
import { callStagil } from './client.js';
import { tableOnIssue } from './read-operations.js';
import { rowBody, shapeRow, type RowValues } from './rows.js';
import { findField, layoutOf, stagilFields } from './tables.js';

/*
 * Rows are changed through STAGIL's ApiTable. Each change answers 403 unless you may edit the issue and the field is on
 * its edit screen. notifyUsers overrides the field's own setting for sending Jira's issue-updated notification.
 */

export interface RowTarget {
  issueKey: string;
  field: string;
  notifyUsers?: boolean;
}

export interface RowChange extends RowTarget {
  values: RowValues;
  fieldConfigId?: number;
}

const DATA_URL = '/api/table/data/customField/{customFieldId}/issue/{issueIdOrKey}';
const notifyQuery = (notifyUsers?: boolean) => (notifyUsers === undefined ? undefined : { notifyUsers: String(notifyUsers) });

async function openTable(issueKey: string, wanted: string, fieldConfigId?: number) {
  const table = await tableOnIssue(issueKey, wanted);
  return { ...table, ...(await layoutOf(table.field, table.rows, fieldConfigId)) };
}

/** Adds a row, from values by column name. */
export async function addRow({ issueKey, field, values, fieldConfigId, notifyUsers }: RowChange) {
  const table = await openTable(issueKey, field, fieldConfigId);
  const saved = asRecord(await callStagil({
    method: 'POST', url: DATA_URL, path: { customFieldId: table.field.numericId, issueIdOrKey: issueKey },
    query: notifyQuery(notifyUsers), body: rowBody(table.columns, values),
  }, `${table.field.name} on ${issueKey}`));
  const data = asRecord(saved.data);
  return { issueKey, field: table.field.name, row: shapeRow({ ...data, id: saved.rowId ?? data.id }, table.columns) };
}

/** Changes the given cells of a row, keeping the others as they are. */
export async function updateRow({ issueKey, field, rowId, values, fieldConfigId, notifyUsers }: RowChange & { rowId: number }) {
  const table = await openTable(issueKey, field, fieldConfigId);
  const current = table.rows.find((row) => Number(asRecord(row).id) === rowId);
  if (!current) {
    const ids = table.rows.map((row) => asRecord(row).id).join(', ') || 'none';
    throw new Error(`Row ${rowId} is not in ${table.field.name} on ${issueKey}. Its rows: ${ids}.`);
  }
  const saved = asRecord(await callStagil({
    method: 'PUT', url: `${DATA_URL}/row/{rowId}`, path: { customFieldId: table.field.numericId, issueIdOrKey: issueKey, rowId },
    query: notifyQuery(notifyUsers), body: rowBody(table.columns, values, current),
  }, `Row ${rowId} of ${table.field.name} on ${issueKey}`));
  return { issueKey, field: table.field.name, row: shapeRow({ ...asRecord(saved.data), id: rowId }, table.columns) };
}

/** Ticks or unticks a checklist row. */
export async function checkRow({ issueKey, field, rowId, checked, notifyUsers }: RowTarget & { rowId: number; checked: boolean }) {
  const target = findField(await stagilFields(), field);
  await callStagil({
    method: 'PUT', url: `${DATA_URL}/row/{rowId}/checklist/{checked}`,
    path: { customFieldId: target.numericId, issueIdOrKey: issueKey, rowId, checked: String(checked) }, query: notifyQuery(notifyUsers), body: {},
  }, `Row ${rowId} of ${target.name} on ${issueKey}`);
  return { issueKey, field: target.name, rowId, checked };
}

/** Deletes a row. */
export async function deleteRow({ issueKey, field, rowId, notifyUsers }: RowTarget & { rowId: number }) {
  const target = findField(await stagilFields(), field);
  await callStagil({
    method: 'DELETE', url: `${DATA_URL}/row/{rowId}`, path: { customFieldId: target.numericId, issueIdOrKey: issueKey, rowId }, query: notifyQuery(notifyUsers),
  }, `Row ${rowId} of ${target.name} on ${issueKey}`);
  return { issueKey, field: target.name, rowId, deleted: true };
}

export interface RowCopy {
  fromIssueKey: string;
  toIssueKey: string;
  field?: string;
  notifyUsers?: boolean;
}

/** Copies one table's rows, or every table's, to another issue whose table is still empty. */
export async function copyRows({ fromIssueKey, toIssueKey, field, notifyUsers }: RowCopy) {
  const issues = { fromIssueIdOrKey: fromIssueKey, toIssueIdOrKey: toIssueKey };
  const target = field ? findField(await stagilFields(), field) : undefined;
  await callStagil(target
    ? { method: 'POST', url: '/api/table/clone/customField/{customFieldId}/issue/{fromIssueIdOrKey}/to/{toIssueIdOrKey}', path: { customFieldId: target.numericId, ...issues }, query: notifyQuery(notifyUsers), body: {} }
    : { method: 'POST', url: '/api/table/clone/issue/{fromIssueIdOrKey}/to/{toIssueIdOrKey}', path: issues, query: notifyQuery(notifyUsers), body: {} },
  `STAGIL rows from ${fromIssueKey} to ${toIssueKey}`);
  return { fromIssueKey, toIssueKey, field: target?.name ?? 'every STAGIL table', copied: true };
}
