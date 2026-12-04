import { asRecord } from '../../tools/context.js';
import { callExalate } from './client.js';
import { connectionRef, defined, issueKeyOf, pageOf, text } from './shape.js';

/*
 * GET /errors answers a PaginationValueWrite of ExalateErrorValue, and GET /errors/{id} an ErrorResponseValue. Both
 * carry the error's type (rootCauseErrorTypeName), what it was raised on (errorEntityType), when, its details, the
 * local and remote issue keys (an IssueKeyValue whose urn is the key), the connection, the remote instance, the
 * trigger, and the stack trace and remote replica, which the list leaves out. Reading only reads
 * (IErrorRepository.findAllPaginated and getError).
 */

export const MAX_STACK_TRACE = 4000;

export interface SyncFilters {
  connectionId?: number;
  issueKey?: string;
  remoteIssueKey?: string;
  offset?: number;
  limit?: number;
}

/** The query Exalate's errors and sync queue routes take. */
export const syncQuery = ({ connectionId, issueKey, remoteIssueKey, offset, limit }: SyncFilters) =>
  defined({ offset: offset ?? 0, limit: limit ?? 25, connectionId, localIssueKey: issueKey, remoteIssueKey });

function shapeError(value: unknown) {
  const error = asRecord(value);
  const instance = asRecord(error.instance);
  const trigger = asRecord(error.trigger);
  return defined({
    id: error.id,
    type: text(error.rootCauseErrorTypeName),
    on: text(error.errorEntityType),
    action: text(error.actType),
    created: text(error.creationTime),
    details: text(error.rootCauseDetails),
    issueKey: issueKeyOf(error.issueKey),
    remoteIssueKey: issueKeyOf(error.remoteIssueKey),
    connection: connectionRef(error.relation),
    remoteInstance: text(instance.name) ?? text(instance.url),
    trigger: Object.keys(trigger).length ? defined({ id: trigger.id, jql: text(trigger.jqlFilter) }) : undefined,
    syncRequestId: error.syncRequestId,
  });
}

/** Exalate's sync errors, a page at a time, optionally for one connection or issue. */
export async function getErrors(filters: SyncFilters) {
  const page = await callExalate({ method: 'GET', url: '/errors', query: syncQuery(filters) }, 'Exalate\'s errors');
  return pageOf(page, shapeError);
}

/** One sync error, optionally with its stack trace. */
export async function getError(errorId: number, withStackTrace = false) {
  const error = await callExalate({ method: 'GET', url: '/errors/{id}', path: { id: errorId } }, `Exalate error ${errorId}`);
  const shaped = shapeError(error);
  return withStackTrace ? defined({ ...shaped, stackTrace: text(asRecord(error).stackTrace, MAX_STACK_TRACE) }) : shaped;
}
