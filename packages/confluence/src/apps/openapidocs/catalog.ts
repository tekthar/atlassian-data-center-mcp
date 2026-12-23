import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Open API Documentation's toolsets are off by default and offered through the tool search once the app is found. The
 * reading one reads the OpenAPI and Swagger descriptions written into pages' `open-api` macros; the editing one
 * replaces such a description, saving the page's next version, which Confluence lets only those who may edit the page
 * do, as with confluence_updateContent. Neither fetches a URL or reads the credentials a macro keeps.
 */
const TOOLSET = 'openapidocs_specs';
const EDIT_TOOLSET = 'openapidocs_edit';

export const OPEN_API_DOCS_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Open API Documentation for Confluence: find the pages that show an OpenAPI or Swagger description, list a page\'s descriptions, and read one\'s summary and operations, an operation\'s parameters, request body and responses, and a schema',
      default: false,
    },
    [EDIT_TOOLSET]: {
      description: 'Open API Documentation for Confluence: replace the OpenAPI or Swagger description a page\'s macro holds, in JSON or YAML, saving the page\'s next version, to keep a page in step with its API',
      default: false,
    },
  },
  tools: {
    openapidocs_findPages: { toolset: TOOLSET, access: 'read' },
    openapidocs_listPageSpecs: { toolset: TOOLSET, access: 'read' },
    openapidocs_getSpec: { toolset: TOOLSET, access: 'read' },
    openapidocs_getOperation: { toolset: TOOLSET, access: 'read' },
    openapidocs_getSchema: { toolset: TOOLSET, access: 'read' },
    openapidocs_updateSpec: { toolset: EDIT_TOOLSET, access: 'write' },
  },
};
