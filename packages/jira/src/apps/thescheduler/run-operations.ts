import { asArray, asRecord } from '../../tools/context.js';
import type { AppRequest } from '../request.js';
import { callTheScheduler, projectIdOf } from './client.js';
import { defined, describeRun, describeUpcomingRun } from './shape.js';

/*
 * Upcoming runs come from /execution/upcoming and past runs from /execution/history, both as { entries,
 * limitReached }. Each has an amount-limit route taking `limit` and a date-limit route taking a day as `date`
 * (YYYY-MM-DD, read in the reader's Jira time zone), where The Scheduler caps the count with its own setting. Without
 * a project, upcoming runs cover every project the reader may browse scheduled issues in, while the history answers
 * Jira administrators only. For one scheduled issue the routes are POSTs whose body lists scheduled issue ids; they
 * only read. Failed runs, FAILED or INCOMPLETE, have their own routes, whose date-limit form takes `dateSince` as
 * epoch milliseconds, sent here as the day's start in UTC.
 */

const DEFAULT_RUNS = 20;
const FAILED_RESULTS = new Set(['FAILED', 'INCOMPLETE']);

export interface RunQuery {
  projectKey?: string;
  scheduledIssueId?: number;
  maxResults?: number;
}

export interface HistoryQuery extends RunQuery {
  since?: string;
  failedOnly?: boolean;
}

const projectIdFor = (query: RunQuery) =>
  (query.projectKey && query.scheduledIssueId === undefined ? projectIdOf(query.projectKey) : Promise.resolve(undefined));

const forOne = (url: string, id: number, query: Record<string, unknown>): AppRequest =>
  ({ method: 'POST', url, query, body: [id] });

function upcomingRequest(query: RunQuery & { until?: string }, projectId?: number): AppRequest {
  const limit = query.maxResults ?? DEFAULT_RUNS;
  if (query.scheduledIssueId !== undefined) {
    return query.until
      ? forOne('/execution/upcoming/date-limit/selected', query.scheduledIssueId, { date: query.until })
      : forOne('/execution/upcoming/amount-limit/selected', query.scheduledIssueId, { limit });
  }
  return query.until
    ? { method: 'GET', url: '/execution/upcoming/date-limit', query: { date: query.until, projectId } }
    : { method: 'GET', url: '/execution/upcoming/amount-limit', query: { projectId, limit } };
}

const dayStart = (day: string) => Date.parse(`${day}T00:00:00Z`);

function failedRequest(query: HistoryQuery, limit: number, projectId?: number): AppRequest {
  const since = query.since ? { dateSince: dayStart(query.since) } : { limit };
  const route = query.since ? '/execution/history/failed/date-limit' : '/execution/history/failed/amount-limit';
  return projectId === undefined
    ? { method: 'GET', url: route, query: since }
    : { method: 'GET', url: `${route}/project/{projectId}`, path: { projectId }, query: since };
}

function historyRequest(query: HistoryQuery, projectId?: number): AppRequest {
  const limit = query.maxResults ?? DEFAULT_RUNS;
  if (query.scheduledIssueId !== undefined) {
    return query.since
      ? forOne('/execution/history/selected/date-limit', query.scheduledIssueId, { date: query.since })
      : forOne('/execution/history/selected/amount-limit', query.scheduledIssueId, { limit });
  }
  if (query.failedOnly) return failedRequest(query, limit, projectId);
  return query.since
    ? { method: 'GET', url: '/execution/history/date-limit', query: { projectId, date: query.since } }
    : { method: 'GET', url: '/execution/history/amount-limit', query: { projectId, limit } };
}

const subjectOf = (query: RunQuery) =>
  (query.scheduledIssueId !== undefined ? `Scheduled issue ${query.scheduledIssueId}` : query.projectKey ? `Project ${query.projectKey}` : 'The run list');

/** The runs The Scheduler answered, cut at maxResults, with whether it stopped at its own cap. */
async function readEntries(request: AppRequest, query: RunQuery) {
  const answer = asRecord(await callTheScheduler(request, subjectOf(query)));
  const entries = asArray(answer.entries);
  const max = query.maxResults ?? DEFAULT_RUNS;
  return { entries: entries.slice(0, max), moreAvailable: answer.limitReached === true || entries.length > max ? true : undefined };
}

export async function getUpcomingRuns(query: RunQuery & { until?: string }) {
  const { entries, moreAvailable } = await readEntries(upcomingRequest(query, await projectIdFor(query)), query);
  const runs = entries.map(describeUpcomingRun);
  return defined({ project: query.projectKey, scheduledIssueId: query.scheduledIssueId, until: query.until, total: runs.length, moreAvailable, runs });
}

export async function getRunHistory(query: HistoryQuery) {
  const { entries, moreAvailable } = await readEntries(historyRequest(query, await projectIdFor(query)), query);
  const runs = entries.map(describeRun).filter((run) => !query.failedOnly || FAILED_RESULTS.has(String(run.result)));
  return defined({
    project: query.projectKey,
    scheduledIssueId: query.scheduledIssueId,
    since: query.since,
    failedOnly: query.failedOnly || undefined,
    total: runs.length,
    moreAvailable,
    runs,
  });
}
