import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { registerEasyAgileRoadmapsReadTools } from '../../apps/easyagileroadmaps/read-tools.js';

/*
 * Shared by the Easy Agile Roadmaps tests, which mock request.js themselves. Routes are answered by `METHOD url`, with
 * URLs before their {placeholders} are filled; an Error answer is thrown and a function is called with the request.
 * Jira Software shows the caller boards 12 (Web team, filter 10400) and 14 (Ops team), not 13; its search finds issues
 * 20001 (WEB-1), 20002 (WEB-2) and 20003 (OPS-3), never 20009; and it shows version 30001, not 30003. A board's roadmap
 * is kept in its properties, an issue's bars in its `ear-schedules` property.
 */
export interface RequestOptions {
  method: string; url: string; path?: Record<string, unknown>; query?: Record<string, unknown>;
  body?: Record<string, unknown>;
}

export const mockedRequest = request as jest.Mock;
export const BASE = '/ear/1.0';
export const PROBE = `GET ${BASE}/config`;
export const ISSUES = `GET ${BASE}/issues/properties`;
export const BOARD = 'GET /agile/1.0/board/{boardId}';
export const BOARD_CONFIGURATION = 'GET /agile/1.0/board/{boardId}/configuration';
export const BOARD_PROPERTY = 'GET /agile/1.0/board/{boardId}/properties/{propertyKey}';
export const ISSUE = 'GET /api/2/issue/{issueIdOrKey}';
export const ISSUE_PROPERTY = 'GET /api/2/issue/{issueIdOrKey}/properties/{propertyKey}';
export const SEARCH = 'POST /api/2/search';
export const VERSION = 'GET /api/2/version/{id}';
export const PRIVATE_DATA = /@|SECRET-TRACE|#0052cc/;

export const apiError = (status: number, body?: unknown) =>
  Object.assign(new Error(String(status)), { status, statusText: 'Error', body });

const BOARDS: Record<string, { name: string; filter: number }> = {
  12: { name: 'Web team', filter: 10400 }, 14: { name: 'Ops team', filter: 10401 },
};
const SHOWN_ISSUES: Record<string, { key: string; summary: string }> = {
  20001: { key: 'WEB-1', summary: 'Login fails' }, 20002: { key: 'WEB-2', summary: 'Checkout is slow' },
  20003: { key: 'OPS-3', summary: 'Build agent is full' },
};
const VERSIONS: Record<string, Record<string, unknown>> = {
  30001: { id: '30001', name: '1.0', projectId: 10000, releaseDate: '2027-03-01', released: false, archived: false,
    self: 'https://jira.example.com/rest/api/2/version/30001', description: 'Ask ana.lima@example.com' },
};

/** The themes of board 12: one of the app's own for issues without a theme, and two of the team's. */
export const THEMES = [
  { id: 'no-theme', name: '', rows: ['row-0'] },
  { id: 'theme-a', name: 'Checkout', rows: ['row-1', 'row-2'], version: 3 },
  { id: 'theme-b', name: 'Mail to ana.lima@example.com', rows: ['row-3'] },
];
/** Markers of board 12 as the app writes them now: two versions, a span of dates, a single day and today's line. */
export const MARKERS = [
  { id: 'a1b2c', t: 'V', v: 30001 }, { id: 'd3e4f', t: 'V', v: '30003' },
  { id: 'g5h6i', t: 'D', s: '010227', e: '150227', c: '#0052cc', ti: 'Code freeze' },
  { id: 'j7k8l', t: 'D', s: '010499', c: '#0052cc', ti: 'Launch' },
  { id: 'NOW', type: 'NOW_MARKER' },
];

