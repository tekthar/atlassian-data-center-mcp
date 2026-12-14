import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Elements Copy & Sync's toolset is off by default and offered through the tool search once the app is found. It only
 * reads, for Jira administrators: the operations that copy an issue into another issue or a Confluence page, the
 * synchronisations that keep linked issues alike, the field and page mappings they use, and the data panels. It never
 * runs an operation or changes the configuration, and checks that the caller is a Jira administrator when run.
 */
const TOOLSET = 'elementscopysync_configuration';

export const COPY_SYNC_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Elements Copy & Sync, for administrators: the operations that copy issues to other projects, Jira instances or Confluence pages, the synchronisations that keep linked issues alike, their field mappings, and the data panels',
      default: false,
    },
  },
  tools: {
    elementscopysync_getOperations: { toolset: TOOLSET, access: 'read' },
    elementscopysync_getOperation: { toolset: TOOLSET, access: 'read' },
    elementscopysync_getSynchronisations: { toolset: TOOLSET, access: 'read' },
    elementscopysync_getFieldMappings: { toolset: TOOLSET, access: 'read' },
    elementscopysync_getDataPanels: { toolset: TOOLSET, access: 'read' },
  },
};
