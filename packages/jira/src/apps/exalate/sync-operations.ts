import { IssueService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callExalate } from './client.js';
import { syncQuery, type SyncFilters } from './error-operations.js';
import { connectionRef, defined, isoTime, pageOf, text } from './shape.js';

/*
 * The sync queue, as Exalate's console shows it: GET /syncevents is the outgoing queue (SyncEventValue, a change
 * here waiting to be sent) and GET /syncrequests the incoming one (SyncRequestValue, a change from the other side
 * waiting to be applied). Both take offset, limit, connectionId, localIssueKey and remoteIssueKey. Each item also
 * holds whole replicas of the issue, which the tools leave out. An issue's sync status comes from
 * GET /syncstatuses/issue/id/{issueId}, which the issue panel calls and which checks no permission, so the issue is
 * looked up in Jira first: Jira refuses an issue the caller may not browse.
 */

export type QueueDirection = 'outgoing' | 'incoming' | 'both';

function shapeQueueItem(value: unknown) {
  const item = asRecord(value);
  return defined({
    id: item.id,
    eventNumber: item.eventNumber ?? item.remoteEventNumber,
    status: text(item.status),
    issueKey: text(item.localIssueKey),
    connection: connectionRef(item.relation),
    errorReason: text(item.errorReason) ?? text(item.errorResponseReason),
    errorMessage: text(item.errorResponseMessage),
    deletedIssue: text(item.deletedIssueUrn) ?? text(item.deletedRemoteIssueUrn),
    unexalatedIssue: text(item.unexalateIssueUrn) ?? text(item.unexalateRemoteIssueUrn),
    connectedIssue: text(item.connectRemoteIssueUrn) ?? text(item.connectIssueUrn),
  });
}

async function readQueue(url: '/syncevents' | '/syncrequests', filters: SyncFilters) {
  const page = await callExalate({ method: 'GET', url, query: syncQuery(filters) }, 'Exalate\'s sync queue');
  return pageOf(page, shapeQueueItem);
}

/** The outgoing and incoming sync queue, a page at a time, optionally for one connection or issue. */
export async function getSyncQueue(direction: QueueDirection, filters: SyncFilters) {
  const outgoing = direction === 'incoming' ? undefined : await readQueue('/syncevents', filters);
  const incoming = direction === 'outgoing' ? undefined : await readQueue('/syncrequests', filters);
  return defined({ outgoing, incoming });
}

/** How an issue stands with each connection it is synced on, with its twin on the other side. */
export async function getIssueSyncStatus(issueKey: string) {
  const issue = asRecord(await IssueService.getIssue1(issueKey, undefined, 'summary'));
  const answer = asRecord(await callExalate({
    method: 'GET', url: '/syncstatuses/{entityType}/id/{id}', path: { entityType: 'issue', id: String(issue.id) },
  }, `Issue ${issueKey}`));
  const statuses = asArray(answer.statuses).map(asRecord).map((status) => defined({
    status: text(status.status),
    connection: text(status.connectionName),
    twinTraceId: status.twinTraceId,
    remoteIssue: text(status.remoteIssueUrn),
    remoteSummary: text(status.remoteSummary),
    remoteUrl: text(status.remoteUrl),
  }));
  return defined({ issueKey: issueKey.toUpperCase(), synced: statuses.length > 0, statuses });
}

/** TriggerStatus's names, as TriggerValueHelper writes them. */
const TRIGGER_STATUS = { active: 'ACTIVE', inactive: 'DEACTIVATED' } as const;

/** Exalate's triggers: the JQL that puts issues under sync for each connection. */
export async function getTriggers(connectionId?: number, status?: keyof typeof TRIGGER_STATUS) {
  const triggers = asArray(await callExalate({ method: 'GET', url: '/triggers' }, 'Exalate\'s triggers')).map(asRecord);
  return triggers
    .filter((trigger) => connectionId === undefined || Number(asRecord(trigger.relation).id) === connectionId)
    .filter((trigger) => !status || String(trigger.status ?? '').toUpperCase() === TRIGGER_STATUS[status])
    .map((trigger) => defined({
      id: trigger.id,
      status: text(trigger.status),
      entityType: text(asRecord(trigger.entityType).name) ?? text(trigger.entityType),
      jql: text(trigger.jqlFilter),
      notes: text(trigger.notes),
      connection: connectionRef(trigger.relation),
    }));
}

/** Exalate's connections, a page at a time, with how many issues each syncs and whether it has errors. */
export async function getConnections(offset?: number, limit?: number) {
  const page = await callExalate({
    method: 'GET', url: '/connections', query: { offset: offset ?? 0, limit: limit ?? 25 },
  }, 'Exalate\'s connections');
  return pageOf(page, shapeConnection);
}

function shapeConnection(value: unknown) {
  const connection = asRecord(value);
  const stats = asRecord(connection.stats);
  const last = asRecord(stats.lastIssueSynced);
  return defined({
    id: connection.id,
    name: text(connection.name),
    description: text(connection.description),
    status: text(connection.status),
    invitationStatus: text(connection.invitationStatus),
    mode: text(connection.mode),
    remoteNodeType: text(connection.remoteNodeType),
    remoteUrl: text(connection.remoteIssueTrackerUrl),
    isLocal: connection.isLocal,
    isManagedRemotely: connection.isManagedRemotely,
    hasErrors: stats.hasErrors,
    issuesUnderSync: stats.issuesUnderSync,
    commentsUnderSync: stats.commentsUnderSync,
    attachmentsUnderSync: stats.attachmentsUnderSync,
    lastIssueSynced: Object.keys(last).length ? defined({ key: text(last.key), date: isoTime(last.date) }) : undefined,
  });
}
