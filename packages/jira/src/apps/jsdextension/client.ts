import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Extension for Jira Service Management (Deviniti, formerly Intenso) serves /rest/sp4jsd/1.0. Paths, parameters and
 * beans were read from the app's 9.4.2 Jakarta resources. Its servlet filters cover customer portal pages and
 * Service Management's own routes, not /rest/sp4jsd, and the resources the tools use carry no access annotation, so
 * any licensed Jira user may read them; none checks a permission of its own.
 */
const BASE_PATH = '/sp4jsd/1.0';

export function startJsdExtensionRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

/** Calls Extension for JSM, explaining a 404 and a refusal in terms of the subject and the app itself. */
export function callJsdExtension<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404). Check that Extension for Jira Service Management is installed on this instance.`,
    forbidden: (status) => `Extension for Jira Service Management refused this (${status}). Its settings need a licensed Jira user.`,
  });
}
