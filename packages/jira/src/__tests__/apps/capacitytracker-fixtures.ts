import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { registerCapacityTrackerReadTools } from '../../apps/capacitytracker/read-tools.js';

/*
 * Shared by the Capacity Tracker tests, which mock request.js themselves. Routes are answered by `METHOD url`, with
 * URLs before their {placeholders} are filled; an Error answer is thrown and a function is called with the request.
 *
 * Jira Software shows the caller boards 7 and 8 and answers 404 for board 9. Jira shows them Jane Doe (JIRAUSER10) and
 * Ravi Patel (JIRAUSER11), and nobody behind JIRAUSER99. Its search finds TEAM-1 and TEAM-2 for them, never SEC-4.
 * They may browse project TEAM, not SEC, and are a Jira administrator only when a test says so.
 */

export interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
  body?: Record<string, unknown>;
}

export const mockedRequest = request as jest.Mock;

const BASE = '/capacity-tracker/1.0';
export const LICENSE = `GET ${BASE}/license/status`;
export const CONSOLIDATED = `GET ${BASE}/time-tracker/board/{boardId}/consolidated`;
export const MULTI_PROJECT = `GET ${BASE}/multi-project`;
export const TEMPLATES = `GET ${BASE}/global-template`;
export const TEMPLATE = `GET ${BASE}/global-template/{templateId}`;
const BOARD = 'GET /agile/1.0/board/{boardId}';
const USER = 'GET /api/2/user';
const SEARCH = 'POST /api/2/search';
export const PERMISSIONS = 'GET /api/2/mypermissions';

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
export const appCalls = () => mockedRequest.mock.calls.filter((call) => String(call[1].url).startsWith(BASE));
export const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

const BOARDS: Record<string, string> = { 7: 'Team board', 8: 'Platform board' };
const board = (options: RequestOptions) => {
  const name = BOARDS[String(options.path?.boardId)];
  if (!name) throw apiError(404);
  return { id: Number(options.path?.boardId), name, type: 'scrum' };
};

const PEOPLE: Record<string, string> = { JIRAUSER10: 'Jane Doe', JIRAUSER11: 'Ravi Patel' };
const user = (options: RequestOptions) => {
  const key = String(options.query?.key ?? options.query?.username ?? '');
  if (!PEOPLE[key]) throw apiError(404);
  return { key, name: key.toLowerCase(), displayName: PEOPLE[key], emailAddress: `${key}@example.com` };
};

const ISSUES: Record<string, string> = { 'TEAM-1': 'Sign in', 'TEAM-2': 'Password reset' };
const search = (options: RequestOptions) => {
  const wanted = String(options.body?.jql).match(/[A-Z]+-\d+/g) ?? [];
  const issues = wanted.filter((key) => ISSUES[key]).map((key, index) => ({ id: String(index + 1), key,
    fields: { summary: ISSUES[key] } }));
  return { issues, total: issues.length };
};

const has = (havePermission: boolean) => ({ havePermission });
const permissions = (admin: boolean) => (options: RequestOptions) => {
  const project = options.query?.projectKey;
  if (project) return { permissions: { BROWSE_PROJECTS: has(project === 'TEAM') } };
  return { permissions: { ADMINISTER: has(admin), SYSTEM_ADMIN: has(false) } };
};

/** Jira's own routes, answered as for the caller described above. */
export const jiraRoutes = (admin = false) =>
  ({ [BOARD]: board, [USER]: user, [SEARCH]: search, [PERMISSIONS]: permissions(admin) });

const sprint = (id: number, name: string, state: string) =>
  ({ id, name, state, startDate: '2026-12-21', endDate: '2027-01-03' });

const item = (key: string, remainingSeconds: number, storyPoints: number) => ({
  key, summary: `App copy of ${key}`, remainingSeconds, statusName: 'In Progress', issueTypeName: 'Story', storyPoints,
  statusIconUrl: 'https://jira.example.com/images/status.png', issueTypeIconUrl: 'https://jira.example.com/story.png',
});

