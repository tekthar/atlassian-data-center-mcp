import { asArray, asRecord } from '../../tools/context.js';
import { callRichFilters } from './client.js';
import { defined, describeRichFilter, describeSavedFilter, personOf } from './describe.js';

/*
 * RichFiltersResource under /rich-filters. GET /search answers a RichFilterListBean (results, startAt, maxResults,
 * total with showTotal, hasMoreElements). GET /{id} answers the whole RichFilterOutputBean, smart filter clauses
 * included; it records the rich filter as used only when updateUsedDate=true, which these tools never send.
 * GET /{id}/dashboards answers { dashboards, timedOut }. GET /validate-jql-clause answers { error, milliseconds }.
 */

export interface RichFilterSearch {
  query?: string;
  startAt: number;
  maxResults: number;
}

/** The rich filters you can see, by name, a page at a time. */
export async function searchRichFilters({ query, startAt, maxResults }: RichFilterSearch) {
  const found = asRecord(await callRichFilters({
    method: 'GET', url: '/rich-filters/search', query: defined({ q: query, startAt, maxResults, showTotal: true }),
  }, 'The rich filter search'));
  return defined({
    total: found.total,
    startAt: found.startAt ?? startAt,
    hasMore: found.hasMoreElements,
    richFilters: asArray(found.results).map(asRecord).map((result) => defined({
      id: result.id,
      name: result.name,
      savedFilter: result.jiraFilter ? describeSavedFilter(result.jiraFilter) : undefined,
      administrators: asArray(result.administrators).map(personOf),
    })),
  });
}

/** One rich filter's definition, without marking it as used. */
export async function getRichFilter(id: number) {
  return describeRichFilter(await callRichFilters({ method: 'GET', url: '/rich-filters/{id}', path: { id } }, `Rich filter ${id}`));
}

/** The dashboards whose gadgets use a rich filter. */
export async function getRichFilterDashboards(id: number) {
  const found = asRecord(await callRichFilters({ method: 'GET', url: '/rich-filters/{id}/dashboards', path: { id } }, `Rich filter ${id}`));
  return defined({
    id,
    dashboards: asArray(found.dashboards).map(asRecord).map((dashboard) =>
      defined({ id: dashboard.id, name: dashboard.name, owner: personOf(dashboard.owner) })),
    incomplete: found.timedOut === true ? true : undefined,
  });
}

/** Checks a JQL clause the way Rich Filters checks a static filter or smart filter clause. */
export async function validateJqlClause(jql: string) {
  const result = asRecord(await callRichFilters({ method: 'GET', url: '/rich-filters/validate-jql-clause', query: { jql } }, 'The JQL check'));
  return defined({ jql, valid: !result.error, error: result.error });
}
