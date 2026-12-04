import { asArray, asRecord } from '../../tools/context.js';
import { callCmjAdmin } from './client.js';
import { defined, isoTime, text, user } from './shape.js';
import type { AUDIT_SORT } from './schemas.js';

/*
 * CMJ's audit log page reads GET /audit and GET /audit/{id} (AuditResource), DataTables style: iDisplayStart and
 * iDisplayLength page, sortColumn names the sort (date, severity, type or user for the log; date or severity for an
 * entry's details) and sSortDir_0 its direction, and sEcho is echoed back. An unknown or missing sortColumn is an
 * error, and a missing iDisplayLength asks for none, so the tools always send them. The log ignores sSearch; an
 * entry's details filter their messages by it. The answers are CMJ's EMF audit model, written with emfjson-jackson:
 * { iTotalRecords, iTotalDisplayRecords, sEcho, auditEntries: [{ id, message, type, severity, date, user }] } for the
 * log, and the entry itself with detailEntries: [{ message, severity, date }] for one. type is a snapshot creation
 * or deployment of a system, project or project with issues; severity is INFO, WARNING or ERROR. Both handlers only
 * read CMJ's audit tables (AuditService).
 */

const ECHO = '1';

export interface AuditLogPage {
  sortBy?: typeof AUDIT_SORT[number];
  order?: 'asc' | 'desc';
  start?: number;
  limit?: number;
}

export interface AuditEntryPage {
  entryId: number;
  search?: string;
  order?: 'asc' | 'desc';
  start?: number;
  limit?: number;
}

function shapeEntry(value: unknown) {
  const entry = asRecord(value);
  return defined({
    id: entry.id,
    date: isoTime(entry.date),
    type: text(entry.type),
    severity: text(entry.severity),
    user: user(entry.user),
    message: text(entry.message),
  });
}

function shapeDetail(value: unknown) {
  const detail = asRecord(value);
  return defined({ date: isoTime(detail.date), severity: text(detail.severity), message: text(detail.message) });
}

const nextStart = (start: number, shown: number, total: unknown) =>
  (typeof total === 'number' && start + shown < total ? start + shown : undefined);

/** The audit log of snapshot creations and deployments, a page at a time, newest first by default. */
export async function getAuditLog({ sortBy = 'date', order = 'desc', start = 0, limit = 25 }: AuditLogPage) {
  const answer = asRecord(await callCmjAdmin({
    method: 'GET',
    url: '/audit',
    query: { sEcho: ECHO, iDisplayStart: start, iDisplayLength: limit, sortColumn: sortBy, sSortDir_0: order },
  }, 'The audit log'));
  const entries = asArray(answer.auditEntries).map(shapeEntry);
  return defined({
    total: answer.iTotalRecords,
    start,
    entries,
    nextStart: nextStart(start, entries.length, answer.iTotalDisplayRecords ?? answer.iTotalRecords),
  });
}

/** One audit log entry with its details: the steps of a snapshot or deployment and what each changed. */
export async function getAuditLogEntry({ entryId, search, order = 'asc', start = 0, limit = 100 }: AuditEntryPage) {
  const answer = asRecord(await callCmjAdmin({
    method: 'GET',
    url: '/audit/{id}',
    path: { id: entryId },
    query: defined({
      sEcho: ECHO, sSearch: search, iDisplayStart: start, iDisplayLength: limit, sortColumn: 'date', sSortDir_0: order,
    }),
  }, `Audit log entry ${entryId}`));
  const details = asArray(answer.detailEntries).map(shapeDetail);
  return defined({
    ...shapeEntry(answer),
    detailsTotal: answer.iTotalRecords,
    detailsMatching: search ? answer.iTotalDisplayRecords : undefined,
    start,
    details,
    nextStart: nextStart(start, details.length, answer.iTotalDisplayRecords ?? answer.iTotalRecords),
  });
}
