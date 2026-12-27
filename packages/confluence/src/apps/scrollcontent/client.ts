import { withTimeout } from '@mcp-dc/common';
import type { CancelablePromise } from '../../confluence-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Scroll Content Manager (`k15t-scroll-document-versions-for-confluence`, formerly Scroll Documents), by K15t, serves
 * the REST API its own pages call from a plugin servlet at /plugins/servlet/scroll-documents/api, outside /rest. Paths
 * and beans were read from Scroll Content Manager 4.9.3. No servlet filter stands in front of it: each resource acts as
 * the signed-in Confluence user, so a personal access token works. Listing a space's documents or read requests needs
 * permission to see the space, and a read request's confirmations permission to see the request. A missing space key
 * is 400; an unknown read request is 404.
 */
const BASE_PATH = '/plugins/servlet/scroll-documents/api';

export function startScrollRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

const refused = (status: number) =>
  `Scroll Content Manager refused this (${status}). It shows a space's documents and read requests to those who may see the space.`;

/** Calls Scroll Content Manager, explaining a 404 and a refusal. */
export function callScroll<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404), or you may not see it. Check the key or id, and that Scroll Content Manager is installed on this instance.`,
    forbidden: refused,
  });
}

/** GET /settings/app-version answers the app's version to anyone and changes nothing. */
export const probeScrollContent = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startScrollRequest({ method: 'GET', url: '/settings/app-version' }), timeoutMs);
