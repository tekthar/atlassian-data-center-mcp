import { withTimeout } from '@atlassian-dc-mcp/common';
import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * AIO Tests for Jira Data Center (`com.kaanha.jira.tcms`, by Navarambh) serves its documented public API at
 * /rest/aio-tcms-api/1.0, every route under /project/{jiraProjectIdOrKey}. Paths and beans were read from AIO Tests
 * 4.9.9.6.11. HostedPublicApiAuthenticationFilter takes the signed-in Jira user from a Basic or Bearer Authorization
 * header, so a personal access token works, and answers 401 when AIO's license has lapsed;
 * HostedPublicApiPermissionFilter then checks the user may browse the project and that AIO Tests is on for it, and
 * answers 401 when not. The API the app's own pages use, /rest/aio-tcms/1.0, sits behind
 * HostedMainAuthenticationFilter, which takes the same signed-in user. Both record the AIO tenant and user the
 * first time a user calls, as every AIO page does.
 */
const API_PATH = '/aio-tcms-api/1.0';
const PAGES_PATH = '/aio-tcms/1.0';

export function startAioTestsRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(API_PATH, options);
}

/** Calls AIO Tests' public API, explaining a 404 and a refusal. */
export function callAioTests<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(API_PATH, options, {
    notFound: `${subject} was not found (404). Check the key or id, and that AIO Tests is installed on this instance.`,
    forbidden: (status) => `AIO Tests refused this (${status}). It needs a valid AIO Tests license, AIO Tests turned on for the project, and a Jira user who may browse the project and is in a group AIO Tests lets in.`,
  });
}

/**
 * GET /user/keep-alive, which the app's pages call to keep a session going, answers 200 with no body to any
 * signed-in user and does nothing else. Every public API route needs a project, so detection uses this one.
 */
export const probeAioTests = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(PAGES_PATH, { method: 'GET', url: '/user/keep-alive' }), timeoutMs);
