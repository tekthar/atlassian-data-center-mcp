import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getSchemes, getTemplates } from './config-operations.js';
import { getCreateDefaults } from './defaults-operations.js';
import { defaultValuesToolSchemas as schemas } from './schemas.js';

const ADMIN = 'Default Values answers Jira system administrators only.';

export function registerDefaultValuesReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('defaultvalues_getCreateDefaults', {
    description: `Read what Default Values for 'Create Issue' screen fills in on the create screen for a project and issue type in the ${context.instanceType}: the summary, description, environment, due date, labels, versions, components, assignee, security level, estimates and custom field values, as the screen shows them, with dates worked out. Use it to find why a new issue's field was pre-filled. Needs permission to create issues in the project.`,
    inputSchema: z.object(schemas.getCreateDefaults),
  }, async ({ projectKey, issueTypeId }) => respond(() => getCreateDefaults(projectKey, issueTypeId), 'Error reading Default Values defaults'));

  tools.registerTool('defaultvalues_getSchemes', {
    description: `List the Default Values schemes in the ${context.instanceType}: each one's projects, and which template fills in the create screen for each issue type, or for all other issue types. "All Unmapped Projects" is the scheme for projects given none. Give a project to see only the scheme that applies to it. ${ADMIN}`,
    inputSchema: z.object(schemas.getSchemes),
  }, async ({ projectKey }) => respond(() => getSchemes(projectKey), 'Error listing Default Values schemes'));

  tools.registerTool('defaultvalues_getTemplates', {
    description: `Read the Default Values templates in the ${context.instanceType}: each one's name, the schemes and issue types that use it, and the values it fills in, as stored, so a date such as {currentdate+7} is the expression the create screen works out. ${ADMIN}`,
    inputSchema: z.object(schemas.getTemplates),
  }, async ({ query, templateId }) => respond(() => getTemplates(query, templateId), 'Error reading Default Values templates'));
}
