import { withTimeout } from '@mcp-dc/common';
import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * OKR in Jira Data Center (`okrplugin_prod`, formerly OKR Board for Jira), by Oboard, serves the REST API its own
 * pages call at /rest/oboard/1.0. Oboard publishes only its public API under .../api/v1 to v4, which takes an
 * organization-wide token of its own in an API-Token header rather than the caller, so the tools use the pages' API.
 * Paths and beans were read from OKR in Jira 10.0.13. There is no servlet filter in front of it: the resource takes the
 * signed-in Jira user, by their user key, so a personal access token works. The app decides what each element answers
 * by its own workspaces, roles and private objectives.
 */
const BASE_PATH = '/oboard/1.0';

export function startOboardRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

const refused = (status: number) =>
  `OKR in Jira refused this (${status}). It answers people signed in to Jira, for the workspaces they belong to.`;

/** Calls OKR in Jira, explaining a 404 and a refusal. */
export function callOboard<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404), or you may not see it. Check the id, and that OKR in Jira is installed on this instance.`,
    forbidden: refused,
  });
}

/** GET /getPluginInfo gives the app's version and changes nothing; it skips the sign-in the other routes run. */
export const probeOboard = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startOboardRequest({ method: 'GET', url: '/getPluginInfo' }), timeoutMs);
