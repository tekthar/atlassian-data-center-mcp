import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { registerTfs4JiraReadTools } from '../../apps/tfs4jira/read-tools.js';

/*
 * Shared by the TFS4JIRA tests, which mock request.js themselves. Routes are answered by `METHOD url`, with URLs before
 * their {placeholders} are filled; an Error answer is thrown and a function is called with the request. Jira lets the
 * caller browse WEB (10000) and not SEC (10001); its issue API and search find WEB-1, WEB-2 and OPS-3 for them, and
 * never WEB-9 or SEC-4. Mail addresses, the Synchronizer's address and key, and credentials in links appear only in the
 * plugin's answers, never in the tools'.
 */
export interface RequestOptions {
  method: string; url: string; path?: Record<string, unknown>; query?: Record<string, unknown>;
  body?: Record<string, unknown>;
}

export const mockedRequest = request as jest.Mock;
export const BASE = '/com.spartez.jira.plugins.bork/1.0';
export const SETTINGS = `GET ${BASE}/sync/configuration`;
export const PANEL_PROJECTS = `GET ${BASE}/projects-with-checkins-panel-enabled`;
export const NAMED = `GET ${BASE}/changesets/issue/{issueKey}`;
export const ASSOCIATED = `GET ${BASE}/changesets/associated/issue/{issueKey}`;
export const PROJECT = `GET ${BASE}/changesets/project/{projectKey}`;
export const SEARCH = 'POST /api/2/search';
export const PRIVATE_DATA = /@|SHARED-KEY|s3cret|abc123|sync\.example|8090/;

export const apiError = (status: number, body?: unknown) =>
  Object.assign(new Error(String(status)), { status, statusText: 'Error', body });

const PROJECTS: Record<string, { id: string; key: string; name: string; browse: boolean }> = {
  WEB: { id: '10000', key: 'WEB', name: 'Website', browse: true },
  SEC: { id: '10001', key: 'SEC', name: 'Security', browse: false },
};
const projectBy = (ref: unknown) =>
  Object.values(PROJECTS).find((project) => [project.key, project.id].includes(String(ref)));
const ISSUES: Record<string, { id: string; summary: string }> = {
  'WEB-1': { id: '20001', summary: 'Login fails' }, 'WEB-2': { id: '20002', summary: 'Checkout is slow' },
  'OPS-3': { id: '20003', summary: 'Build agent is full' },
};

const permissions = (options: RequestOptions) => {
  const project = projectBy(options.query?.projectKey ?? options.query?.projectId);
  if (!project) throw apiError(404);
  return { permissions: { BROWSE_PROJECTS: { key: 'BROWSE_PROJECTS', havePermission: project.browse } } };
};
const project = (options: RequestOptions) => {
  const found = projectBy(options.path?.projectIdOrKey);
  if (!found) throw apiError(404);
  return { id: found.id, key: found.key, name: found.name };
};
const search = (options: RequestOptions) => {
  const wanted = String(options.body?.jql).match(/[A-Z][A-Z0-9_]*-\d+/g) ?? [];
  const issues = wanted.filter((key) => ISSUES[key])
    .map((key) => ({ id: ISSUES[key].id, key, fields: { summary: ISSUES[key].summary } }));
  return { issues, total: issues.length };
};
const issue = (options: RequestOptions) => {
  const key = String(options.path?.issueIdOrKey).toUpperCase();
  if (!ISSUES[key]) throw apiError(404);
  return { id: ISSUES[key].id, key, fields: { summary: ISSUES[key].summary } };
};

/** Jira's own routes, answered as for the caller described above. */
export const JIRA_ROUTES: Record<string, unknown> = {
  'GET /api/2/mypermissions': permissions, 'GET /api/2/project/{projectIdOrKey}': project, [SEARCH]: search,
  'GET /api/2/issue/{issueIdOrKey}': issue,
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
  registerTfs4JiraReadTools(recorder.registrar, {
    instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}

const file = (type: number, path: string) =>
  ({ type, path, viewUrl: `http://tfs.example.com:8080/tfs/view?path=${path}`, diffUrl: 'http://tfs.example.com/d' });

/** A TFVC changeset naming WEB-1 and SEC-4, with check-in notes, a mail address and two files. */
export const TFVC = {
  id: 1201, isGitChangeSet: false, date: 1767225600000, author: 'Jane Doe',
  comment: 'WEB-1 fix the login form, ask jane.doe@example.com, see SEC-4',
  viewUrl: 'http://tfs.example.com:8080/tfs/DefaultCollection/_versionControl/changeset/1201',
  changes: { changes: [file(2, '$/Web/Login.cs'), file(1, '$/Web/LoginTests.cs')], totalChangesCount: 2 },
  checkinNotes: [{ name: 'Code Reviewer', value: 'Ravi Patel' }, { name: 'Security Reviewer', value: '' }],
};

/** A Git commit naming WEB-1, newer, whose link carries credentials and which changed 30 files. */
export const GIT = {
  id: 'f00dfeedc0ffee1234567890abcdef1234567890', isGitChangeSet: true, date: 1767312000000,
  author: 'Ravi Patel <ravi.patel@example.com>', comment: 'Merge WEB-1 into main',
  viewUrl: 'https://build:s3cret@dev.azure.com/acme/web/_git/web/commit/f00dfeed',
  changes: {
    changes: Array.from({ length: 25 }, (_, index) => file(32770, `src/file${index}.ts`)), totalChangesCount: 30,
  },
  checkinNotes: [],
};

/** An older TFVC changeset found through a synced work item: its comment names no issue, its link has a token. */
export const WORK_ITEM = {
  id: 1150, isGitChangeSet: false, date: 1767139200000, author: 'Jane Doe', comment: 'Refactor the session store',
  viewUrl: 'https://tfs.example.com/tfs/view/1150?token=abc123', changes: { changes: [], totalChangesCount: 0 },
  checkinNotes: [],
};

export const answer = (...changeSets: unknown[]) =>
  ({ changeSets, repos: [{ guid: 'c0ffee', isGitRepository: false }], timeZone: 'UTC', timeZoneOffset: 0 });

/** The Synchronizer's settings as the plugin gives them to administrators. */
export const SETTINGS_ANSWER = { url: 'http://sync.example.com:8090/', key: '', disabled: false };
