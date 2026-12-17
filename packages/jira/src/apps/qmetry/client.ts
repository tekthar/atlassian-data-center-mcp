import { withTimeout } from '@mcp-dc/common';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * QMetry Test Management for Jira (`com.infostretch.QmetryTestManager`), by QMetry, keeps test cases with their steps,
 * test cycles with their executions, and test plans in its own tables. Its documented Open API, under
 * /rest/qtm4j/qapi, takes an API key QMetry issues as well as the Jira sign-in. The same resources are served under
 * /rest/qtm4j/ui for the app's own pages, where a servlet filter asks only that someone is signed in to Jira and that
 * the app's licence is valid, so a personal access token works there. Paths, parameters and beans were read from
 * version 4.14.7.4. Only the reads named here are called; the others create, change, move, archive, clone, link and
 * delete test cases, cycles, plans, steps and executions.
 */
const BASE_PATH = '/qtm4j/ui/latest';

/** Calls the app, turning a 404 into `notFound` and explaining a refusal. */
export const callQmetry = <T = unknown>(request: AppRequest, notFound: string): Promise<T> =>
  callApp<T>(BASE_PATH, request, {
    notFound,
    forbidden: (status) => (status === 401
      ? 'QMetry refused this (401): it found no one signed in to Jira.'
      : `QMetry refused this (${status}): its licence may not be valid, or its own project permissions don't let you.`),
  });

/** GET /projects with one result, a page of the projects QMetry is switched on for; it changes nothing. */
export const probeQmetry = (timeoutMs: number): Promise<unknown> =>
  withTimeout(
    startAppRequest(BASE_PATH, { method: 'GET', url: '/projects', query: { startAt: 0, maxResults: 1 } }),
    timeoutMs,
  );
