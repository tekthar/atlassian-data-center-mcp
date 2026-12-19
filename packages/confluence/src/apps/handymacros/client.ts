import { withTimeout } from '@mcp-dc/common';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Handy Macros for Confluence (`com.stiltsoft.confluence.handy.macros`), by Stiltsoft, keeps a page's status, the value
 * of each Handy Status macro, which readers change on the page as they view it, and the history of both in its own
 * tables, at /rest/handy-macros/2.0. Stiltsoft doesn't publish this API, so paths, parameters and beans were read from
 * version 6.0.3. Its routes act as the signed-in Confluence user, so a personal access token works.
 */
const BASE_PATH = '/rest/handy-macros/2.0';

const INSTALLED = 'Check that Handy Macros for Confluence is installed and enabled here.';

const refused = (status: number) =>
  `Handy Macros refused this (${status}): it shows statuses to those who may view the page.`;

/** Calls Handy Macros, explaining a 404 as `notFound` and a refusal. */
export const callHandy = <T = unknown>(request: AppRequest, notFound: string): Promise<T> =>
  callApp<T>(BASE_PATH, request, { notFound: `${notFound} ${INSTALLED}`, forbidden: refused });

/** GET /settings/license, whether the app's licence is valid, for anyone who may use Confluence; it changes nothing. */
export const probeHandyMacros = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/settings/license' }), timeoutMs);
