import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Canned Responses' toolset is off by default and offered through the tool search once the app is found. It only
 * reads: the reply templates the app offers the caller, their own, the global ones and a project's, and one
 * template's text. It never creates, changes, imports or deletes a template, or changes the app's settings.
 */
const TOOLSET = 'cannedresponses_templates';

export const CANNED_RESPONSES_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Canned Responses Pro Templates for Jira: the reply templates offered to you, your own, the global ones and a project\'s, and their text',
      default: false,
    },
  },
  tools: {
    cannedresponses_listTemplates: { toolset: TOOLSET, access: 'read' },
    cannedresponses_getTemplate: { toolset: TOOLSET, access: 'read' },
  },
};
