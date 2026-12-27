import { asArray, asRecord } from '../../tools/context.js';
import { defined } from '../shape.js';
import { callScroll } from './client.js';
import { resolveUsers, userKeys } from './people.js';
import { confirmationUserKey, readRequestUserKeys, shapeConfirmation, shapeReadRequest } from './read-request-shape.js';
import { documentUserKeys, shapeDocument } from './shape.js';

/*
 * The app's list routes answer a page of results, `data`, and whether more follow, `hasMore`. Each page's people are
 * looked up once, by their user keys.
 */

export interface PageRequest {
  limit?: number;
  start?: number;
}

async function listPage(url: string, query: Record<string, unknown>, subject: string, request: PageRequest, pageSize: number) {
  const start = request.start ?? 0;
  const result = asRecord(await callScroll({ method: 'GET', url, query: { ...query, start, limit: request.limit ?? pageSize } }, subject));
  const items = asArray(result.data);
  return { start, items, nextStart: result.hasMore === true ? start + items.length : undefined };
}

export async function getDocuments(spaceKey: string, request: PageRequest, pageSize: number) {
  const { start, items, nextStart } = await listPage('/v2/documents', { spaceKey }, `Space ${spaceKey}`, request, pageSize);
  const users = await resolveUsers(items.flatMap(documentUserKeys));
  return defined({ spaceKey, start, returned: items.length, nextStart, documents: items.map((entry) => shapeDocument(entry, users)) });
}

/* The app marks each read request with what the reader may do with it; one they may not read is left out. */
const readable = (entry: unknown) => asRecord(asRecord(entry).permissions).read !== false;

export async function getReadRequests(spaceKey: string, request: PageRequest, pageSize: number) {
  const { start, items, nextStart } = await listPage('/readrequests', { spaceKey }, `Space ${spaceKey}`, request, pageSize);
  const shown = items.filter(readable);
  const users = await resolveUsers(shown.flatMap(readRequestUserKeys));
  const leftOut = items.length - shown.length || undefined;
  return defined({
    spaceKey, start, returned: shown.length, leftOut, nextStart, readRequests: shown.map((entry) => shapeReadRequest(entry, users)),
  });
}

export async function getReadConfirmations(readRequestId: string, request: PageRequest, pageSize: number) {
  const url = `/readrequests/${encodeURIComponent(readRequestId)}/confirmations`;
  const { start, items, nextStart } = await listPage(url, {}, `Read request ${readRequestId}`, request, pageSize);
  const users = await resolveUsers(userKeys(items.map(confirmationUserKey)));
  return defined({ readRequestId, start, returned: items.length, nextStart, confirmations: items.map((entry) => shapeConfirmation(entry, users)) });
}

export { getPageStatus } from './page-status.js';
