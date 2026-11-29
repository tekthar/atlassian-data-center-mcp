import { z } from 'zod';
import { invalidInput, respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import { stagilToolSchemas as schemas } from './schemas.js';
import * as rows from './write-operations.js';

function registerRowTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('stagil_addTableRow', {
    description: `Add a row to a STAGIL table or checklist on a Jira issue in the ${context.instanceType}, with cells by column name. See the columns with stagil_getTableRows first.`,
    inputSchema: z.object(schemas.addTableRow),
  }, async (args) => respond(() => rows.addRow(args), 'Error adding STAGIL row'));

  tools.registerTool('stagil_updateTableRow', {
    description: `Change cells of a row in a STAGIL table or checklist on a Jira issue in the ${context.instanceType}, by column name. The row's other cells stay as they are. Find the row id with stagil_getTableRows.`,
    inputSchema: z.object(schemas.updateTableRow),
  }, async (args) => respond(() => rows.updateRow(args), 'Error changing STAGIL row'));

  tools.registerTool('stagil_checkTableRow', {
    description: `Tick or untick an item of a STAGIL checklist on a Jira issue in the ${context.instanceType}. Find the row id with stagil_getTableRows.`,
    inputSchema: z.object(schemas.checkTableRow),
  }, async (args) => respond(() => rows.checkRow(args), 'Error ticking STAGIL checklist item'));

  tools.registerTool('stagil_deleteTableRow', {
    description: `Delete a row from a STAGIL table or checklist on a Jira issue in the ${context.instanceType}. It can't be undone.`,
    inputSchema: z.object(schemas.deleteTableRow),
  }, async (args) => respond(() => rows.deleteRow(args), 'Error deleting STAGIL row'));
}

export function registerStagilWriteTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerRowTools(tools, context);
  tools.registerTool('stagil_copyTableRows', {
    description: `Copy the rows of a STAGIL table, or of every STAGIL table, from one Jira issue to another in the ${context.instanceType}. STAGIL copies only into tables that are still empty on the target issue, and copies one field only between issues that use the same configuration of it.`,
    inputSchema: z.object(schemas.copyTableRows),
  }, async (args) => {
    if (args.fromIssueKey.toUpperCase() === args.toIssueKey.toUpperCase()) return invalidInput('fromIssueKey and toIssueKey must be different issues.');
    return respond(() => rows.copyRows(args), 'Error copying STAGIL rows');
  });
}
