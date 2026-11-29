import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Rich Filters for Jira Dashboards (Qotilabs) serves /rest/qoti-rich-filters/1.0, declared in the app's
 * dynamic/modules/rest-jira11.xml rather than its atlassian-plugin.xml. Paths, parameters and beans were read from the
 * app's 4.1.0-jira11 Jakarta REST resources. Rich Filters shows each rich filter only to the people it is shared with.
 */
const BASE_PATH = '/qoti-rich-filters/1.0';

export function startRichFiltersRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

/** Calls Rich Filters, explaining a 404 and a refusal in terms of the subject and the app itself. */
export function callRichFilters<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404). Check the id, that it is shared with you, and that Rich Filters for Jira Dashboards is installed on this instance.`,
    forbidden: (status) => `Rich Filters refused this (${status}). It shows each rich filter only to the people it is shared with, and some details only to its administrators.`,
  });
}
