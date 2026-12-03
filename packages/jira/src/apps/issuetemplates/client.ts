import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Issue Templates for Jira (Intenso) serves /rest/it/1.0, the API its own pages use, and /rest/api/it/1.0, its public
 * API, which covers default templates. Paths, parameters and beans were read from the app's 8.9.2 Jakarta resources.
 * Neither module has an auth or XSRF filter (its servlet filters only clear a thread-local and wrap the clone page),
 * and the resources the tools use check no permission of their own. A template is a Jira issue the app marks as one;
 * the app keeps which issues are templates, their categories, where they are offered and which are defaults.
 */
const APP_PATH = '/it/1.0';
const PUBLIC_PATH = '/api/it/1.0';

export function startIssueTemplatesRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(APP_PATH, options);
}

const messages = (subject: string) => ({
  notFound: `${subject} was not found (404). Check the key or id, and that Issue Templates for Jira is installed on this instance.`,
  forbidden: (status: number) => `Issue Templates refused this (${status}).`,
});

/** Calls the API Issue Templates' own pages use. */
export const callIssueTemplates = <T = unknown>(options: AppRequest, subject: string): Promise<T> =>
  callApp<T>(APP_PATH, options, messages(subject));

/** Calls Issue Templates' public API. */
export const callIssueTemplatesApi = <T = unknown>(options: AppRequest, subject: string): Promise<T> =>
  callApp<T>(PUBLIC_PATH, options, messages(subject));
