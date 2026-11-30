import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Email This Issue (Meta-Inf) serves /rest/jeti/1.0. Paths, parameters and beans were read from the app's 10.8.1-GA
 * (Jira 11.3) and 10.0.7-GA (Jira 9.4 to 10.7) resources, EmailResource and ValidationResource, which are the same in
 * both for the routes used; their OpenAPI annotations document the email routes for personal access tokens. Every
 * email route answers 401 while the app's license isn't valid, and 403 when the user lacks the app's permission on the
 * issue or the issue doesn't exist.
 */
const BASE_PATH = '/jeti/1.0';

export function startJetiRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

/** Calls Email This Issue, explaining a 404 and a refusal in terms of the subject and the app itself. */
export function callJeti<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404). Check that Email This Issue is installed on this instance.`,
    forbidden: (status) => (status === 401
      ? 'Email This Issue refused this (401). It does while its license isn\'t valid.'
      : `Email This Issue refused this (${status}). ${subject} may not exist, or you lack Email This Issue's permission on it: `
        + 'reading its emails needs permission to send email from the issue and to see its email audit log.'),
  });
}
