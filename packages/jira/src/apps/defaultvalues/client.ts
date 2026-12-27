import { withTimeout } from '@mcp-dc/common';
import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { asRecord } from '../../tools/context.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Default Values for 'Create Issue' screen (`com.gebsun.plugins.jira.defaultvalues`), by Big Fig Tree, serves one REST
 * resource, POST /rest/default/1.0/values/list, which the create screen calls for the values to fill in, and a plugin
 * servlet, /plugins/servlet/dv-export, that exports its whole configuration as JSON for Jira system administrators.
 * Paths and beans were read from version 7.4.0. Neither has a servlet filter in front of it: both take the signed-in
 * Jira user, so a personal access token works. The REST resource checks only the app's license, not the project.
 */
const REST_PATH = '/default/1.0';
const EXPORT_PATH = '/plugins/servlet/dv-export';

export function startDefaultValuesRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(REST_PATH, options);
}

const NOT_FOUND = 'Default Values for \'Create Issue\' screen was not found (404). Check that it is installed and enabled on this instance.';
const NO_TEMPLATE = 'Default Values found no template for this issue type in the project\'s scheme, nor one for all other issue types, so the create screen fills nothing in. (The app answers 500 then; if a template does apply, the error is the app\'s own.)';

/** POST /values/list, the defaults the create screen asks for. `admin` false gives them as the screen shows them. */
export async function callCreateDefaults(projectId: string, issueTypeId: string): Promise<unknown> {
  try {
    return await callApp(REST_PATH, {
      method: 'POST', url: '/values/list', query: { project: projectId, issuetype: issueTypeId, admin: false }, body: {},
    }, {
      notFound: NOT_FOUND,
      forbidden: (status) => `Default Values refused this (${status}): it answers only while its license is valid.`,
    });
  } catch (error) {
    if (asRecord(error).status === 500) throw new Error(NO_TEMPLATE);
    throw error;
  }
}

/** GET /plugins/servlet/dv-export, the whole configuration, which answers Jira system administrators only. */
export const callConfigurationExport = (): Promise<unknown> =>
  callApp(EXPORT_PATH, { method: 'GET', url: '' }, {
    notFound: NOT_FOUND,
    forbidden: (status) => `Default Values refused this (${status}). Its configuration answers Jira system administrators only, while its license is valid.`,
  }, 'site');

/*
 * The app has no GET route. Asking for its one POST route with GET reaches the resource without running it: Jira
 * answers 405 when the app is installed, and 404 when it isn't.
 */
export async function probeDefaultValues(timeoutMs: number): Promise<unknown> {
  try {
    return await withTimeout(startDefaultValuesRequest({ method: 'GET', url: '/values/list' }), timeoutMs);
  } catch (error) {
    if (asRecord(error).status === 405) return undefined;
    throw error;
  }
}
