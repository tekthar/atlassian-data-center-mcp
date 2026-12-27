import { withTimeout } from '@mcp-dc/common';
import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Backbone Work Sync for Jira Data Center (`com.k15t.backbone.backbone-issue-sync`), by K15t, serves its REST API
 * from a plugin servlet at /plugins/servlet/backbone-issue-sync/api/1 rather than under /rest. K15t documents it,
 * without promising to keep it stable. Paths and beans were read from Backbone 5.23.3. Each resource takes the
 * signed-in Jira user and answers 401 without one, so a personal access token works. A synchronization, its
 * conflicts and its issue pairs answer Jira administrators, and administrators of either synchronized project when
 * Backbone's settings let their group use it; anyone else gets 403, and an unknown synchronization or connector 404.
 */
const BASE_PATH = '/plugins/servlet/backbone-issue-sync/api/1';

export function startBackboneRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options, 'site');
}

const refused = (status: number) =>
  `Backbone refused this (${status}). Its synchronizations answer Jira administrators, and administrators of a synchronized project when Backbone's settings let their group use it.`;

/** Calls Backbone, explaining a 404 and a refusal. */
export function callBackbone<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404). Check the key, and that Backbone Work Sync is installed on this instance.`,
    forbidden: refused,
  }, 'site');
}

/** GET /backboneInfo answers any signed-in user with Backbone's name and version and changes nothing. */
export const probeBackbone = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startBackboneRequest({ method: 'GET', url: '/backboneInfo' }), timeoutMs);
