import { withTimeout } from '@mcp-dc/common';
import { asRecord } from '../../tools/context.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Requirements & Test Management for Jira (`com.deviniti.atlassian.apps.rtm`), by Deviniti, keeps a tree of folders
 * for each kind of item in a project, test case steps, and test case executions with their step results in its own
 * tables; requirements, test cases, test plans, test executions and defects are Jira issues it links. Its REST API for
 * automation, under /rest/rtm/1.0/api, takes the signed-in Jira user, so a personal access token works. Paths and
 * beans were read from version 11.6.2-J11. It answers every refusal with a 400 and a message, whether the item is
 * missing, of another kind or hidden from the caller, so the tools answer those alike. Only the reads named here are
 * called; the others create, change, move, import and delete items, steps, folders, attachments and results.
 */
const BASE_PATH = '/rtm/1.0';

const MISSING = 'Requirements & Test Management\'s API was not found (404). Check that the app is installed and '
  + 'enabled here.';

const forbidden = (status: number) => (status === 401
  ? 'Requirements & Test Management refused this (401): it found no one signed in to Jira.'
  : `Requirements & Test Management refused this (${status}).`);

/** The app's refusal of an item: missing, of another kind, or hidden from the caller. */
export class RtmNotFoundError extends Error {}

/** Calls the app, answering its 400s with `notFound` and explaining a missing app or a refusal. */
export async function callRtm<T = unknown>(request: AppRequest, notFound: string): Promise<T> {
  try {
    return await callApp<T>(BASE_PATH, request, { notFound: MISSING, forbidden });
  } catch (error) {
    if (asRecord(error).status === 400) throw new RtmNotFoundError(notFound);
    throw error;
  }
}

/** GET /testkey/{key}, whether a test key is free, for a key no item has; it changes nothing. */
export const probeRtm = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/testkey/mcp-dc-probe' }), timeoutMs);
