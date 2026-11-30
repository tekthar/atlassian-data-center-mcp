import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import * as activity from './activity-operations.js';
import * as objects from './object-operations.js';
import * as schemaOps from './schema-operations.js';
import { assetsToolSchemas as schemas } from './schemas.js';

function registerSchemaTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('assets_getSchemas', {
    description: `List the Assets (JSM CMDB, formerly Insight) object schemas you may see in the ${context.instanceType}: each schema's id, key, name, and how many object types and objects it holds.`,
    inputSchema: z.object(schemas.getSchemas),
  }, async () => respond(() => schemaOps.getSchemas(), 'Error fetching Assets object schemas'));

  tools.registerTool('assets_getObjectTypes', {
    description: `List an Assets object schema's object types in the ${context.instanceType}, such as Server, Laptop or Business Service: each type's id, parent type and object count. Use the type names in AQL.`,
    inputSchema: z.object(schemas.getObjectTypes),
  }, async ({ schemaId, search }) => respond(() => schemaOps.getObjectTypes(schemaId, search), 'Error fetching Assets object types'));

  tools.registerTool('assets_getObjectTypeAttributes', {
    description: `List an Assets object type's attributes in the ${context.instanceType}: each one's type (text, date, select, user, object reference and so on), which object type it references, and whether it is required, unique, takes many values, or is a system attribute (Key, Created, Updated). Use the attribute names in AQL.`,
    inputSchema: z.object(schemas.getObjectTypeAttributes),
  }, async ({ objectTypeId }) => respond(() => schemaOps.getObjectTypeAttributes(objectTypeId), 'Error fetching Assets attributes'));
}

function registerActivityTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('assets_getObjectTickets', {
    description: `Get the Jira issues linked to an Assets object (a CMDB configuration item) in the ${context.instanceType}, by key or id: each issue's key, title, status, type, priority and reporter's user key, and the JQL Assets gives for the unresolved ones.`,
    inputSchema: z.object(schemas.getObjectTickets),
  }, async ({ object, limit }) => respond(() => activity.getObjectTickets(object, limit), 'Error fetching Assets object issues'));

  tools.registerTool('assets_getObjectHistory', {
    description: `Get an Assets object's change history in the ${context.instanceType}, by key or id, newest first: who changed which attribute, from what to what, and when.`,
    inputSchema: z.object(schemas.getObjectHistory),
  }, async ({ object, limit }) => respond(() => activity.getObjectHistory(object, limit), 'Error fetching Assets object history'));
}

export function registerAssetsReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerSchemaTools(tools, context);
  registerActivityTools(tools, context);
  tools.registerTool('assets_searchObjects', {
    description: `Search Assets objects (JSM CMDB configuration items such as servers, laptops, services and software) in the ${context.instanceType} with AQL, a page at a time: each object's key, label, type and attribute values, and how many match in all.`,
    inputSchema: z.object(schemas.searchObjects),
  }, async (search) => respond(() => objects.searchObjects(search), 'Error searching Assets objects'));

  tools.registerTool('assets_getObject', {
    description: `Get one Assets object (a CMDB configuration item) in the ${context.instanceType} by key such as ITSM-123 or by id: its type, attribute values, the objects it references, and the objects that reference it.`,
    inputSchema: z.object(schemas.getObject),
  }, async ({ object }) => respond(() => objects.getObject(object), 'Error fetching Assets object'));
}
