import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import * as writes from './write-operations.js';

const value = z.union([z.string(), z.number(), z.boolean()]);

const attributes = z.record(z.string().min(1), z.union([value, z.array(value), z.null()]))
  .refine((given) => Object.keys(given).length > 0, 'Give at least one attribute')
  .describe('Attribute values by name, as assets_getObjectTypeAttributes lists them. Text, numbers, yes or no, dates as YYYY-MM-DD and select options as written; a referenced object by key, such as ITSM-12; a person by username or user key; a status by name. A list for an attribute that takes many values.');

const object = z.string().regex(/^(\d+|[A-Za-z][A-Za-z0-9_]*-\d+)$/, 'Expected an object key such as ITSM-123, or its numeric id')
  .describe('The object, by key such as ITSM-123 or by numeric id');

export const assetsWriteSchemas = {
  createObject: {
    objectTypeId: z.number().int().positive().describe('The object type id, from assets_getObjectTypes'),
    attributes,
  },
  updateObject: {
    object,
    attributes: attributes.describe('The attributes to set, by name, as assets_getObjectTypeAttributes lists them; the others stay as they are. Values as for assets_createObject; null clears an attribute.'),
  },
};

export function registerAssetsWriteTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('assets_createObject', {
    description: `Create an Assets object (a CMDB configuration item, such as a server, laptop or business service) in the ${context.instanceType}, from its object type and attribute values by name. Read the type's attributes with assets_getObjectTypeAttributes first; Assets refuses an object without its required ones. Returns the new object's key and values.`,
    inputSchema: z.object(assetsWriteSchemas.createObject),
  }, async ({ objectTypeId, attributes: given }) =>
    respond(() => writes.createObject(objectTypeId, given), 'Error creating Assets object'));

  tools.registerTool('assets_updateObject', {
    description: `Set some attribute values of an Assets object in the ${context.instanceType}, by key or id and attribute name, such as a server's environment, owner or status; the attributes left out stay as they are, and null clears one. Assets keeps each change in the object's history.`,
    inputSchema: z.object(assetsWriteSchemas.updateObject),
  }, async ({ object: key, attributes: given }) =>
    respond(() => writes.updateObject(key, given), 'Error updating Assets object'));
}
