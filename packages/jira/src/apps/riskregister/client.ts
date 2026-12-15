import { withTimeout } from '@mcp-dc/common';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Risk Register for Jira (`com.projectbalm.riskregister.riskregister-jira`), by ProjectBalm, serves the REST API its
 * pages call at /rest/projectbalm/riskregister/1.0. Paths and beans were read from version 9.0.1. No servlet filter
 * stands in front of it: each resource takes the signed-in Jira user, so a personal access token works. A model names
 * the projects it applies to, so a model is shown only when it is the default, which applies to every project without
 * one of its own, when it applies to a project the caller may browse, or to a Jira administrator, and only the
 * projects the caller may browse are named. A risk's model is read only for a project or issue Jira has found for the
 * caller.
 */
const BASE_PATH = '/projectbalm/riskregister/1.0';

/** Calls Risk Register, explaining a 404 and a refusal. */
export const callRiskRegister = <T = unknown>(options: AppRequest, subject: string): Promise<T> =>
  callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404). Check the id, and that Risk Register is installed and enabled on this instance.`,
    forbidden: (status) => `Risk Register refused this (${status}).`,
  });

/** GET /models, the risk models' names, read from the app's tables; open to any signed-in user, it changes nothing. */
export const probeRiskRegister = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/models' }), timeoutMs);
