import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * WBS Gantt-Chart for Jira (Ricksoft) serves /rest/wbsgantt/1.0, the API its own chart page uses; Ricksoft doesn't
 * document it. Paths, parameters and beans were read from the app's 9.20.4.1220 Jakarta resources. The module has no
 * resource filters, so a personal access token is accepted like a browser session. A chart is a project, a saved
 * filter, a WBS Gantt board or "my issues", and shows the issues its search finds for the signed-in user.
 */
const BASE_PATH = '/wbsgantt/1.0';

export function startWbsGanttRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

/** Calls WBS Gantt-Chart, explaining a 404 and a refusal in terms of the subject and the app itself. */
export function callWbsGantt<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404). Check the key or id, and that WBS Gantt-Chart for Jira is installed on this instance.`,
    forbidden: (status) => `WBS Gantt-Chart refused this (${status}). It shows each chart's issues as the signed-in user may see them.`,
  });
}
