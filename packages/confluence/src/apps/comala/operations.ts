import { asArray, asRecord } from '../../tools/context.js';
import { callComala } from './client.js';
import { activityEntry, defined, readConfirmationStatus, reportRow } from './shape.js';
import { documentStatus, spaceWorkflow } from './workflow-shape.js';

/* The status route expands nothing unless asked; these are its expanders, minus the page banner's own extras. */
const STATUS_EXPAND = 'state,states,approvals,actions,tasks';

export interface DocumentSearch {
  spaceKey?: string;
  state?: string;
  workflowName?: string;
  approvalAssignee?: string;
  cql?: string;
  limit?: number;
  start?: number;
}

const quote = (value: string) => `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

/** Extra CQL split into its condition and any ORDER BY, which must come last. */
function splitOrderBy(cql: string): [string, string] {
  const orderAt = cql.search(/\border\s+by\b/i);
  return orderAt < 0 ? [cql.trim(), ''] : [cql.slice(0, orderAt).trim(), ` ${cql.slice(orderAt).trim()}`];
}

/** The CQL for a document search. Without a workflow filter it asks for pages that have a workflow. */
export function documentCql({ spaceKey, state, workflowName, approvalAssignee, cql }: DocumentSearch): string {
  const assignee = approvalAssignee === 'currentUser()' ? approvalAssignee : approvalAssignee && quote(approvalAssignee);
  const clauses = [
    state || workflowName || approvalAssignee ? undefined : 'awphasworkflow = "true"',
    spaceKey && `space = ${quote(spaceKey)}`,
    state && `state = ${quote(state)}`,
    workflowName && `workflowname = ${quote(workflowName)}`,
    assignee && `approvalassignee = ${assignee}`,
  ];
  const [condition, orderBy] = splitOrderBy(cql ?? '');
  if (condition) clauses.push(`(${condition})`);
  return `${clauses.filter(Boolean).join(' AND ')}${orderBy}`;
}

/**
 * Pages by workflow state, workflow, approval assignee or CQL, through Comala's document report. Its search route
 * also saves a report macro's view options when given the macro's page and id, which these tools never send.
 */
export async function searchDocuments(search: DocumentSearch, pageSize: number) {
  const cql = documentCql(search);
  const start = search.start ?? 0;
  const report = asRecord(await callComala(2, {
    method: 'GET', url: '/report/search', query: { cql, start, limit: search.limit ?? pageSize },
  }, 'The document report'));
  return { cql, start, total: report.totalSize, documents: asArray(report.workflowsReportList).map(reportRow) };
}

/** A page's workflow, its state, approvals, tasks and parameters, and what the reader may do next. */
export async function getDocumentStatus(pageId: string) {
  const status = await callComala(1, {
    method: 'GET', url: '/content/{id}/status', path: { id: pageId }, query: { expand: STATUS_EXPAND },
  }, `Page ${pageId}`);
  return documentStatus(pageId, status);
}

export interface ActivityRequest {
  pageId?: string;
  spaceKey?: string;
  from?: string;
  to?: string;
  states?: string[];
  order?: 'newest' | 'oldest';
  limit?: number;
  start?: number;
}

const activityFilters = ({ pageId, spaceKey, from, to, states }: ActivityRequest) => defined({
  scope: pageId ? { pageIds: [Number(pageId)] } : { spaceKeys: [spaceKey] },
  fromDate: from === undefined ? undefined : Date.parse(from),
  toDate: to === undefined ? undefined : Date.parse(to),
  stateNames: states,
});

/** Who did what in a page's workflow, or in every page of a space, newest first unless asked otherwise. */
export async function getDocumentActivity(request: ActivityRequest, pageSize: number) {
  const { pageId, spaceKey } = request;
  if (!pageId === !spaceKey) throw new Error('Give pageId, or spaceKey for every page in a space.');
  const result = asRecord(await callComala(2, {
    method: 'POST',
    url: pageId ? '/documentactivity/pages' : '/documentactivity/spaces',
    body: {
      filters: activityFilters(request),
      sorting: request.order === 'oldest' ? 'asc' : 'desc',
      offset: request.start ?? 0,
      limit: request.limit ?? pageSize,
    },
  }, pageId ? `Page ${pageId}` : `Space ${spaceKey}`));
  const scope = pageId ? { pageId } : { spaceKey };
  return { ...scope, hasMore: result.hasMoreResults === true, activities: asArray(result.activities).map(activityEntry) };
}

/** Who must confirm they read a page, who has, and by when. The route answers 204 when the page asks no one. */
export async function getReadConfirmations(pageId: string) {
  const status = await callComala(2, {
    method: 'GET', url: '/readack/{pageId}', path: { pageId }, query: { expand: 'true' },
  }, `Page ${pageId}`);
  if (status === undefined || status === null || status === '') {
    return { pageId, readConfirmations: null, note: 'This page asks no one to confirm they read it, or you may not see it.' };
  }
  return { pageId, ...readConfirmationStatus(status) };
}

/** The workflows a space has, with their states, approvals and transitions. Space administrators only. */
export async function getSpaceWorkflows(spaceKey: string) {
  const workflows = await callComala(2, { method: 'GET', url: '/space/{spaceKey}', path: { spaceKey } }, `Space ${spaceKey}`);
  return { spaceKey, workflows: asArray(workflows).map(spaceWorkflow) };
}
