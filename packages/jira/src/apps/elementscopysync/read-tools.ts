import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getDataPanels, getFieldMappings, getOperation, getOperations, getSynchronisations } from './operations.js';
import { copySyncToolSchemas as schemas } from './schemas.js';

const ADMIN = 'For Jira administrators, as on Elements Copy & Sync\'s administration pages. Ids from another Jira or Confluence, reached through an application link, are given as they are.';

function registerOperationTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('elementscopysync_getOperations', {
    description: `List Elements Copy & Sync's operations in the ${context.instanceType}, the copy actions offered on issues: each one's id, name and label, whether it shows as a menu item or a button, what it creates (an issue in this Jira or another, or a Confluence page), in which project and of which type, how the new issue is linked, its field mapping, and where it is offered and to whom (projects, JQL, groups, roles or users). Start here: elementscopysync_getOperation reads one in full. ${ADMIN}`,
    inputSchema: z.object(schemas.getOperations),
  }, async ({ query }) => respond(() => getOperations(query), 'Error listing Elements Copy & Sync operations'));

  tools.registerTool('elementscopysync_getOperation', {
    description: `Read one Elements Copy & Sync operation in the ${context.instanceType} in full: all of elementscopysync_getOperations' summary, and what it copies (attachments, comments, issue links of which types, Confluence links), whether it makes one issue per value of a field, where watchers come from, which fields of the source issue it sets, and its field or page mapping: the fields copied field to field, and the Velocity templates that fill the others. Use it to find why a copied issue got a value. ${ADMIN}`,
    inputSchema: z.object(schemas.getOperation),
  }, async ({ operationId }) => respond(() => getOperation(operationId), 'Error reading the Elements Copy & Sync operation'));
}

function registerConfigurationTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('elementscopysync_getSynchronisations', {
    description: `List Elements Copy & Sync's synchronisations in the ${context.instanceType}, which keep linked issues alike: each one's id, name and whether it is on, the link types it follows, its source and target JQL, its field mapping, whether it copies edits, deletions, the issue type, attachments and comments (which ones, with what visibility and author), whether it follows links in cascade, the user it acts as and the users and groups it excludes. Use it to find why a field or comment changed on a linked issue. ${ADMIN}`,
    inputSchema: z.object(schemas.getSynchronisations),
  }, async ({ query }) => respond(() => getSynchronisations(query), 'Error listing Elements Copy & Sync synchronisations'));

  tools.registerTool('elementscopysync_getFieldMappings', {
    description: `Read Elements Copy & Sync's mappings in the ${context.instanceType}: Jira field mappings, the fields an operation or synchronisation copies field to field and the Velocity templates that fill others, and Confluence page mappings, how a page's title, body and labels are written from an issue. ${ADMIN}`,
    inputSchema: z.object(schemas.getFieldMappings),
  }, async ({ mappingId, kind }) => respond(() => getFieldMappings(mappingId, kind), 'Error reading Elements Copy & Sync mappings'));

  tools.registerTool('elementscopysync_getDataPanels', {
    description: `List Elements Copy & Sync's data panels in the ${context.instanceType}, which list issues or Confluence pages related to an issue: each one's title, where it shows (issue view, board, customer portal), in which projects and when, the JQL or CQL it lists with, the link types, columns and totals, the operations it offers, and whether it shows issues the viewer may not link. ${ADMIN}`,
    inputSchema: z.object(schemas.getDataPanels),
  }, async () => respond(() => getDataPanels(), 'Error listing Elements Copy & Sync data panels'));
}

export function registerCopySyncReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerOperationTools(tools, context);
  registerConfigurationTools(tools, context);
}
