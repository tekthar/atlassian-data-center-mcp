import { withTimeout } from '@mcp-dc/common';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * ESU - Progress Bars, Budget & Hierarchy Sum-Up (`aptis.plugins.epicSumUp`), by APTIS, sums values up an issue
 * hierarchy it configures: epics, sub-tasks, Advanced Roadmaps parents and issues linked as containers. It serves the
 * REST API its issue panel calls at /rest/aptis/plugins/epicSumUp/1.0. Paths, parameters and answers were read from
 * version 4.9.0.1. Each resource takes the signed-in Jira user, so a personal access token works. Only the two reads
 * named here are called; the others change the app's global and project settings, layouts and gadgets, log work, and
 * delete the app's usage statistics.
 */
const BASE_PATH = '/aptis/plugins/epicSumUp/1.0';
const INSTALLED = 'Check that ESU - Progress Bars, Budget & Hierarchy Sum-Up is installed and enabled.';

/** Calls the app, explaining a 404 and a refusal; it answers a licence that isn't valid with a 500 that says so. */
export const callEsu = <T = unknown>(options: AppRequest, subject: string) =>
  callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404). ${INSTALLED}`,
    forbidden: (status) => `ESU refused this (${status}): it answers only signed-in users, about issues it finds.`,
  });

/** GET /licenseValidator, whether the app's licence is valid; it reads no issue and changes nothing. */
export const probeEsu = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/licenseValidator' }), timeoutMs);
