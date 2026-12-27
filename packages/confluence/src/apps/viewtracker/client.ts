import { withTimeout } from '@mcp-dc/common';
import type { CancelablePromise } from '../../confluence-client/core/CancelablePromise.js';
import { asRecord } from '../../tools/context.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Viewtracker - Analytics for Confluence (`ch.bitvoodoo.confluence.plugins.viewtracker`), by bitvoodoo, serves the
 * REST API its own reports call at /rest/viewtracker/1.0. Paths and beans were read from Viewtracker 11.2.0 and its
 * bundled REST documentation. No servlet filter signs anyone in: each resource acts as the signed-in Confluence user,
 * so a personal access token works. A page's reports need permission to see the page; a space's status report needs
 * one of the groups Viewtracker's administrators chose for space reports, or the space's analytics administrator role.
 * Dates are yyyy-MM-dd; Viewtracker reports on the last 90 days up to today when they are left out.
 */
const BASE_PATH = '/rest/viewtracker/1.0';

export function startViewtrackerRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

const refused = (status: number) =>
  `Viewtracker refused this (${status}). It needs a valid Viewtracker licence, and shows a page's analytics to those who may see the page, and a space's status report to the groups its administrators chose and to the space's analytics administrators.`;

/** Reads a Viewtracker report, explaining a 404 and a refusal, and failing when Viewtracker says it failed. */
export async function readReport(
  url: string, path: Record<string, string>, query: Record<string, unknown>, subject: string,
): Promise<Record<string, unknown>> {
  const answer = asRecord(await callApp<unknown>(BASE_PATH, { method: 'GET', url, path, query }, {
    notFound: `${subject} was not found (404), or you may not see it. Check the key or id, and that Viewtracker is installed on this instance.`,
    forbidden: refused,
  }));
  if (answer.success === false) throw new Error(`Viewtracker could not report this: ${String(answer.error ?? 'it gave no reason')}`);
  return answer;
}

/** GET /swagger/json answers Viewtracker's REST documentation to any signed-in user and changes nothing. */
export const probeViewtracker = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startViewtrackerRequest({ method: 'GET', url: '/swagger/json' }), timeoutMs);
