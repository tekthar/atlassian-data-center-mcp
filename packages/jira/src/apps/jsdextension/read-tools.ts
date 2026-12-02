import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getDynamicForms, getFieldVisibility } from './form-operations.js';
import { jsdExtensionToolSchemas as schemas } from './schemas.js';
import { getPortalVisibility, getRequestTypeVisibility, getSlaVisibility } from './visibility-operations.js';

function registerVisibilityTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('jsdext_getRequestTypeVisibility', {
    description: `See which customer groups each request type of a Jira Service Management portal is restricted to by Extension for Jira Service Management in the ${context.instanceType}, to answer why a customer can't find a request type.`,
    inputSchema: z.object(schemas.projectOnly),
  }, async ({ projectKey }) => respond(() => getRequestTypeVisibility(projectKey), 'Error reading request type visibility'));

  tools.registerTool('jsdext_getPortalVisibility', {
    description: `See which customer groups a Jira Service Management portal, or every portal with a rule, is restricted to by Extension for Jira Service Management in the ${context.instanceType}.`,
    inputSchema: z.object(schemas.portalVisibility),
  }, async ({ projectKey }) => respond(() => getPortalVisibility(projectKey), 'Error reading portal visibility'));

  tools.registerTool('jsdext_getSlaVisibility', {
    description: `See which SLAs of a Jira Service Management project customers see on the portal, and which groups, with Extension for Jira Service Management in the ${context.instanceType}.`,
    inputSchema: z.object(schemas.projectOnly),
  }, async ({ projectKey }) => respond(() => getSlaVisibility(projectKey), 'Error reading SLA visibility'));
}

export function registerJsdExtensionReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerVisibilityTools(tools, context);

  tools.registerTool('jsdext_getFieldVisibility', {
    description: `See which fields of a Jira Service Management project's request types Extension for Jira Service Management shows only to some customer groups, or hides from everyone, on the portal in the ${context.instanceType}.`,
    inputSchema: z.object(schemas.projectOnly),
  }, async ({ projectKey }) => respond(() => getFieldVisibility(projectKey), 'Error reading field visibility'));

  tools.registerTool('jsdext_getDynamicForms', {
    description: `Read a Jira Service Management project's Extension for Jira Service Management dynamic forms in the ${context.instanceType}: for each trigger field, which fields appear on the request form when the customer picks each option, and whether they are required.`,
    inputSchema: z.object(schemas.projectOnly),
  }, async ({ projectKey }) => respond(() => getDynamicForms(projectKey), 'Error reading dynamic forms'));
}
