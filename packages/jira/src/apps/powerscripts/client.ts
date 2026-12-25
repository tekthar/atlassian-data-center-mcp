import { withTimeout } from '@mcp-dc/common';
import { asRecord } from '../../tools/context.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Power Scripts for Jira (`com.keplerrominfo.jira.plugins.jjupin`), by Appfire, formerly cPrime, runs SIL scripts from
 * Jira: on events (listeners), on a schedule, as workflow conditions, validators and post functions, as panels on the
 * issue view, as Live Fields on issue screens, and when Jira starts or stops. The scripts are files the SIL Manager
 * keeps, which SIL Engine's tools read. Its administration pages call the REST API at
 * /rest/keplerrominfo/jjupin/latest, whose resources each extend `AdminBaseRestService`: before answering, it checks
 * that the signed-in user is a Jira administrator (Administer Jira or System administrator), so a personal access
 * token works. Routes were read from version 8.2.1. Only the GET routes named in operations.ts and workflow.ts are
 * called; the others create, change and delete listeners, jobs, panels and Live Fields, and four GETs reorder
 * listeners (/listener/listeners/{id}/up, down, top and bottom), which the tools never call.
 */
const BASE_PATH = '/keplerrominfo/jjupin/latest';

export const MISSING = 'Power Scripts was not found (404). Check that Power Scripts for Jira is installed and enabled.';

/** Reads a GET route, turning a 404 into `notFound` and explaining a refusal. */
export const callPowerScripts = <T = unknown>(url: string, options: Pick<AppRequest, 'path' | 'query'> = {},
  notFound = MISSING): Promise<T> =>
  callApp<T>(BASE_PATH, { method: 'GET', url, ...options }, {
    notFound,
    forbidden: (status) => (status === 401
      ? 'Power Scripts refused this (401): it found no one signed in to Jira.'
      : `Power Scripts refused this (${status}): only Jira administrators may read its configuration.`),
  });

/*
 * The administration pages' GET routes answer administrators only and log a refusal for anyone else, and the issue
 * panel and epic routes need an issue, so detection asks for the one POST route, /wfoperations/movelast, with GET:
 * Jira answers 405 without running it when the app is installed, and 404 when it isn't.
 */
export async function probePowerScripts(timeoutMs: number): Promise<unknown> {
  try {
    return await withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/wfoperations/movelast' }), timeoutMs);
  } catch (error) {
    if (asRecord(error).status === 405) return undefined;
    throw error;
  }
}
