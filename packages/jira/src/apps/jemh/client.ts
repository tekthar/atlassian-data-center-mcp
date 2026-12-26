import { withTimeout } from '@mcp-dc/common';
import { asRecord } from '../../tools/context.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Enterprise Mail Handler for Jira (JEMH, `com.javahollic.jira.jemh-ui`), by The Plugin People, turns mail into issues
 * and comments through profiles, and sends Jira's notifications as mail. It serves a public REST API and the REST API
 * its own pages call at /rest/jemh/1.0. Paths, checks and answers were read from version 7.0.2. Each route takes the
 * signed-in Jira user, so a personal access token works. The public routes and the pages' routes check that the
 * caller is a system administrator, or a Jira administrator on JEMH's own list of allowed administrators; the project
 * pages' audit routes also let a project's administrators read that project's mail. Only the GET routes named in
 * operations.ts are called. The others import, change, copy and delete profiles, deliver, reprocess, export and delete
 * mail, and build test cases and support files; the tools never call them, nor the routes that give a mail's content.
 */
const BASE_PATH = '/jemh/1.0';
const INSTALLED = 'Check that Enterprise Mail Handler for Jira (JEMH) is installed and enabled.';

export const JEMH_ADMINS = 'JEMH answers only system administrators and the Jira administrators on its list of '
  + 'allowed administrators';

/** Reads a GET route, explaining a 404 and a refusal. */
export const callJemh = <T = unknown>(url: string, options: Pick<AppRequest, 'path' | 'query'>, subject: string,
  refused: string = JEMH_ADMINS): Promise<T> =>
  callApp<T>(BASE_PATH, { method: 'GET', url, ...options }, {
    notFound: `${subject} was not found (404). ${INSTALLED}`,
    forbidden: (status) => `JEMH refused this (${status}): ${refused}.`,
  });

/*
 * Every GET route answers JEMH's administrators only, so detection asks for POST /api/auditing/search with GET: Jira
 * answers 405 without running it when the app is installed, and 404 when it isn't.
 */
export async function probeJemh(timeoutMs: number): Promise<unknown> {
  try {
    return await withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/api/auditing/search' }), timeoutMs);
  } catch (error) {
    if (asRecord(error).status === 405) return undefined;
    throw error;
  }
}
