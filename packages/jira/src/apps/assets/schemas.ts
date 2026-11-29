import { z } from 'zod';

export const MAX_OBJECTS = 50;

const object = z.string().regex(/^(\d+|[A-Za-z][A-Za-z0-9_]*-\d+)$/, 'Expected an object key such as ITSM-123, or its numeric id')
  .describe('The object, by key such as ITSM-123 or by numeric id');

export const assetsToolSchemas = {
  getSchemas: {},
  getObjectTypes: {
    schemaId: z.number().int().positive().describe('The object schema id, from assets_getSchemas'),
    search: z.string().min(1).optional().describe('Only object types whose name contains this'),
  },
  getObjectTypeAttributes: {
    objectTypeId: z.number().int().positive().describe('The object type id, from assets_getObjectTypes'),
  },
  searchObjects: {
    aql: z.string().min(1).describe('An AQL query, e.g. objectType = "Laptop" AND Owner = currentUser(), or Name like web'),
    schemaId: z.number().int().positive().optional().describe('Only objects in this object schema'),
    page: z.number().int().min(1).optional().describe('Page number, from 1 (default 1)'),
    perPage: z.number().int().min(1).max(MAX_OBJECTS).optional().describe(`Objects per page (default 25, up to ${MAX_OBJECTS})`),
  },
  getObject: { object },
  getObjectTickets: {
    object,
    limit: z.number().int().min(1).max(200).optional().describe('Issues to list (default 50, up to 200)'),
  },
  getObjectHistory: {
    object,
    limit: z.number().int().min(1).max(200).optional().describe('Changes to list, newest first (default 50, up to 200)'),
  },
};
