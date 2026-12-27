import { withTimeout } from '@mcp-dc/common';
import type { CancelablePromise } from '../../confluence-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Questions for Confluence (`com.atlassian.confluence.plugins.confluence-questions`), by Atlassian, serves the REST API
 * its own pages call at /rest/questions/1.0; paths and beans were read from Questions for Confluence 9.0.0. No servlet
 * filter stands in front of it: its own request filters ask for a valid Questions licence and the signed-in user's
 * permission to use Questions, so a personal access token works. Questions and answers are Confluence content in a
 * space, so reading one also needs permission to see that space. Refusals are 401 or 403; an unknown question, answer
 * or topic is 404.
 */
const BASE_PATH = '/rest/questions/1.0';

export function startQuestionsRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

const refused = (status: number) =>
  `Questions for Confluence refused this (${status}). It needs a valid Questions licence, your permission to use Questions (set under Confluence administration > Questions > Permissions), and permission to see the question's space.`;

/** Calls Questions for Confluence, explaining a 404 and a refusal. */
export function callQuestions<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404). Check the id, your access to its space, and that Questions for Confluence is installed on this instance.`,
    forbidden: refused,
  });
}

/** GET /info/version answers the app's version and changes nothing. */
export const probeQuestions = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startQuestionsRequest({ method: 'GET', url: '/info/version' }), timeoutMs);
