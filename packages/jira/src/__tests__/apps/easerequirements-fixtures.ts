import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { registerEaseRequirementsReadTools } from '../../apps/easerequirements/read-tools.js';

/*
 * Shared by the easeRequirements tests, which mock request.js themselves. Routes are answered by `METHOD url`, with
 * URLs before their {placeholders} are filled; an Error answer is thrown and a function is called with the request.
 *
 * The caller may browse REQ (10000) and LIB (10002). In ADM (10001) they administer the project without Browse
 * projects, and Jira answers 404 for SEC. Jira's search finds the REQ and LIB issues below for them, and never SEC-4
 * (40004). Jira shows them Jane Doe, username jdoe, and nobody behind the username ghost.
 */

export interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
  body?: Record<string, unknown>;
}

export const mockedRequest = request as jest.Mock;

export const BASE = '/com.easesolutions.jira.plugins.requirements/1.0';
export const VERSION = `GET ${BASE}/version`;
export const PROJECTS = `GET ${BASE}/projects`;
export const TREE = `GET ${BASE}/tree/{prjKey}/foldertree/{id}`;
export const CHILDREN = `GET ${BASE}/child-req/{prjKey}/{parentKey}`;
export const PATHS = `GET ${BASE}/issue/req-path/{jql}`;
export const BASELINES = `GET ${BASE}/baselines/project/{prjKey}`;
export const BASELINE = `GET ${BASE}/baseline/{id}`;
export const SEARCH = 'POST /api/2/search';
export const ISSUE = 'GET /api/2/issue/{issueIdOrKey}';
export const MY_PERMISSIONS = 'GET /api/2/mypermissions';
export const PROJECT = 'GET /api/2/project/{projectIdOrKey}';
export const USER = 'GET /api/2/user';

export function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

export const calls = (route: string) =>
  mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);
export const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

const PROJECT_IDS: Record<string, string> = { REQ: '10000', ADM: '10001', LIB: '10002' };

const permissions = (options: RequestOptions) => {
  const key = options.query?.projectKey
    ?? Object.keys(PROJECT_IDS).find((name) => PROJECT_IDS[name] === options.query?.projectId);
  if (typeof key !== 'string' || !PROJECT_IDS[key]) throw apiError(404);
  return { permissions: { BROWSE_PROJECTS: { havePermission: key !== 'ADM' } } };
};
const project = (options: RequestOptions) => {
  const key = String(options.path?.projectIdOrKey);
  if (!PROJECT_IDS[key]) throw apiError(404);
  return { id: PROJECT_IDS[key], key };
};

export const ISSUES: Record<string, { key: string; summary: string }> = {
  20001: { key: 'REQ-1', summary: 'Sign in' },
  20002: { key: 'REQ-2', summary: 'Password reset' },
  20003: { key: 'REQ-3', summary: 'Session timeout' },
  30007: { key: 'LIB-7', summary: 'Shared auth rule' },
};
const issue = (options: RequestOptions) => {
  const wanted = String(options.path?.issueIdOrKey).toUpperCase();
  const found = Object.entries(ISSUES).find(([, entry]) => entry.key === wanted);
  if (!found) throw apiError(404);
  return { id: found[0], key: found[1].key, fields: { summary: found[1].summary } };
};
const search = (options: RequestOptions) => {
  const ids = String(options.body?.jql).match(/\d+/g) ?? [];
  const issues = ids.filter((id) => ISSUES[id])
    .map((id) => ({ id, key: ISSUES[id].key, fields: { summary: ISSUES[id].summary } }));
  return { issues, total: issues.length };
};
const user = (options: RequestOptions) => {
  if (options.query?.username !== 'jdoe') throw apiError(404);
  return { name: 'jdoe', key: 'JIRAUSER10', displayName: 'Jane Doe', emailAddress: 'jane@example.com' };
};

/** Jira's own routes, answered as for the caller described above. */
export const JIRA_ROUTES = {
  [MY_PERMISSIONS]: permissions, [PROJECT]: project, [ISSUE]: issue, [SEARCH]: search, [USER]: user,
};

export function setup(): ReturnType<typeof createRecordingRegistrar> {
  const recorder = createRecordingRegistrar();
  registerEaseRequirementsReadTools(recorder.registrar, {
    instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}
