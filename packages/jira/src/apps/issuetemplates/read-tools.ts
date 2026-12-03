import { z } from 'zod';
import { formatToolResponse, respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getAvailableTemplates, getCategories, getDefaultTemplates, getTemplates } from './operations.js';
import { issueTemplatesToolSchemas as schemas } from './schemas.js';

const refuse = (error: string) => formatToolResponse({ success: false, error });

function registerTemplateTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('issuetemplates_getTemplates', {
    description: `List the Issue Templates for Jira templates in the ${context.instanceType}, grouped by category, project or issue type, optionally only enabled or disabled ones for Jira or the customer portal. Each template is a Jira issue; read its fields with jira_getIssue.`,
    inputSchema: z.object(schemas.getTemplates),
  }, async (args) => respond(() => getTemplates(args), 'Error listing issue templates'));

  tools.registerTool('issuetemplates_getAvailableTemplates', {
    description: `List the Issue Templates for Jira templates offered when creating an issue in a project (optionally of one issue type), or on an existing issue, in the ${context.instanceType}, by category, as the create dialog's template picker shows them, with whether each is an epic or has sub-tasks.`,
    inputSchema: z.object(schemas.getAvailableTemplates),
  }, async (args) => {
    if (Boolean(args.issueKey) === Boolean(args.projectKey)) return refuse('Give projectKey (with an optional issueTypeId) or issueKey, not both.');
    if (args.issueTypeId && !args.projectKey) return refuse('issueTypeId needs projectKey.');
    return respond(() => getAvailableTemplates(args), 'Error listing available issue templates');
  });
}

function registerSettingTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('issuetemplates_getDefaultTemplates', {
    description: `Get the Issue Templates for Jira default templates of a project in the ${context.instanceType}: for each issue type or service desk request type, the template applied when an issue is created, and the transitions it runs afterwards.`,
    inputSchema: z.object(schemas.getDefaultTemplates),
  }, async ({ projectKey }) => respond(() => getDefaultTemplates(projectKey), 'Error reading default issue templates'));

  tools.registerTool('issuetemplates_getCategories', {
    description: `List the Issue Templates for Jira template categories in the ${context.instanceType}, or the templates in one category, by key and summary.`,
    inputSchema: z.object(schemas.getCategories),
  }, async ({ category }) => respond(() => getCategories(category), 'Error listing issue template categories'));
}

export function registerIssueTemplatesReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerTemplateTools(tools, context);
  registerSettingTools(tools, context);
}
