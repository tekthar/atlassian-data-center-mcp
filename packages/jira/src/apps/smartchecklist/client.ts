import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { asRecord } from '../../tools/context.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Smart Checklists for Jira (Railsware) serves /rest/railsware/1.0, its public API, and /rest/railsware/1.internal,
 * which its own issue panel calls. Paths, parameters and beans were read from the app's 7.9.5-11 Jakarta resources;
 * neither module has an auth or XSRF filter of its own. The app keeps checklists in its own tables, checks Jira's
 * permissions itself (PermissionsValidator), and answers a refusal with 400 "You don't have permissions to do this
 * action.", and an unknown issue with 404.
 */
const PUBLIC_PATH = '/railsware/1.0';
const INTERNAL_PATH = '/railsware/1.internal';

export function startSmartChecklistRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(PUBLIC_PATH, options);
}

const REFUSED = 'Smart Checklists refused this: it lets people who may browse the issue or project read its checklists, '
  + 'and people with its template permission read templates.';

const isRefusal = (error: unknown) => {
  const { status, body } = asRecord(error);
  return status === 400 && JSON.stringify(body ?? '').toLowerCase().includes('permission');
};

async function call<T>(basePath: string, options: AppRequest, subject: string): Promise<T> {
  try {
    return await callApp<T>(basePath, options, {
      notFound: `${subject} was not found (404). Check the key, and that Smart Checklists for Jira is installed on this instance.`,
      forbidden: (status) => `${REFUSED} (${status})`,
    });
  } catch (error) {
    if (isRefusal(error)) throw new Error(REFUSED);
    throw error;
  }
}

/** Calls the public API, explaining a 404 and a refusal. */
export const callSmartChecklist = <T = unknown>(options: AppRequest, subject: string): Promise<T> =>
  call<T>(PUBLIC_PATH, options, subject);

/** Calls the API Smart Checklists' issue panel uses, which gives every checklist of an issue. */
export const callSmartChecklistPanel = <T = unknown>(options: AppRequest, subject: string): Promise<T> =>
  call<T>(INTERNAL_PATH, options, subject);