/** A row as the app gives one, with the username, avatar and time zone the tools leave out. */
const row = (accountId: string, displayName: string, items: unknown[]) => ({
  accountId, userName: accountId.toLowerCase(), displayName, timeZone: 'Europe/Berlin',
  avatarUrl: `https://jira.example.com/secure/useravatar?ownerId=${accountId.toLowerCase()}`,
  remainingCapacity: 9.5, remainingHoursAssigned: 4.25, remainingStoryPoints: 5,
  remainingWorkingDays: [
    { day: '2026-12-29', durationType: 'FullDay' }, { day: '2026-12-30', durationType: 'HalfDay' },
  ],
  items,
});

export const UUID = '3f2a9c1e-7b4d-4e8a-9c2f-1a2b3c4d5e6f';
const TEMPLATE_PEOPLE = {
  JIRAUSER10: { capacityPerDay: 6, role: 'Developer', userName: 'jirauser10', displayName: 'Jane Doe',
    timeZone: 'Europe/Berlin', workingDaySettings: { settingsType: 'CustomDays', customDays: ['2027-01-04'] } },
  JIRAUSER99: { capacityPerDay: 8, role: 'QA', userName: 'jirauser99', displayName: 'Someone hidden' },
};
export const TEMPLATE_SUMMARIES = [
  { templateId: UUID, name: 'Default team', createdBy: 'JIRAUSER10', createdAt: '2026-11-02 09:00',
    lastUpdatedBy: 'JIRAUSER99', lastUpdatedAt: '2026-12-01 10:30' },
  { templateId: '0b1c2d3e-4f50-4a6b-8c7d-9e0f1a2b3c4d', name: 'Support rota', createdBy: 'JIRAUSER11',
    createdAt: '2026-10-05 08:00' },
];
export const FULL_TEMPLATE = { ...TEMPLATE_SUMMARIES[0], defaultCapacity: 6.5, roles: ['Developer', 'QA'],
  userSettings: TEMPLATE_PEOPLE };

export const REPORT = {
  boardType: 'Sprint', capacityMode: 'Hours',
  availableWorkPeriods: [sprint(101, 'Sprint 12', 'active'), sprint(102, 'Sprint 13', 'future'),
    sprint(103, 'Sprint 14', 'future')],
  teamGeneralSettings: { workingDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY'], daysOff: ['2027-01-01'] },
  workPeriodReports: [
    { workPeriod: sprint(101, 'Sprint 12', 'active'), template: FULL_TEMPLATE, remainingEstimates: [
      row('JIRAUSER10', 'Jane Doe', [item('TEAM-1', 5400, 3), item('SEC-4', 7200, 2)]),
      row('JIRAUSER99', 'Someone hidden', [item('TEAM-2', 3600, 1)]),
      { ...row('Unassigned Tasks', 'Unassigned Tasks', [item('TEAM-2', 1800, 1)]), remainingCapacity: 0 },
    ] },
    { workPeriod: sprint(102, 'Sprint 13', 'future'), template: null, remainingEstimates: [
      row('JIRAUSER11', 'Ravi Patel', []),
    ] },
  ],
};

const boardSetting = (boardId: number, projectKey: string, boardSettingsType: string, workPeriodIds: number[] = []) =>
  ({ boardId, projectKey, boardName: `App name ${boardId}`, boardType: 'Sprint', boardSettingsType, workPeriodIds });

export const MULTI_PROJECT_REPORTS = [
  { reportId: '1', name: 'Q1 delivery', createdBy: 'JIRAUSER10', createdAt: '2026-12-01 10:00',
    lastUpdatedBy: 'JIRAUSER99', lastUpdatedAt: '2026-12-02 11:00', settings: [
      boardSetting(7, 'TEAM', 'ActiveOnly'), boardSetting(8, 'SEC', 'CustomSelection', [101, 102]),
      boardSetting(9, 'SEC', 'All')] },
  { reportId: '2', name: 'Secret programme', createdBy: 'JIRAUSER11', settings: [boardSetting(9, 'SEC', 'All')] },
  { reportId: '3', name: 'Empty draft', createdBy: 'JIRAUSER11', settings: [] },
];

export function setup(): ReturnType<typeof createRecordingRegistrar> {
  const recorder = createRecordingRegistrar();
  registerCapacityTrackerReadTools(recorder.registrar, {
    instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}
