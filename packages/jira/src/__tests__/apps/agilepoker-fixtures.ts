import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { registerAgilePokerReadTools } from '../../apps/agilepoker/read-tools.js';

/*
 * Shared by the Agile Poker tests, which mock request.js themselves. Routes are answered by `METHOD url`, with URLs
 * before their {placeholders} are filled; an Error answer is thrown and a function is called with the request.
 *
 * Jira Software shows the caller board 7 and answers 404 for board 9. Jira shows them Jane Doe (JIRAUSER10), Ravi
 * Patel (JIRAUSER11) and Mia Chen (JIRAUSER12), and nobody behind JIRAUSER99. Jira's search finds TEAM-1, TEAM-2 and
 * LIB-7 for them, and never SEC-4 (40004).
 */

export interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
  body?: Record<string, unknown>;
}

export const mockedRequest = request as jest.Mock;

export const BASE = '/pokerng/1.0';
export const SETTINGS = `GET ${BASE}/global-settings`;
export const SESSIONS = `GET ${BASE}/session/board/{boardId}`;
export const SESSION = `GET ${BASE}/session/id/{sessionId}`;
export const REFERENCES = `GET ${BASE}/triangulation/referenceIssues/{sessionId}`;
export const ROUNDS = `GET ${BASE}/session/scoped/{sessionId}/rounds`;
export const BOARD_SETTINGS = `GET ${BASE}/board/{boardId}/settings`;
export const BOARD = 'GET /agile/1.0/board/{boardId}';
export const SEARCH = 'POST /api/2/search';
export const ISSUE = 'GET /api/2/issue/{issueIdOrKey}';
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

const board = (options: RequestOptions) => {
  if (options.path?.boardId !== 7) throw apiError(404);
  return { id: 7, name: 'Team board', type: 'scrum', self: 'https://jira.example.com/rest/agile/1.0/board/7' };
};

const PEOPLE: Record<string, string> = { JIRAUSER10: 'Jane Doe', JIRAUSER11: 'Ravi Patel', JIRAUSER12: 'Mia Chen' };
const user = (options: RequestOptions) => {
  const key = String(options.query?.key ?? '');
  if (!PEOPLE[key]) throw apiError(404);
  return { key, name: key.toLowerCase(), displayName: PEOPLE[key], emailAddress: `${key}@example.com` };
};

export const ISSUES: Record<string, { key: string; summary: string }> = {
  20001: { key: 'TEAM-1', summary: 'Sign in' },
  20002: { key: 'TEAM-2', summary: 'Password reset' },
  30007: { key: 'LIB-7', summary: 'Shared auth rule' },
};
const search = (options: RequestOptions) => {
  const jql = String(options.body?.jql);
  const wanted: string[] = jql.startsWith('key in') ? jql.match(/[A-Z]+-\d+/g) ?? [] : jql.match(/\d+/g) ?? [];
  const issues = Object.entries(ISSUES).filter(([id, issue]) => wanted.includes(id) || wanted.includes(issue.key))
    .map(([id, issue]) => ({ id, key: issue.key, fields: { summary: issue.summary } }));
  return { issues, total: issues.length };
};
const issue = (options: RequestOptions) => {
  const wanted = String(options.path?.issueIdOrKey).toUpperCase();
  const found = Object.entries(ISSUES).find(([, entry]) => entry.key === wanted);
  if (!found) throw apiError(404);
  return { id: found[0], key: found[1].key, fields: { summary: found[1].summary } };
};

/** Jira's own routes, answered as for the caller described above. */
export const JIRA_ROUTES = { [BOARD]: board, [USER]: user, [SEARCH]: search, [ISSUE]: issue };

/** A person as the app names one, with the username, avatar and presence the tools leave out. */
export const person = (userKey: string, displayName: string, isObserver = false) => ({
  userKey, userName: userKey.toLowerCase(), displayName, isObserver, online: true,
  avatarUrl: `https://jira.example.com/secure/useravatar?ownerId=${userKey.toLowerCase()}`,
});

export const REFINEMENT = {
  sessionId: 31, boardId: 7, name: 'Sprint 12 refinement', mode: 'SCOPED_PUBLIC', state: 'OPEN',
  allowCustomValues: true, displayAverage: false, resultSuggestion: 'consensus', isEditable: true,
  estimationFieldId: 'customfield_10002', timers: [60, 120],
  scrumMasters: [{ userKey: 'JIRAUSER10', userName: 'jirauser10', displayName: 'Jane Doe' }], scrumMaster: null,
  participants: [person('JIRAUSER10', 'Jane Doe'), person('JIRAUSER11', 'Ravi Patel'),
    person('JIRAUSER12', 'Mia Chen', true), person('JIRAUSER99', 'Someone hidden')],
};
export const ASYNC = {
  sessionId: 32, boardId: 7, name: 'Backlog sizing', mode: 'ASYNCHRONOUS', state: 'CLOSED',
  scrumMasters: [], scrumMaster: { userKey: 'JIRAUSER11', userName: 'jirauser11', displayName: 'Ravi Patel' },
  participants: [person('JIRAUSER11', 'Ravi Patel')],
};

export function setup(): ReturnType<typeof createRecordingRegistrar> {
  const recorder = createRecordingRegistrar();
  registerAgilePokerReadTools(recorder.registrar, {
    instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}
