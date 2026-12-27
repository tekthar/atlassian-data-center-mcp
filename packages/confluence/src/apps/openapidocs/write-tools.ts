import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { ConfluenceToolContext } from '../../tools/context.js';
import { updateSpec } from './edit.js';
import { openApiDocsToolSchemas as schemas } from './schemas.js';

export function registerOpenApiDocsWriteTools(tools: PolicyRegistrar, context: ConfluenceToolContext): void {
  tools.registerTool('openapidocs_updateSpec', {
    description: `Replace the OpenAPI or Swagger description an Open API Documentation macro holds on a page or blog post in the ${context.instanceType}, by its place on the page as openapidocs_listPageSpecs gives it, saving the page's next version. The new description, in JSON or YAML, must be a readable OpenAPI 3 or Swagger 2 description. Only that macro's description changes: the rest of the page and the macro's settings stay as they are. A macro that shows a description from a URL is refused. Pass pageVersion to save only if nobody changed the page since you read it. Needs permission to edit the page.`,
    inputSchema: z.object(schemas.updateSpec),
  }, async (args) => respond(() => updateSpec(args), 'Error replacing the OpenAPI description'));
}
