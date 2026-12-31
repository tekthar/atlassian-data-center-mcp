import { withTimeout } from '@mcp-dc/common';
import { asRecord } from '../../tools/context.js';
import { startAppRequest, type AppRequest } from '../request.js';

/*
 * Easy Agile Roadmaps for Jira (`com.arijea.easy-agile-roadmaps`), by Easy Agile, draws a roadmap on each Jira Software
 * board. It keeps the roadmap in Jira's own entity properties rather than tables of its own: the board's themes in its
 * `EA-themes` property (`ear-themes` before), its markers in `ear-markers`, and each issue's bars, one per board it is
 * scheduled on, in the issue's `ear-schedules` property. Its REST API, at /rest/ear/1.0, has a search that gives the
 * issues a JQL query finds for the signed-in user with the properties asked for, and the start and due date fields it
 * uses; a personal access token works. Paths, checks and answers were read from version 5.1.2. Only the GET routes
 * named here and in the operations files are called; the other saves the date fields. The plugin's error bodies are
 * never passed on: each failure becomes a plain message.
 */
const BASE_PATH = '/ear/1.0';
const INSTALLED = 'Check that Easy Agile Roadmaps for Jira is installed and enabled.';

/** What each status the plugin answers means for `subject`, said plainly and without the plugin's error body. */
function explained(status: unknown, subject: string): Error {
  if (status === 404) return new Error(`Easy Agile Roadmaps didn't answer about ${subject} (404). ${INSTALLED}`);
  if (status === 401) return new Error('Easy Agile Roadmaps refused this (401): it answers only signed-in users.');
  if (status === 400) {
    return new Error(`Easy Agile Roadmaps couldn't answer about ${subject} (400): Jira refused the board's search.`);
  }
  const code = typeof status === 'number' ? ` (${status})` : '';
  return new Error(`Easy Agile Roadmaps couldn't answer about ${subject}${code}.`);
}

/** Reads a GET route; every failure is explained in a plain message, never with the plugin's error body. */
export async function callEasyAgileRoadmaps<T = unknown>(url: string, options: Pick<AppRequest, 'query'>,
  subject: string): Promise<T> {
  try {
    return await startAppRequest<T>(BASE_PATH, { method: 'GET', url, ...options });
  } catch (error) {
    const status = asRecord(error).status;
    if (status === undefined) throw error;
    throw explained(status, subject);
  }
}

/**
 * GET /config, the start and due date fields the app uses, which it gives any signed-in user, reading its one settings
 * row and changing nothing; the answer is not kept. Jira answers 404 when the plugin isn't installed.
 */
export const probeEasyAgileRoadmaps = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/config' }), timeoutMs);
