import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Open API Documentation's toolset is off by default and offered through the tool search once the app is found. It
 * only reads the OpenAPI and Swagger descriptions written into pages' `open-api` macros: it fetches no URL and never
 * reads the credentials a macro keeps.
 */
const TOOLSET = 'openapidocs_specs';

export const OPEN_API_DOCS_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Open API Documentation for Confluence: find the pages that show an OpenAPI or Swagger description, list a page\'s descriptions, and read one\'s summary and operations, an operation\'s parameters, request body and responses, and a schema',
      default: false,
    },
  },
  tools: {
    openapidocs_findPages: { toolset: TOOLSET, access: 'read' },
    openapidocs_listPageSpecs: { toolset: TOOLSET, access: 'read' },
    openapidocs_getSpec: { toolset: TOOLSET, access: 'read' },
    openapidocs_getOperation: { toolset: TOOLSET, access: 'read' },
    openapidocs_getSchema: { toolset: TOOLSET, access: 'read' },
  },
};
