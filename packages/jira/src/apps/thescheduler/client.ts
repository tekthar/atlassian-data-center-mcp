import { withTimeout } from '@atlassian-dc-mcp/common';
import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { ProjectService } from '../../jira-client/index.js';
import { asRecord } from '../../tools/context.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * The Scheduler for Jira Data Center (`pl.com.tt.jira.plugin.theschedulerpro`), by Transition Technologies PSC,
 * serves the REST API its own pages call at /rest/thescheduler/1.0; TTPSC doesn't publish it. Paths and beans were
 * read from The Scheduler 6.18.0.11. There is no servlet filter in front of it: each resource takes the signed-in
 * Jira user, so a personal access token works. A project's scheduled issues and runs need The Scheduler switched on
 * for the project, access to it there and permission to browse the project; every project's at once needs a Jira
 * administrator. Refusals are 403, an unknown or switched-off project 400, and an unknown scheduled issue 404.
 */
const BASE_PATH = '/thescheduler/1.0';

export function startTheSchedulerRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

const refused = (status: number) =>
  `The Scheduler refused this (${status}). A project's scheduled issues need The Scheduler switched on for the project, access to it there and permission to browse the project; every project's at once needs a Jira administrator.`;

/** Calls The Scheduler, explaining a 404 and a refusal. */
export function callTheScheduler<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404). Check the id, and that The Scheduler is installed on this instance.`,
    forbidden: refused,
  });
}

/** The Scheduler takes projects by numeric id; Jira answers 404 for a project the caller may not browse. */
export const projectIdOf = async (projectKey: string): Promise<number> =>
  Number(asRecord(await ProjectService.getProject(projectKey)).id);

/** GET /users/user-timezone answers the signed-in user's time zone and changes nothing. */
export const probeTheScheduler = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startTheSchedulerRequest({ method: 'GET', url: '/users/user-timezone' }), timeoutMs);
