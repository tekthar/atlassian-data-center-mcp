import { z } from 'zod';

const issueKey = z.string().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'Expected a Jira issue key such as PROJ-12').describe('The issue, e.g. PROJ-12');
const field = z.string().min(1).describe('The STAGIL table or checklist field, by name (e.g. "Acceptance criteria") or id (customfield_10200). stagil_getIssueTables lists an issue\'s');
const rowId = z.number().int().positive().describe('The row id, from stagil_getTableRows');
const fieldConfigId = z.number().int().positive().optional()
  .describe('The field configuration whose columns apply, only when stagil_getIssueTables lists several for this field and the issue has no rows yet');
const notifyUsers = z.boolean().optional().describe('Send Jira\'s issue-updated notification (default: the field\'s own STAGIL setting)');
const values = z.record(z.string(), z.unknown()).refine((value) => Object.keys(value).length > 0, 'Give at least one column')
  .describe('Cells by column name, from stagil_getTableRows. Text and numbers as they are; dates as yyyy-MM-dd; a checkbox as true or false; a select column by option name, or several as a list; a user column by Jira user key. Formula columns are worked out by STAGIL');

export const stagilToolSchemas = {
  getIssueTables: { issueKey },
  getTableRows: { issueKey, field, fieldConfigId },
  getTableHistory: {
    issueKey,
    field,
    limit: z.number().int().min(1).max(200).optional().describe('Changes to return (default 20, up to 200)'),
  },
  addTableRow: { issueKey, field, values, fieldConfigId, notifyUsers },
  updateTableRow: { issueKey, field, rowId, values, fieldConfigId, notifyUsers },
  checkTableRow: {
    issueKey,
    field,
    rowId,
    checked: z.boolean().describe('true ticks the checklist item, false unticks it'),
    notifyUsers,
  },
  deleteTableRow: { issueKey, field, rowId, notifyUsers },
  copyTableRows: {
    fromIssueKey: issueKey.describe('The issue to copy rows from'),
    toIssueKey: issueKey.describe('The issue to copy them to'),
    field: field.optional().describe('Only this STAGIL field, by name or id. Leave out to copy every STAGIL table'),
    notifyUsers,
  },
};
