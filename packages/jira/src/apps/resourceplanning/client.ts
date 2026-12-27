import { withTimeout } from '@mcp-dc/common';
import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Project Management, Resource Planning & Gantt Chart for Jira (`com.devsamurai.plugin.jira.team-board`), by
 * DevSamurai, serves the REST API its own pages call at /rest/tbps/1.0; DevSamurai doesn't publish it. Paths and beans
 * were read from version 10.3.3-j11. There is no servlet filter in front of it: each resource takes the signed-in Jira
 * user and answers 401 without one, so a personal access token works. An issue's plan checks that the reader may
 * browse the issue's project, and a task's notes that they may schedule, assign or edit its issue, answering 403
 * otherwise. People are named by their Jira username.
 */
const BASE_PATH = '/tbps/1.0';

export function startResourcePlanningRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

const refused = (status: number) =>
  `Resource Planning refused this (${status}). An issue's plan needs permission to browse its project, and a task's notes permission to schedule, assign or edit its issue.`;

/** Calls Resource Planning, explaining a 404 and a refusal. */
export function callResourcePlanning<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404). Check the id, and that Resource Planning is installed on this instance.`,
    forbidden: refused,
  });
}

/** GET /site/dateformat answers Jira's date picker format and changes nothing. */
export const probeResourcePlanning = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startResourcePlanningRequest({ method: 'GET', url: '/site/dateformat' }), timeoutMs);
