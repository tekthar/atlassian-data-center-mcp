import { withTimeout } from '@mcp-dc/common';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * easeRequirements - Requirements Management for Jira (R4J, `com.easesolutions.jira.plugins.requirements`), by ease
 * solutions, files a project's issues in a requirements tree of folders, nests child requirements below issues, and
 * keeps baselines: snapshots of the tree's issues and their fields. It serves its documented REST API 1.0 at
 * /rest/com.easesolutions.jira.plugins.requirements/1.0. Paths, parameters and answers were read from version
 * 5.6.1-1950-jira11. Each route takes the signed-in Jira user, so a personal access token works. Only the GET routes
 * named here are called; the others create, change, move and delete folders, issues in the tree, child requirements,
 * baselines, coverage views and suspect links, and turn the app on and off for projects.
 */
const BASE_PATH = '/com.easesolutions.jira.plugins.requirements/1.0';
const INSTALLED = 'Check that easeRequirements is installed and enabled, and that it is on for the project.';

/** Reads a GET route, explaining a 404 and a refusal; the app answers some refusals with a 401. */
export const callEaseRequirements = <T = unknown>(url: string, path: AppRequest['path'], subject: string,
  query?: AppRequest['query']) =>
  callApp<T>(BASE_PATH, { method: 'GET', url, path, query }, {
    notFound: `${subject} was not found (404). ${INSTALLED}`,
    forbidden: (status) => `easeRequirements refused this (${status}): it answers only about projects it is on for `
      + 'that you may browse, and shows baselines only to those its baseline permission lets in.',
  });

/** GET /version, the app's version; it reads none of its tables and changes nothing. */
export const probeEaseRequirements = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/version' }), timeoutMs);
