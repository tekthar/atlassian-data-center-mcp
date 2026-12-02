import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Jira Workflow Toolbox (Decadis) serves two REST modules, read from the app's 3.5.13 Jakarta resources: the
 * workflow toolbox at /rest/decadis-jwt/1.0 (its audit log, web service connections and remote actions) and its
 * automation at /rest/toolbox-automation/1.0 (rules). Neither has an auth or XSRF filter of its own. The routes the
 * tools use check Jira's Administer global permission in their handlers (AuthHelper.checkUserIsAdmin) and answer 403
 * otherwise; the audit log also answers 403 while JWT isn't licensed.
 */
const TOOLBOX_PATH = '/decadis-jwt/1.0';
const AUTOMATION_PATH = '/toolbox-automation/1.0';

export function startJwtRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(TOOLBOX_PATH, options);
}

const messages = (subject: string) => ({
  notFound: `${subject} was not found (404). Check the id, and that Jira Workflow Toolbox is installed on this instance.`,
  forbidden: (status: number) => `Jira Workflow Toolbox refused this (${status}). Its audit log, rules and connections need a Jira administrator, and the audit log a valid JWT license.`,
});

/** Calls the workflow toolbox module, explaining a 404 and a refusal. */
export const callJwt = <T = unknown>(options: AppRequest, subject: string): Promise<T> =>
  callApp<T>(TOOLBOX_PATH, options, messages(subject));

/** Calls the automation module, explaining a 404 and a refusal. */
export const callJwtAutomation = <T = unknown>(options: AppRequest, subject: string): Promise<T> =>
  callApp<T>(AUTOMATION_PATH, options, messages(subject));
