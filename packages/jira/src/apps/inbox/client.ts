import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Inbox for Jira (Rixter) serves /rest/inbox/1.0. Paths, parameters and answers were read from the app's 6.1.1
 * Jakarta REST resources: InboxController under /message, ReminderRestController under /reminder. Every route acts
 * on the signed-in user's own inbox; reminders also need the user to browse the issue.
 */
const BASE_PATH = '/inbox/1.0';

export function startInboxRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

/** Calls Inbox, explaining a 404 and a refusal in terms of the subject and the app itself. */
export function callInbox<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404). Check the id, and that Inbox for Jira is installed on this instance.`,
    forbidden: (status) => `Inbox for Jira refused this (${status}). Reminders need you to browse the issue's project.`,
  });
}
