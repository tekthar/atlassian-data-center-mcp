import { z } from 'zod';

export const MAX_RICH_FILTERS = 50;

const richFilterId = z.number().int().positive().describe('The rich filter id, from richfilters_searchRichFilters');

export const richFiltersToolSchemas = {
  searchRichFilters: {
    query: z.string().min(1).optional().describe('Text the rich filter\'s name contains; omit to list all you can see'),
    startAt: z.number().int().min(0).optional().describe('How many to skip, for the next page (default 0)'),
    maxResults: z.number().int().min(1).max(MAX_RICH_FILTERS).optional()
      .describe(`Rich filters per page (default 25, up to ${MAX_RICH_FILTERS})`),
  },
  getRichFilter: { id: richFilterId },
  getRichFilterDashboards: { id: richFilterId },
  validateJqlClause: {
    jql: z.string().min(1).max(10000)
      .describe('A JQL clause, as used in a static filter or smart filter clause, e.g. priority = High AND resolution is EMPTY'),
  },
};