const board = (options: RequestOptions) => {
  const found = BOARDS[String(options.path?.boardId)];
  if (!found) throw apiError(404);
  return { id: Number(options.path?.boardId), name: found.name, type: 'scrum', self: 'https://jira.example.com/x' };
};
const configuration = (options: RequestOptions) => {
  const found = BOARDS[String(options.path?.boardId)];
  if (!found) throw apiError(404);
  return { id: options.path?.boardId, filter: { id: String(found.filter), self: 'https://jira.example.com/f' } };
};
const search = (options: RequestOptions) => {
  const wanted = String(options.body?.jql).match(/\d+/g) ?? [];
  const issues = wanted.filter((id) => SHOWN_ISSUES[id])
    .map((id) => ({ id, key: SHOWN_ISSUES[id].key, fields: { summary: SHOWN_ISSUES[id].summary } }));
  return { issues, total: issues.length };
};
const issue = (options: RequestOptions) => {
  const found = Object.entries(SHOWN_ISSUES)
    .find(([, row]) => row.key === String(options.path?.issueIdOrKey).toUpperCase());
  if (!found) throw apiError(404);
  return { id: found[0], key: found[1].key, fields: { summary: found[1].summary } };
};
const version = (options: RequestOptions) => {
  const found = VERSIONS[String(options.path?.id)];
  if (!found) throw apiError(404);
  return found;
};

/** Board properties, by board id and key; a missing one is answered 404, as Jira does. */
export function boardProperties(properties: Record<string, Record<string, unknown>>) {
  return (options: RequestOptions) => {
    const value = properties[String(options.path?.boardId)]?.[String(options.path?.propertyKey)];
    if (value === undefined) throw apiError(404);
    return { key: options.path?.propertyKey, value };
  };
}

/** Jira's own routes, answered as for the caller described above; board 12 has the themes and markers above. */
export const JIRA_ROUTES: Record<string, unknown> = {
  [BOARD]: board, [BOARD_CONFIGURATION]: configuration, [SEARCH]: search, [ISSUE]: issue, [VERSION]: version,
  [BOARD_PROPERTY]: boardProperties({ 12: { 'EA-themes': THEMES, 'ear-markers': MARKERS } }),
};

export function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const all: Record<string, unknown> = { ...JIRA_ROUTES, ...routes };
    const route = all[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

export const calls = (route: string) =>
  mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);
export const appCalls = () => mockedRequest.mock.calls.filter((call) => String(call[1].url).startsWith(BASE));

export function setup(): ReturnType<typeof createRecordingRegistrar> {
  const recorder = createRecordingRegistrar();
  registerEasyAgileRoadmapsReadTools(recorder.registrar, {
    instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}

const bar = (boardId: number | string, issueId: string, extra: Record<string, unknown>) =>
  ({ id: `bar-${issueId}-${boardId}`, boardId, issueId, visible: true, left: 120, right: 480, ...extra });

/** The app's answer for board 12's scheduled issues: WEB-1, WEB-2, an issue Jira hides, and OPS-3 on board 14 only. */
export const ISSUES_ANSWER = {
  startAt: 0, maxResults: 50, total: 4,
  issues: [
    { id: 20001, key: 'WEB-1', properties: { 'ear-schedules': [
      bar(12, '20001', { start: Date.UTC(2027, 0, 4), end: Date.UTC(2027, 0, 29), themeId: 'theme-a', row: 'row-1' }),
      bar('13', '20001', { start: '2027-02-01', end: '2027-02-12', themeId: 'theme-x', row: 'row-9' }),
    ] } },
    { id: 20002, key: 'WEB-2', properties: { 'ear-schedules': [
      bar('12', '20002', { start: '2027-02-01T00:00:00.000Z', themeId: 'no-theme', row: 'row-0' }),
    ] } },
    { id: 20009, key: 'SEC-9', properties: { 'ear-schedules': [
      bar(12, '20009', { start: '2027-03-01', end: '2027-03-05', themeId: 'theme-b', row: 'row-3' }),
    ] } },
    { id: 20003, key: 'OPS-3', properties: { 'ear-schedules': [
      bar(14, '20003', { start: '2027-01-10', end: '2027-01-20', row: 'row-1' }),
    ] } },
  ],
};
