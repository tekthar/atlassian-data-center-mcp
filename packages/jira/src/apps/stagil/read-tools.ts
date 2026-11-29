import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import * as tables from './read-operations.js';
import { stagilToolSchemas as schemas } from './schemas.js';

export function registerStagilReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('stagil_getIssueTables', {
    description: `List the STAGIL Tables and Checklists fields a Jira issue has in the ${context.instanceType}, such as acceptance criteria, deployment checklists or cost breakdowns: each field's row count and its columns, with their types and select options.`,
    inputSchema: z.object(schemas.getIssueTables),
  }, async ({ issueKey }) => respond(() => tables.getIssueTables(issueKey), 'Error listing STAGIL tables'));

  tools.registerTool('stagil_getTableRows', {
    description: `Read a STAGIL table or checklist on a Jira issue in the ${context.instanceType}: its rows with their ids and cells by column name, and the column sums STAGIL works out. Use it to see what's left on a checklist.`,
    inputSchema: z.object(schemas.getTableRows),
  }, async ({ issueKey, field, fieldConfigId }) => respond(() => tables.getTableRows(issueKey, field, fieldConfigId), 'Error reading STAGIL table'));

  tools.registerTool('stagil_getTableHistory', {
    description: `Get the change history of a STAGIL table or checklist on a Jira issue in the ${context.instanceType}: who added, changed or removed which rows, and each cell's old and new value.`,
    inputSchema: z.object(schemas.getTableHistory),
  }, async ({ issueKey, field, limit }) => respond(() => tables.getTableHistory(issueKey, field, limit ?? 20), 'Error fetching STAGIL table history'));
}
