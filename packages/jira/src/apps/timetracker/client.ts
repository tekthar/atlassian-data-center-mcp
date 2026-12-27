import { withTimeout } from '@mcp-dc/common';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Timetracker for Jira (`org.everit.jira.timetracker.plugin`), by STAGIL by catworkx (formerly Everit), serves the REST
 * API its pages and its documented public API call at /rest/jttp-rest/latest. Paths and beans were read from version
 * 7.0.2. No servlet filter stands in front of it: each resource takes the signed-in Jira user, so a personal access
 * token works. Only the routes named here are called; the app's others save, copy, move and delete worklogs, reset a
 * report's criteria and send reminders.
 */
const BASE_PATH = '/jttp-rest/latest';

/** What to say when `subject` isn't there, or is there but hidden from the caller, so the two read alike. */
export const notFoundMessage = (subject: string): string =>
  `${subject} was not found (404). Check the id, and that Timetracker is installed and enabled on this instance.`;

/** Calls Timetracker, explaining a 404 and a refusal. */
export const callTimetracker = <T = unknown>(options: AppRequest, subject: string): Promise<T> =>
  callApp<T>(BASE_PATH, options, {
    notFound: notFoundMessage(subject),
    forbidden: (status) => `Timetracker refused this (${status}). Its reports are open only to the groups its settings name.`,
  });

/**
 * GET /worklog-category/getEnabledCategories, the worklog attributes people may pick, read from the app's tables. Open
 * to the Timetracker groups its settings name, everyone when none is named; it changes nothing.
 */
export const probeTimetracker = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/worklog-category/getEnabledCategories' }), timeoutMs);
