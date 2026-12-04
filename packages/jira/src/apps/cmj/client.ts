import { withTimeout } from '@atlassian-dc-mcp/common';
import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { asRecord } from '../../tools/context.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Configuration Manager for Jira (CMJ, by Appfire, formerly Botron) serves its documented public API at
 * /rest/configuration-manager/api/1.7 (snapshots and deployments) and the API its admin pages use at
 * /rest/configuration-manager/1.0 (among others, the audit log). Paths and beans were read from CMJ 9.2.0-jira11.
 * Every resource sits behind CMJ's PermissionResourceFilterRest, which answers 403 to anyone without Jira's
 * Administer or System administer global permission, and carries @WebSudoRequired. Appfire documents the public API
 * for scripts that authenticate with basic auth, and the admin routes sit behind the same two checks.
 */
const API_PATH = '/configuration-manager/api/1.7';
const ADMIN_PATH = '/configuration-manager/1.0';

const messages = (subject: string) => ({
  notFound: `${subject} was not found (404). Check the id, and that Configuration Manager for Jira is installed on this instance.`,
  forbidden: (status: number) => `Configuration Manager for Jira refused this (${status}). It answers Jira administrators only, and needs a valid CMJ license.`,
});

export function startCmjRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(API_PATH, options);
}

/** Calls CMJ's public API, explaining a 404 and a refusal. */
export const callCmjApi = <T = unknown>(options: AppRequest, subject: string): Promise<T> =>
  callApp<T>(API_PATH, options, messages(subject));

/** Calls the API CMJ's admin pages use, explaining a 404 and a refusal. */
export const callCmjAdmin = <T = unknown>(options: AppRequest, subject: string): Promise<T> =>
  callApp<T>(ADMIN_PATH, options, messages(subject));

const refused = (error: unknown) => [401, 403].includes(Number(asRecord(error).status));

/**
 * Lists the snapshots, which changes nothing. CMJ refuses everyone but Jira administrators, so a 401 or 403 means
 * every tool would be refused too: detection then leaves CMJ out as it does an app that isn't installed, without a
 * warning.
 */
export const probeCmj = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startCmjRequest({ method: 'GET', url: '/snapshots' }), timeoutMs).catch((error: unknown) => {
    if (refused(error)) throw Object.assign(new Error('Configuration Manager for Jira answers Jira administrators only'), { status: 404 });
    throw error;
  });
