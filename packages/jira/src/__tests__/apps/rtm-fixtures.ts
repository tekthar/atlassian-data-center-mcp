import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { registerRtmReadTools } from '../../apps/rtm/read-tools.js';

/*
 * Shared by the Requirements & Test Management tests, which mock request.js themselves. Routes are answered by
 * `METHOD url`, with the app's URLs as sent and Jira's before their {placeholders} are filled; an Error answer is
 * thrown and a function is called with the request.
 *
 * The caller may browse QA (10000). In ADM (10002) they administer the project without Browse projects, and Jira
 * answers 404 for SEC (10003). Jira's search finds the QA issues below for them, and never SEC-1 (30001) or QA-99
 * (20099), an issue in QA under a security level they aren't in.
 */

export interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
  body?: Record<string, unknown>;
}

export const mockedRequest = request as jest.Mock;

export const BASE = '/rtm/1.0';
export const PROBE = `GET ${BASE}/testkey/mcp-dc-probe`;
export const TREE = `GET ${BASE}/api/v2/tree/10000/test-cases`;
export const REQUIREMENT = `GET ${BASE}/api/requirement/QA-1`;
export const TEST_CASE = `GET ${BASE}/api/v2/test-case/QA-2`;
export const TEST_PLAN = `GET ${BASE}/api/test-plan/QA-10`;
export const TEST_EXECUTION = `GET ${BASE}/api/v2/test-execution/QA-20`;
export const TCE = (testKey: string) => `GET ${BASE}/api/v2/test-case-execution/${testKey}`;
export const SEARCH = 'POST /api/2/search';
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
/** The app's refusal: a 400 with its message, whatever the reason. */
export const refusal = (message: string) =>
  Object.assign(new Error('Bad Request'), { status: 400, body: { errorMessages: [message] } });

const IDS: Record<string, string> = { QA: '10000', ADM: '10002', SEC: '10003' };

const permissions = (options: RequestOptions) => {
  const key = options.query?.projectKey ?? Object.keys(IDS).find((name) => IDS[name] === options.query?.projectId);
  if (key !== 'QA' && key !== 'ADM') throw apiError(404);
  return { permissions: { BROWSE_PROJECTS: { key: 'BROWSE_PROJECTS', havePermission: key === 'QA' } } };
};

const projects = (options: RequestOptions) => {
  const key = String(options.path?.projectIdOrKey);
  if (key !== 'QA' && key !== 'ADM') throw apiError(404);
  return { id: IDS[key], key, name: key === 'QA' ? 'Quality' : 'Admin only' };
};

const USERS: Record<string, string> = { JIRAUSER1: 'Jane Smith', JIRAUSER2: 'Ben Wong' };

const users = (options: RequestOptions) => {
  const name = USERS[String(options.query?.key ?? options.query?.username)];
  if (!name) throw apiError(404);
  return { key: options.query?.key, name: 'jsmith', emailAddress: 'jane@example.com', displayName: name };
};

/** The issues Jira's search finds for the caller, by id. */
export const VISIBLE: Record<string, [string, string]> = {
  20001: ['QA-1', 'Pay by card'],
  20002: ['QA-2', 'Card payment works'],
  20003: ['QA-3', 'Card is declined'],
  20004: ['QA-4', 'Wallet payment works'],
  20010: ['QA-10', 'Release 2.0 regression'],
  20020: ['QA-20', 'Regression on staging'],
  20021: ['QA-21', 'Regression on production'],
  20030: ['QA-30', 'Card form crashes'],
};

const search = (options: RequestOptions) => {
  const ids = String(options.body?.jql).replace(/^id in \(|\)$/g, '').split(', ');
  const issues = ids.filter((id) => VISIBLE[id])
    .map((id) => ({
      id, key: VISIBLE[id][0], self: `https://jira.example.com/rest/api/2/issue/${id}`,
      fields: { summary: VISIBLE[id][1] },
    }));
  return { startAt: 0, maxResults: ids.length, total: issues.length, issues };
};

/** Jira's own routes, as the caller sees them. */
export const JIRA = { [MY_PERMISSIONS]: permissions, [PROJECT]: projects, [USER]: users, [SEARCH]: search };

/** The issue ids each search asked about, a search at a time. */
export const searched = () => calls(SEARCH).map((call) => String(call[1].body.jql));

export function setup(): ReturnType<typeof createRecordingRegistrar> {
  const recorder = createRecordingRegistrar();
  registerRtmReadTools(recorder.registrar, {
    instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}

/** What the four kinds of item share, as the app answers them. */
export const COMMON = {
  projectKey: 'QA', description: 'Pay with a *saved* card', assigneeId: 'JIRAUSER1', parentTestKey: 'QA-F-3',
  priority: { id: 3, name: 'High' }, status: { id: 1, name: 'To Do' }, labels: ['checkout'],
  components: [{ id: 5, name: 'Web' }], versions: [{ id: 7, name: '2.0' }],
};

/** A step with its cells, as the app keeps them by column. */
export const step = (ordinal: number, action: string, expected: string) => ({
  id: 900 + ordinal, uuid: `u-${ordinal}`, ordinal,
  stepColumns: [
    { id: 1, columnId: 11, ordinal: 1, name: 'Action', value: action },
    { id: 2, columnId: 12, ordinal: 2, name: 'Expected result', value: expected },
    { id: 3, columnId: 13, ordinal: 3, name: 'Data', value: '' },
  ],
  stepAttachments: [{ id: 44, fileName: 'card.png' }],
});
