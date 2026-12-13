import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Default Values' toolset is off by default and offered through the tool search once the app is found. It only reads:
 * what the create screen fills in for a project and issue type, and, for Jira system administrators, the schemes and
 * templates behind it. It never creates an issue or changes a template.
 */
const TOOLSET = 'defaultvalues_templates';

export const DEFAULT_VALUES_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Default Values for \'Create Issue\' screen: what the create screen fills in for a project and issue type, and, for system administrators, the schemes and templates behind it',
      default: false,
    },
  },
  tools: {
    defaultvalues_getCreateDefaults: { toolset: TOOLSET, access: 'read' },
    defaultvalues_getSchemes: { toolset: TOOLSET, access: 'read' },
    defaultvalues_getTemplates: { toolset: TOOLSET, access: 'read' },
  },
};
