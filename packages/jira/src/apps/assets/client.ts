import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Assets (formerly Insight), the CMDB that comes with Jira Service Management Data Center, serves /rest/assets/1.0,
 * and the same routes at the older /rest/insight/1.0. Paths, parameters and beans were read from Assets
 * 21.3.13-REL-0001, bundled with JSM 11.3.13. Assets shows each object schema only to the people its roles let in.
 */
const BASE_PATH = '/assets/1.0';

export function startAssetsRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

/** Calls Assets, explaining a 404 and a refusal in terms of the subject and Assets itself. */
export function callAssets<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404). Check the key or id, and that Assets, which comes with Jira Service Management, is on this instance.`,
    forbidden: (status) => `Assets refused this (${status}). It shows each object schema only to the people its roles let in.`,
  });
}
