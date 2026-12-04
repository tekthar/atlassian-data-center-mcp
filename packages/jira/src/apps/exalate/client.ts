import { withTimeout } from '@atlassian-dc-mcp/common';
import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Exalate for Jira Data Center (`com.exalate.jiranode`) serves its own admin console's API at /rest/issuehub, in
 * versions 1.0 to 5.1; the console calls 4.0. Paths and beans were read from Exalate 5.38.0's Jakarta resources in
 * com.exalate.transport.rest.server.v4_0. The connections, errors, sync queue and triggers routes check
 * ICompatibilityService.isAdminLoggedIn and answer 403 to anyone who isn't a Jira administrator; the sync status
 * route the issue panel calls checks nothing, so the tools look the issue up in Jira first. The only filter on the
 * module is a CORS filter.
 */
const BASE_PATH = '/issuehub/4.0';

export function startExalateRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

/** Calls Exalate's console API, explaining a 404 and a refusal in terms of the subject and Exalate itself. */
export function callExalate<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404). Check the id, and that Exalate is installed on this instance.`,
    forbidden: (status) => `Exalate refused this (${status}). Its connections, errors, sync queue and triggers answer Jira administrators only.`,
  });
}

/** GET /isauthenticated answers 204 to any signed-in user and does nothing else, so it tells whether Exalate is there. */
export const probeExalate = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startExalateRequest({ method: 'GET', url: '/isauthenticated' }), timeoutMs);
