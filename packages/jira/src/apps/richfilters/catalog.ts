import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * Rich Filters' toolset is off by default and offered through the tool search once the app is found. It only reads:
 * rich filter definitions, the dashboards that use them, and JQL checked the way Rich Filters checks it.
 */
export const RICH_FILTERS_CATALOG: ToolCatalog = {
  toolsets: {
    richfilters_dashboards: {
      description: 'Rich Filters for Jira Dashboards: rich filters with their saved filter, static, dynamic and smart filters and views, the dashboards that use them, and JQL checks',
      default: false,
    },
  },
  tools: {
    richfilters_searchRichFilters: { toolset: 'richfilters_dashboards', access: 'read' },
    richfilters_getRichFilter: { toolset: 'richfilters_dashboards', access: 'read' },
    richfilters_getRichFilterDashboards: { toolset: 'richfilters_dashboards', access: 'read' },
    richfilters_validateJqlClause: { toolset: 'richfilters_dashboards', access: 'read' },
  },
};
