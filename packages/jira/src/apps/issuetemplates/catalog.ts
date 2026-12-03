import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * Issue Templates' toolset is off by default and offered through the tool search once the app is found. It only
 * reads: the templates and how they are grouped, which ones are offered when creating an issue of a type in a project,
 * the default templates, and categories. A template's content is a Jira issue, which the Jira tools read.
 */
const TOOLSET = 'issuetemplates_templates';

export const ISSUE_TEMPLATES_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Issue Templates for Jira: the issue templates by category, project or issue type, the templates offered when creating an issue of a type in a project, default templates, and template categories',
      default: false,
    },
  },
  tools: {
    issuetemplates_getTemplates: { toolset: TOOLSET, access: 'read' },
    issuetemplates_getAvailableTemplates: { toolset: TOOLSET, access: 'read' },
    issuetemplates_getDefaultTemplates: { toolset: TOOLSET, access: 'read' },
    issuetemplates_getCategories: { toolset: TOOLSET, access: 'read' },
  },
};
