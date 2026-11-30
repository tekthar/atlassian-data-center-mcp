import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import * as richFilters from './operations.js';
import { richFiltersToolSchemas as schemas } from './schemas.js';

export function registerRichFiltersReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('richfilters_searchRichFilters', {
    description: `Find the rich filters behind Rich Filters for Jira Dashboards gadgets in the ${context.instanceType}, by name: each one's id, its base saved filter and its administrators. Then read one with richfilters_getRichFilter.`,
    inputSchema: z.object(schemas.searchRichFilters),
  }, async ({ query, startAt, maxResults }) =>
    respond(() => richFilters.searchRichFilters({ query, startAt: startAt ?? 0, maxResults: maxResults ?? 25 }), 'Error searching rich filters'));

  tools.registerTool('richfilters_getRichFilter', {
    description: `Explain a Rich Filters dashboard number in the ${context.instanceType}: read the rich filter behind it, with its base saved filter's JQL, its static filters and smart filter clauses with their JQL, its dynamic filters, views and queues. Run the JQL with jira_searchIssues to check a count. Rich Filters checks JQL only when it is saved, so a clause naming a field deleted since still reads as valid: check one that looks wrong with richfilters_validateJqlClause.`,
    inputSchema: z.object(schemas.getRichFilter),
  }, async ({ id }) => respond(() => richFilters.getRichFilter(id), 'Error fetching rich filter'));

  tools.registerTool('richfilters_getRichFilterDashboards', {
    description: `List the Jira dashboards whose Rich Filters gadgets use a rich filter in the ${context.instanceType}.`,
    inputSchema: z.object(schemas.getRichFilterDashboards),
  }, async ({ id }) => respond(() => richFilters.getRichFilterDashboards(id), 'Error fetching rich filter dashboards'));

  tools.registerTool('richfilters_validateJqlClause', {
    description: `Check a JQL clause the way Rich Filters for Jira Dashboards checks a static filter or smart filter clause in the ${context.instanceType}, and say why it is invalid if it is.`,
    inputSchema: z.object(schemas.validateJqlClause),
  }, async ({ jql }) => respond(() => richFilters.validateJqlClause(jql), 'Error checking JQL'));
}
