import { withTimeout } from '@mcp-dc/common';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Agile Poker for Jira (`com.spartez.jira.plugins.jiraplanningpoker`), by Appfire (formerly Spartez), runs estimation
 * sessions on a Jira Software board's issues. It serves the REST API its own pages call at /rest/pokerng/1.0. Paths,
 * checks and answers were read from versions 6.1.2-jira-11 and 5.7.2-jira-10, which have the same routes. The
 * module has no resource filter, so each route takes the signed-in Jira user and a personal access token works. Only
 * the GET routes named here are called. Others create, change, close, reopen and delete sessions, vote, start timers,
 * save capacities, reference issues and settings; and two GETs can write: GET /pokerState/session/{id} can add a
 * round and record that the caller can't see the issue being estimated, and GET /session/async/{id}/rounds/latest
 * adds a round when there is none. The tools never call them.
 */
const BASE_PATH = '/pokerng/1.0';
const INSTALLED = 'Check that Agile Poker for Jira is installed and enabled.';

/** Reads a GET route; `hidden` is what to say when the app answers 403 or 404 about something it may keep. */
export const callAgilePoker = <T = unknown>(url: string, path: AppRequest['path'], subject: string, hidden?: string) =>
  callApp<T>(BASE_PATH, { method: 'GET', url, path }, {
    notFound: hidden ?? `${subject} was not found (404). ${INSTALLED}`,
    forbidden: (status) => hidden ?? `Agile Poker refused this (${status}): it answers only signed-in Jira users.`,
  });

/** GET /global-settings, how the app's pages connect for live updates; it reads no session and changes nothing. */
export const probeAgilePoker = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/global-settings' }), timeoutMs);
