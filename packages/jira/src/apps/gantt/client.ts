import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Gantt Charts for Structure by Tempo serves a public REST API at /rest/structure-gantt/public/1.0. Paths, parameters
 * and beans were read from the app's 5.1.0 Jakarta resources (GanttChartPublicResource, BaselinePublicResource,
 * LevelingPublicResource). Every route answers 403 while Gantt's license isn't valid, and Gantt shows a chart only to
 * people who may view its structure.
 */
const BASE_PATH = '/structure-gantt/public/1.0';

export function startGanttRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

/** Calls Gantt's public API, explaining a 404 and a refusal in terms of the subject and Gantt itself. */
export function callGantt<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404). Check the id, that you may view its structure, and that Gantt Charts for Structure is installed on this instance.`,
    forbidden: (status) => `Gantt Charts for Structure refused this (${status}). It does when its license isn't valid, and for a structure you may not view.`,
  });
}
