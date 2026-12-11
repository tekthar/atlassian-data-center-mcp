import { withTimeout } from '@mcp-dc/common';
import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Calendar for Jira Data Center (`doitbetter.calendar`), by Doitbetter, serves the REST API its own pages call at
 * /rest/doitbetter-calendar/1.0; Doitbetter doesn't publish it. Paths and beans were read from Calendar for Jira
 * 4.8.5. There is no servlet filter in front of it: each resource takes the signed-in Jira user, so a personal access
 * token works. Everything needs the Calendar Users global permission, answering 401 without it. A calendar answers
 * the people it is shared with, as a user or an admin, and Jira administrators; anyone else gets 404, as for a
 * calendar that doesn't exist. The issues, sprints and versions on it come from Jira as the caller.
 */
const BASE_PATH = '/doitbetter-calendar/1.0';

export function startCalendarForJiraRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

const refused = (status: number) =>
  `Calendar for Jira refused this (${status}). Its calendars need the Calendar Users global permission.`;

/** Calls Calendar for Jira, explaining a 404 and a refusal. */
export function callCalendarForJira<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404), or isn't shared with you. Check the id, and that Calendar for Jira is installed on this instance.`,
    forbidden: refused,
  });
}

/** GET /timeZone/regions lists the time zone regions Calendar for Jira offers and changes nothing. */
export const probeCalendarForJira = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startCalendarForJiraRequest({ method: 'GET', url: '/timeZone/regions' }), timeoutMs);
