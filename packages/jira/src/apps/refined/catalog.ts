import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * Refined's toolset is read-only, off by default, and offered through the tool search once the app is found. Theme,
 * layout and site changes are an administrator's design work and stay out.
 */
export const REFINED_CATALOG: ToolCatalog = {
  toolsets: {
    refined_portal: { description: 'Refined for Jira Service Management: portal sites, categories, the service desks, projects and links in them, and where a request type or service desk appears', default: false },
  },
  tools: {
    refined_getSites: { toolset: 'refined_portal', access: 'read' },
    refined_getCategories: { toolset: 'refined_portal', access: 'read' },
    refined_getSiteStructure: { toolset: 'refined_portal', access: 'read' },
    refined_findInPortal: { toolset: 'refined_portal', access: 'read' },
  },
};
