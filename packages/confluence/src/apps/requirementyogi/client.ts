import { withTimeout } from '@mcp-dc/common';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Requirement Yogi for Confluence (`com.playsql.requirementyogi`), by Requirement Yogi, indexes the requirements
 * written on pages, in its own tables, at /rest/reqs/1, the REST API it documents and ships an OpenAPI description of.
 * Its routes act as the signed-in Confluence user, so a personal access token works. They check only that the caller
 * may view the requirement's space; none checks a page's own restrictions.
 */
const BASE_PATH = '/rest/reqs/1';

/** A 404 from a route that lists: the app may not be installed. */
export const orNotInstalled = (message: string) =>
  `${message} Check that Requirement Yogi is installed and enabled here.`;

const refused = (status: number) => `Requirement Yogi refused this (${status}): it answers those who may view the `
  + 'space, while its licence is valid.';

/** Calls Requirement Yogi, explaining a 404 as `notFound` and a refusal. */
export const callRy = <T = unknown>(request: AppRequest, notFound: string): Promise<T> =>
  callApp<T>(BASE_PATH, request, { notFound, forbidden: refused });

/** GET /info, the app's version and where its REST documentation is, for anyone; it changes nothing. */
export const probeRequirementYogi = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/info' }), timeoutMs);
