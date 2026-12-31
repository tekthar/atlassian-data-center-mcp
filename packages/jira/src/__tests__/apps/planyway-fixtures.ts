import { deflateSync } from 'node:zlib';
import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { registerPlanywayReadTools } from '../../apps/planyway/read-tools.js';

/*
 * Shared by the Planyway tests, which mock request.js themselves. Routes are answered by `METHOD url`, with URLs before
 * their {placeholders} are filled; an Error answer is thrown and a function is called with the request. The caller may
 * browse project WEB (10000), not SEC (10002); Jira's search finds WEB-1 and WEB-2; Jira shows the people JIRAUSER10100
 * (Ana Lima, username alima) and bkoch (Ben Koch), not JIRAUSER10900.
 */
export interface RequestOptions {
  method: string; url: string; path?: Record<string, unknown>; query?: Record<string, unknown>;
  body?: Record<string, unknown>;
}

export const mockedRequest = request as jest.Mock;
export const BASE = '/planyway/1';
export const PROBE = `GET ${BASE}/jql-filters`;
export const MY_APPROVALS = `POST ${BASE}/getMyApprovals`;
export const INCOMING_APPROVALS = `POST ${BASE}/getIncomingApprovals`;
export const SEARCH = 'POST /api/2/search';
export const ISSUE = 'GET /api/2/issue/{issueIdOrKey}';
export const ISSUE_PROPERTY = 'GET /api/2/issue/{issueIdOrKey}/properties/{propertyKey}';
export const PROJECT_PROPERTY = 'GET /api/2/project/{projectIdOrKey}/properties/{propertyKey}';
export const PRIVATE_DATA = /@|JIRAUSER|alima|bkoch|cfox|SECRET-TRACE/;

export const apiError = (status: number, body?: unknown) =>
  Object.assign(new Error(String(status)), { status, statusText: 'Error', body });

const PROJECTS = [
  { id: '10000', key: 'WEB', name: 'Website', browse: true },
  { id: '10002', key: 'SEC', name: 'Security', browse: false },
];
const projectBy = (ref: unknown) => PROJECTS.find((project) => [project.key, project.id].includes(String(ref)));
const ISSUES: Record<string, { id: string; summary: string }> = {
  'WEB-1': { id: '20001', summary: 'Login fails' }, 'WEB-2': { id: '20002', summary: 'Checkout is slow' },
};
const USERS: Record<string, string> = { JIRAUSER10100: 'Ana Lima', alima: 'Ana Lima', bkoch: 'Ben Koch' };

const permissions = (options: RequestOptions) => {
  const found = projectBy(options.query?.projectKey ?? options.query?.projectId);
  if (!found) throw apiError(404);
  return { permissions: { BROWSE_PROJECTS: { key: 'BROWSE_PROJECTS', havePermission: found.browse } } };
};
const project = (options: RequestOptions) => {
  const found = projectBy(options.path?.projectIdOrKey);
  if (!found) throw apiError(404);
  return { id: found.id, key: found.key, name: found.name };
};
const search = () => ({
  startAt: 0, maxResults: 25, total: 2,
  issues: Object.entries(ISSUES).map(([key, row]) => ({ id: row.id, key, fields: { summary: row.summary } })),
});
const issue = (options: RequestOptions) => {
  const key = String(options.path?.issueIdOrKey).toUpperCase();
  if (!ISSUES[key]) throw apiError(404);
  return { id: ISSUES[key].id, key, fields: { summary: ISSUES[key].summary } };
};
const user = (options: RequestOptions) => {
  const name = USERS[String(options.query?.key ?? options.query?.username)];
  if (!name) throw apiError(404);
  return { key: 'JIRAUSER10100', name: 'alima', displayName: name, emailAddress: 'ana.lima@example.com' };
};

/** Issue properties, by issue key and property key; a missing one is answered 404, as Jira does. */
export function issueProperties(properties: Record<string, Record<string, unknown>>) {
  return (options: RequestOptions) => {
    const value = properties[String(options.path?.issueIdOrKey)]?.[String(options.path?.propertyKey)];
    if (value === undefined) throw apiError(404);
    return { key: options.path?.propertyKey, value };
  };
}

/** The `pwMilestone` value Planyway writes for `milestones`: their JSON list deflated and base64-encoded. */
export const packedMilestones = (milestones: unknown[]) =>
  ({ v1: deflateSync(Buffer.from(JSON.stringify(milestones)), { level: 3 }).toString('base64') });

/** WEB-1 planned with two parts, one for a person Jira hides; WEB-2 an epic with milestones; nothing on others. */
export const ISSUE_PROPERTIES = {
  'WEB-1': {
    planywayDates: { start: '2027-01-04', end: '2027-01-15', days: 10, isAllDay: true },
    planywayIssueParts: [
      { id: 'p1', assigneeId: 'JIRAUSER10100', startDate: '2027-01-04', endDate: '2027-01-08', isCompleted: true,
        plannedTimeMinutes: 960, plannedTimeMode: 'total', originalEstimate: 0, timeRemaining: 0 },
      { id: 'p2', assigneeId: 'JIRAUSER10900', startDate: '2027-01-11', endDate: 'soon', plannedTimeMinutes: 480 },
    ],
  },
  'WEB-2': {
    planywayDates: { start: '2027-02-01T09:00:00.000Z', end: '2027-03-31', rolledUpStart: '2027-01-04' },
    planywayEpicMilestones: [
      { id: 'm1', name: 'Beta for ana.lima@example.com', date: '2027-02-15', isCompleted: false },
    ],
  },
};

/** Jira's own routes, answered as for the caller described above. */
export const JIRA_ROUTES: Record<string, unknown> = {
  'GET /api/2/mypermissions': permissions, 'GET /api/2/project/{projectIdOrKey}': project, [SEARCH]: search,
  [ISSUE]: issue, 'GET /api/2/user': user, [ISSUE_PROPERTY]: issueProperties(ISSUE_PROPERTIES),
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
  registerPlanywayReadTools(recorder.registrar, {
    instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}

/** The app's answer to an approval list, as it wraps every answer: status 200 and the data in its body. */
export const resolved = (data: unknown) => ({ status: 200, body: { success: true, data } });

/** Approvals as the app keeps them: by username, with an id built from the author's username and period. */
export const APPROVALS = [
  { id: 'alima:2027-01-04:2027-01-10', accountId: 'alima', approverId: 'bkoch', periodStart: '2027-01-04',
    periodEnd: '2027-01-10', status: 'approved', comment: 'Fine, ask bkoch@example.com', approvedSeconds: 144000,
    createdAt: '2027-01-11T08:00:00.000Z', updatedAt: '2027-01-12T10:30:00.000Z' },
  { id: 'cfox:2027-01-04:2027-01-10', accountId: 'cfox', approverId: 'bkoch', periodStart: '2027-01-04',
    periodEnd: '2027-01-10', status: 'submitted', approvedSeconds: null, createdAt: '2027-01-11T09:00:00.000Z',
    updatedAt: '2027-01-11T09:00:00.000Z' },
];
