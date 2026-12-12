import { withTimeout } from '@mcp-dc/common';
import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Elements Connect (`com.valiantys.jira.plugins.SQLFeed`, formerly nFeed), by Elements, serves its REST resources at
 * both /rest/nfeed and /rest/elements-connect, the base Elements documents. Paths and beans were read from Elements
 * Connect 8.0.12, for Jira 11, and match 7.4.9, for Jira 10. Version 1.0 renders a connected field's values on an
 * issue; version 3.0 holds the field runtime its edit forms call and the API its admin pages call. There is no servlet
 * filter in front of them: each resource takes the signed-in Jira user, so a personal access token works. The admin
 * routes answer Jira administrators only.
 */
const BASE_PATH = '/elements-connect';
export const RENDER_PATH = `${BASE_PATH}/1.0`;
export const RUNTIME_PATH = `${BASE_PATH}/3.0`;

export function startElementsConnectRequest<T>(basePath: string, options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(basePath, options);
}

const messages = (subject: string, refusal: string) => ({
  notFound: `${subject} was not found (404), or you may not see it. Check the id, and that Elements Connect is installed on this instance.`,
  forbidden: (status: number) => `Elements Connect refused this (${status}). ${refusal}`,
});

/** Calls Elements Connect's field routes, explaining a 404 and a refusal. */
export const callElementsConnect = <T = unknown>(basePath: string, options: AppRequest, subject: string): Promise<T> =>
  callApp<T>(basePath, options, messages(subject, 'It shows a field\'s values to those who may browse the issue, and its options to those who may edit it.'));

/** Calls the API Elements Connect's admin pages use, explaining a 404 and a refusal. */
export const callElementsConnectAdmin = <T = unknown>(options: AppRequest, subject: string): Promise<T> =>
  callApp<T>(RUNTIME_PATH, options, messages(subject, 'Its configuration answers Jira administrators only, and needs a valid Elements Connect license.'));

/** GET /3.0/nFeed/field/input/configuration with no field ids answers an empty list to any signed-in user and changes nothing. */
export const probeElementsConnect = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startElementsConnectRequest(RUNTIME_PATH, { method: 'GET', url: '/nFeed/field/input/configuration' }), timeoutMs);
