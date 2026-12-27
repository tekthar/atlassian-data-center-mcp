import { withTimeout } from '@mcp-dc/common';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Canned Responses Pro Templates for Jira (`com.spartez.jira.plugins.commenttemplates`), by Appfire, keeps reply
 * templates in its own tables: each one personal to its owner, global, or kept to projects. It serves the REST API its
 * comment editor calls at /rest/comment-templates/1.0. Paths, parameters and beans were read from version 4.0.5. Each
 * resource takes the signed-in Jira user, so a personal access token works. Only the GET routes named here are
 * called; the others create and delete templates, import and delete them in bulk, import Service Management's canned
 * responses and change the app's settings.
 */
const BASE_PATH = '/comment-templates/1.0';
const INSTALLED = 'Check that Canned Responses Pro Templates for Jira is installed and enabled.';

/** Reads a GET route, explaining a 404 and a refusal. */
export const callCannedResponses = <T = unknown>(url: string, query: AppRequest['query'], subject: string) =>
  callApp<T>(BASE_PATH, { method: 'GET', url, query }, {
    notFound: `${subject} was not found (404). ${INSTALLED}`,
    forbidden: (status) => `Canned Responses refused this (${status}): it offers a template only where you may use it.`,
  });

/** GET /license, whether the app's licence is valid; it answers anyone and changes nothing. */
export const probeCannedResponses = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/license' }), timeoutMs);
