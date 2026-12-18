import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Easy Templates' toolset is off by default and offered through the tool search once the app is found. It only reads
 * the templates the caller may see and the issues they create; it never creates issues from them, records a use, or
 * creates, changes or deletes a template.
 */
const TOOLSET = 'easytemplates_templates';

export const EASY_TEMPLATES_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Easy Templates: issue templates, the issues each creates with their field values, '
        + 'and the variables it asks for',
      default: false,
    },
  },
  tools: {
    easytemplates_listTemplates: { toolset: TOOLSET, access: 'read' },
    easytemplates_getTemplate: { toolset: TOOLSET, access: 'read' },
  },
};
