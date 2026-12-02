import { asArray, asRecord } from '../../tools/context.js';
import { callJwt } from './client.js';
import { defined, isoTime, jwtDateTime, settings, text } from './shape.js';
import type { FUNCTION_KINDS } from './schemas.js';

/*
 * GET /auditlog/logs (AuditLogRest.searchLogEntries) answers { entries, totalItems, maxResults, page }, written by
 * Jackson. `page` counts from 0: the offset is page × maxResults. `from` and `to` are parsed as
 * "yyyy-MM-dd HH:mm:ss Z", `onlyErrors` keeps the ERROR status, `searchTerms` are matched against the user key, issue
 * key and the function's label and category (a username is first turned into its key), `searchCategories` are
 * postFunction, condition or validator, and `sort` "-date" is newest first. Each entry (AuditLogResponse) has `id`,
 * `createdDate`, `status`, `featureName`, `category`, `issueKey`, `user` ({ value: key, description: name }),
 * `errorMessage`, `description`, `configurationId`, `contextInformation` and `configuration`.
 */

export interface AuditLogSearch {
  search?: string[];
  kinds?: Array<typeof FUNCTION_KINDS[number]>;
  onlyErrors?: boolean;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
  withConfiguration?: boolean;
}

const DEFAULT_LIMIT = 25;

function describeEntry(value: unknown, withConfiguration: boolean) {
  const entry = asRecord(value);
  const user = asRecord(entry.user);
  const feature = asRecord(entry.featureInfo);
  return defined({
    id: entry.id,
    at: isoTime(entry.createdDate),
    status: entry.status,
    function: entry.featureName ?? feature.label,
    kind: entry.category ?? feature.category,
    issueKey: entry.issueKey,
    user: user.description ?? user.value ?? entry.userKey,
    error: text(entry.errorMessage) ?? entry.errorMessageKey,
    description: text(entry.description),
    configurationId: entry.configurationId,
    context: settings(entry.contextInformation),
    configuration: withConfiguration ? settings(entry.configuration) : undefined,
  });
}

/** What Jira Workflow Toolbox's post-functions, conditions and validators did, newest first. */
export async function searchAuditLog(search: AuditLogSearch) {
  const page = search.page ?? 0;
  const limit = search.limit ?? DEFAULT_LIMIT;
  const answer = asRecord(await callJwt({
    method: 'GET',
    url: '/auditlog/logs',
    query: defined({
      from: jwtDateTime(search.from), to: jwtDateTime(search.to), onlyErrors: search.onlyErrors,
      searchTerms: search.search, searchCategories: search.kinds, page, maxResults: limit, sort: '-date',
    }),
  }, 'Jira Workflow Toolbox\'s audit log'));
  const entries = asArray(answer.entries).map((entry) => describeEntry(entry, Boolean(search.withConfiguration)));
  const total = typeof answer.totalItems === 'number' ? answer.totalItems : undefined;
  return defined({
    total,
    page,
    nextPage: total !== undefined && (page + 1) * limit < total ? page + 1 : undefined,
    entries,
  });
}
