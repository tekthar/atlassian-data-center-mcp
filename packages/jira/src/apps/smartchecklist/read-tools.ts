import { z } from 'zod';
import { formatToolResponse, respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getChecklists, getHistory } from './checklist-operations.js';
import { getAssignedItems, getStatuses, getTemplates } from './lookup-operations.js';
import { smartChecklistToolSchemas as schemas } from './schemas.js';

function registerIssueTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('smartchecklist_getChecklists', {
    description: `Read a Jira issue's Smart Checklists in the ${context.instanceType}, one per tab: each item's text, status (checked, unchecked or crossed out), assignees, whether it is mandatory, and its notes, with how many items are done and how many mandatory ones are still open. Like opening the issue, it gives an issue with no checklist an empty one.`,
    inputSchema: z.object(schemas.getChecklists),
  }, async ({ issueKey }) => respond(() => getChecklists(issueKey), 'Error reading Smart Checklists'));

  tools.registerTool('smartchecklist_getHistory', {
    description: `Read the change history of a Jira issue's Smart Checklists in the ${context.instanceType}, newest first: who changed what and when, with the items before and after, such as an item checked, added, reworded or made mandatory, or a template applied.`,
    inputSchema: z.object(schemas.getHistory),
  }, async ({ issueKey, limit }) => respond(() => getHistory(issueKey, limit), 'Error reading Smart Checklists history'));
}

function registerLookupTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('smartchecklist_getAssignedItems', {
    description: `List the Smart Checklists items assigned to you, or to someone by username, across Jira issues in the ${context.instanceType}, by issue with its status, optionally only in some projects. Smart Checklists shows only issues the caller may browse.`,
    inputSchema: z.object(schemas.getAssignedItems),
  }, async (args) => respond(() => getAssignedItems(args), 'Error listing assigned Smart Checklists items'));

  tools.registerTool('smartchecklist_getStatuses', {
    description: `List the statuses Smart Checklists items can take in a Jira issue or project in the ${context.instanceType}, such as To do, In progress, Done or Skipped, with whether each counts as checked, unchecked or crossed out.`,
    inputSchema: z.object(schemas.getStatuses),
  }, async ({ issueKey, projectKey }) => {
    if (Boolean(issueKey) === Boolean(projectKey)) return formatToolResponse({ success: false, error: 'Give issueKey or projectKey, not both.' });
    return respond(() => getStatuses(issueKey, projectKey), 'Error listing Smart Checklists statuses');
  });

  tools.registerTool('smartchecklist_getTemplates', {
    description: `List a Jira project's Smart Checklists templates in the ${context.instanceType}, or the global ones shared with every project, with each template's items and how often it has been used. Needs Smart Checklists' permission to view templates in the project.`,
    inputSchema: z.object(schemas.getTemplates),
  }, async ({ projectKey, scope, page }) => respond(() => getTemplates(projectKey, scope, page), 'Error listing Smart Checklists templates'));
}

export function registerSmartChecklistReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerIssueTools(tools, context);
  registerLookupTools(tools, context);
}
