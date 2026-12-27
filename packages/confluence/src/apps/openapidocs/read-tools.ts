import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { ConfluenceToolContext } from '../../tools/context.js';
import { findMacroPages } from '../macro-pages.js';
import { getOperation, getSchema, getSpec, listPageSpecs } from './operations.js';
import { OPEN_API_MACRO } from './page.js';
import { openApiDocsToolSchemas as schemas } from './schemas.js';

export function registerOpenApiDocsReadTools(tools: PolicyRegistrar, context: ConfluenceToolContext): void {
  tools.registerTool('openapidocs_findPages', {
    description: `Find the pages and blog posts in the ${context.instanceType} that show an OpenAPI or Swagger description with the Open API Documentation macro, newest change first, optionally in one space or by title. Only pages you may see are found. List a page's descriptions with openapidocs_listPageSpecs.`,
    inputSchema: z.object(schemas.findPages),
  }, async (search) => respond(() => findMacroPages(OPEN_API_MACRO, search, context.getPageSize()),
    'Error finding pages with OpenAPI descriptions'));

  tools.registerTool('openapidocs_listPageSpecs', {
    description: `List the OpenAPI and Swagger descriptions a page or blog post in the ${context.instanceType} shows with the Open API Documentation macro, in page order: for each, its title, version and number of operations when it is written into the page, or only the host of the URL the reader's browser fetches it from, which these tools never fetch. Needs permission to see the page.`,
    inputSchema: z.object(schemas.listPageSpecs),
  }, async ({ pageId }) =>
    respond(() => listPageSpecs(pageId), 'Error listing the page\'s OpenAPI descriptions'));

  tools.registerTool('openapidocs_getSpec', {
    description: `Read an OpenAPI or Swagger description written into a page in the ${context.instanceType}: its title, version, description, servers' hosts, tags, security schemes by name and type, and named schemas, and its operations (method, path, summary, operationId, tags), optionally only those with a tag or whose path holds some text, a page at a time. Read one operation with openapidocs_getOperation and one schema with openapidocs_getSchema. Needs permission to see the page.`,
    inputSchema: z.object(schemas.getSpec),
  }, async (search) =>
    respond(() => getSpec(search, context.getPageSize()), 'Error reading the OpenAPI description'));

  tools.registerTool('openapidocs_getOperation', {
    description: `Read one operation of an OpenAPI or Swagger description written into a page in the ${context.instanceType}, by its path and method: its description, its parameters with where they go, their types and whether they are required, its request body and responses with their media types and schema types, and the security schemes it asks for by name. Examples are left out. Needs permission to see the page.`,
    inputSchema: z.object(schemas.getOperation),
  }, async (args) =>
    respond(() => getOperation(args), 'Error reading the OpenAPI operation'));

  tools.registerTool('openapidocs_getSchema', {
    description: `Read one named schema of an OpenAPI or Swagger description written into a page in the ${context.instanceType}: its type, description, the schemas it extends, and its properties with their types, whether they are required, their descriptions and allowed values. Schemas it refers to are named, and can be read the same way. Examples are left out. Needs permission to see the page.`,
    inputSchema: z.object(schemas.getSchema),
  }, async (args) =>
    respond(() => getSchema(args), 'Error reading the OpenAPI schema'));
}
