import { withTimeout } from '@mcp-dc/common';
import type { CancelablePromise } from '../../confluence-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Comala Document Management (`com.comalatech.workflow`), by Appfire, serves two REST APIs under /rest/cw: version 1
 * holds a page's workflow status and the CQL helpers, version 2 the document report, document activity, read
 * confirmations and space workflows. Appfire documents the status, document activity and CQL parts; paths and beans
 * were read from Comala Document Management 10.2.0. No servlet filter stands in front of them: each resource acts as
 * the signed-in Confluence user, so a personal access token works. A page's status and read confirmations need
 * permission to see the page; its activity also needs permission to see its workflow; a space's workflows need space
 * administrator permission.
 */
const BASE_PATHS = { 1: '/rest/cw/1', 2: '/rest/cw/2' } as const;

export type ComalaApiVersion = keyof typeof BASE_PATHS;

export function startComalaRequest<T>(version: ComalaApiVersion, options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATHS[version], options);
}

const refused = (status: number) =>
  `Comala Document Management refused this (${status}). A page's workflow needs permission to see the page and its workflow; a space's workflows need space administrator permission.`;

/** Calls Comala, explaining a 404 and a refusal. */
export function callComala<T = unknown>(version: ComalaApiVersion, options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(BASE_PATHS[version], options, {
    notFound: `${subject} was not found (404). Check the id or key, your access, and that Comala Document Management is installed on this instance.`,
    forbidden: refused,
  });
}

/** The CQL helper behind `awphasworkflow` lists its one value to any signed-in user and changes nothing. */
export const probeComala = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startComalaRequest(1, { method: 'GET', url: '/cql/hasWorkflow' }), timeoutMs);
