import { withTimeout } from '@mcp-dc/common';
import type { CancelablePromise } from '../../confluence-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * ScriptRunner for Confluence (`com.onresolve.confluence.groovy.groovyrunner`), by Adaptavist, serves two REST APIs:
 * /rest/scriptrunner/latest, the core its editions share (the script editor, built-in scripts, scheduled jobs, REST
 * endpoints and fragments, as in ScriptRunner for Jira), and /rest/scriptrunner-confluence/latest for Confluence's own
 * features (event listeners, script macros, CQL functions and the built-in scripts space administrators may run).
 * Paths were read from the app's own JAX-RS resources in ScriptRunner for Confluence 10.22.0. Its servlet filters only
 * check ScriptRunner's licence, so a personal access token works. Most routes are for Confluence administrators, and
 * the script editor, built-in scripts, jobs, endpoints and fragments also for the users ScriptRunner's own script edit
 * settings allow.
 */

export type ScriptRunnerApi = 'scriptrunner' | 'scriptrunner-confluence';

const basePath = (api: ScriptRunnerApi) => `/rest/${api}/latest`;

/** Starts a request to `/rest/<api>/latest<url>`. */
export function startScriptRunnerRequest<T>(api: ScriptRunnerApi, options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(basePath(api), options);
}

/** Calls ScriptRunner, explaining a 404 and a refusal in terms of the subject and ScriptRunner itself. */
export function callScriptRunner<T = unknown>(api: ScriptRunnerApi, options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(basePath(api), options, {
    notFound: `${subject} was not found (404). Check the name or path, and that ScriptRunner for Confluence is installed on this instance.`,
    forbidden: (status) => `ScriptRunner refused this (${status}). Only Confluence administrators, or the users ` +
      'ScriptRunner\'s own script edit settings allow, can use it; the built-in scripts for space administrators need ' +
      'space administrator permission.',
  });
}

/** The names of ScriptRunner's CQL functions, which any signed-in user may read and which changes nothing. */
export const probeScriptRunner = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startScriptRunnerRequest('scriptrunner-confluence', { method: 'GET', url: '/cql-suggestions/functions' }), timeoutMs);
