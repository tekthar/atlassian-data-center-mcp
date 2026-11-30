import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * The Assets toolsets are off by default and offered through the tool search once Assets is found. Assets decides
 * which object schemas each user sees and who may change their objects, with its own schema roles, which Jira's
 * permission list doesn't report; so the writes are ungated, like Zephyr's.
 */
export const ASSETS_CATALOG: ToolCatalog = {
  toolsets: {
    assets_schemas: { description: 'Assets, the JSM CMDB (formerly Insight): object schemas, their object types, and each type\'s attributes', default: false },
    assets_objects: { description: 'Assets, the JSM CMDB (formerly Insight): AQL search for configuration items such as services, servers and laptops, one object with what it references and what references it, its linked Jira issues and history, and creating and updating objects', default: false },
  },
  tools: {
    assets_getSchemas: { toolset: 'assets_schemas', access: 'read' },
    assets_getObjectTypes: { toolset: 'assets_schemas', access: 'read' },
    assets_getObjectTypeAttributes: { toolset: 'assets_schemas', access: 'read' },
    assets_searchObjects: { toolset: 'assets_objects', access: 'read' },
    assets_getObject: { toolset: 'assets_objects', access: 'read' },
    assets_getObjectTickets: { toolset: 'assets_objects', access: 'read' },
    assets_getObjectHistory: { toolset: 'assets_objects', access: 'read' },
    assets_createObject: { toolset: 'assets_objects', access: 'write' },
    assets_updateObject: { toolset: 'assets_objects', access: 'write' },
  },
};
