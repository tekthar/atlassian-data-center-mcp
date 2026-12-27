import { z } from 'zod';
import { METHODS } from './endpoints.js';

const pageId = z.string().regex(/^\d{1,19}$/, 'Expected a page id such as 98765')
  .describe('The page or blog post that shows the description');
const spec = z.number().int().min(1).max(1000)
  .describe('The description\'s place on the page, from 1, as openapidocs_listPageSpecs gives it');

export const openApiDocsToolSchemas = {
  findPages: {
    spaceKey: z.string().regex(/^~?[A-Za-z0-9_-]{1,255}$/, 'Expected a space key such as DOCS').optional()
      .describe('Only pages in this space, e.g. "DOCS"'),
    title: z.string().min(1).max(255).optional().describe('Text in the page\'s title'),
    limit: z.number().int().min(1).max(100).optional().describe('Most pages to return (default: the server page size)'),
    start: z.number().int().min(0).optional().describe('How many pages to skip, for the next page of results'),
  },
  listPageSpecs: {
    pageId: pageId.describe('The page or blog post whose OpenAPI descriptions to list'),
  },
  getSpec: {
    pageId,
    spec,
    tag: z.string().trim().min(1).max(200).optional().describe('Only operations with this tag, e.g. "pets"'),
    pathContains: z.string().trim().min(1).max(500).optional()
      .describe('Only operations whose path holds this text, e.g. "/orders"'),
    startAt: z.number().int().min(0).optional().describe('How many operations to skip, for the next page'),
    maxResults: z.number().int().min(1).max(500).optional()
      .describe('Most operations to return (default: the server page size)'),
  },
  getOperation: {
    pageId,
    spec,
    path: z.string().min(1).max(2000)
      .describe('The operation\'s path as openapidocs_getSpec gives it, e.g. "/pets/{petId}"'),
    method: z.enum(METHODS).describe('The operation\'s HTTP method, in lower case, e.g. "get"'),
  },
  getSchema: {
    pageId,
    spec,
    name: z.string().min(1).max(500).describe('The schema\'s name as openapidocs_getSpec lists it, e.g. "Pet"'),
  },
  updateSpec: {
    pageId,
    spec,
    description: z.string().min(1).max(10_000_000)
      .describe('The new OpenAPI 3 or Swagger 2 description, written in JSON or YAML, as the page should show it'),
    pageVersion: z.number().int().min(1).optional()
      .describe('The page version you read it at; if the page has moved on since, nothing is saved'),
    versionMessage: z.string().trim().min(1).max(500).optional()
      .describe('A note for the page\'s version history, e.g. "API 2.4.0"'),
  },
};
