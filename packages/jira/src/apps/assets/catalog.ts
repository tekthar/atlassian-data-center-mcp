import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * The Assets toolsets are off by default and offered through the tool search once Assets is found. Assets decides
 * which object schemas each user sees.
 */
export const ASSETS_CATALOG: ToolCatalog = {
  toolsets: {
    assets_schemas: { description: 'Assets, the JSM CMDB (formerly Insight): object schemas, their object types, and each type\'s attributes', default: false },
    assets_objects: { description: 'Assets, the JSM CMDB (formerly Insight): AQL search for configuration items such as services, servers and laptops, one object with what it references and what references it, and its linked Jira issues and history', default: false },
  },
  tools: {
    assets_getSchemas: { toolset: 'assets_schemas', access: 'read' },
    assets_getObjectTypes: { toolset: 'assets_schemas', access: 'read' },
    assets_getObjectTypeAttributes: { toolset: 'assets_schemas', access: 'read' },
    assets_searchObjects: { toolset: 'assets_objects', access: 'read' },
    assets_getObject: { toolset: 'assets_objects', access: 'read' },
    assets_getObjectTickets: { toolset: 'assets_objects', access: 'read' },
    assets_getObjectHistory: { toolset: 'assets_objects', access: 'read' },
  },
};
