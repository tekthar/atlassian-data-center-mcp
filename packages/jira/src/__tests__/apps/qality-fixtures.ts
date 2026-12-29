import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { registerQalityReadTools } from '../../apps/qality/read-tools.js';

/*
 * Shared by the QAlity Plus tests, which mock request.js themselves. Routes are answered by `METHOD url`, with URLs
 * before their {placeholders} are filled; an Error answer is thrown and a function is called with the request. Jira
 * lets the caller browse WEB (10000) and not SEC (10001); it shows them Jane Doe (JIRAUSER10) and Ravi Patel
 * (JIRAUSER11), and nobody behind JIRAUSER99; its search and issue API find WEB-1 (20001), WEB-2 (20002) and WEB-10
 * (20010) for them, and never SEC-4 (30004). Mail addresses, user keys and attachment ids appear only in the app's
 * answers, never in the tools'.
 */
export interface RequestOptions {
  method: string; url: string; path?: Record<string, unknown>; query?: Record<string, unknown>;
  body?: Record<string, unknown>;
}

export const mockedRequest = request as jest.Mock;
export const BASE = '/com.soldevelo.apps.test_management_premium/1.0';
export const PROBE = `GET ${BASE}/attachments/config`;
export const CYCLES = `GET ${BASE}/testCycles`;
export const CYCLE = `GET ${BASE}/testCycles/{testCycleId}`;
export const STEPS = `GET ${BASE}/testCases/{testCaseId}/testSteps`;
export const EXECUTIONS = `GET ${BASE}/testExecutions`;
export const FOLDERS = `GET ${BASE}/folders`;
export const FOLDER = `GET ${BASE}/folders/{folderId}`;
export const SEARCH = 'POST /api/2/search';
export const PRIVATE_DATA = /@|example\.com|JIRAUSER|9000\d|avatar/;

export const apiError = (status: number, body?: unknown) =>
  Object.assign(new Error(String(status)), { status, body });

const PROJECTS: Record<string, { id: string; key: string; browse: boolean }> = {
  WEB: { id: '10000', key: 'WEB', browse: true }, SEC: { id: '10001', key: 'SEC', browse: false },
};
const projectBy = (ref: unknown) =>
  Object.values(PROJECTS).find((project) => [project.key, project.id].includes(String(ref)));
const PEOPLE: Record<string, string> = { JIRAUSER10: 'Jane Doe', JIRAUSER11: 'Ravi Patel' };
const ISSUES: Record<string, { key: string; summary: string }> = {
  20001: { key: 'WEB-1', summary: 'Login test' }, 20002: { key: 'WEB-2', summary: 'Checkout test' },
  20010: { key: 'WEB-10', summary: 'Checkout button does nothing' },
};

const permissions = (options: RequestOptions) => {
  const project = projectBy(options.query?.projectKey ?? options.query?.projectId);
  if (!project) throw apiError(404);
  return { permissions: { BROWSE_PROJECTS: { key: 'BROWSE_PROJECTS', havePermission: project.browse } } };
};
const project = (options: RequestOptions) => {
  const found = projectBy(options.path?.projectIdOrKey);
  if (!found) throw apiError(404);
  return { id: found.id, key: found.key, name: found.key === 'WEB' ? 'Website' : 'Security' };
};
const user = (options: RequestOptions) => {
  const key = String(options.query?.key ?? '');
  if (!PEOPLE[key]) throw apiError(404);
  return { key, name: key.toLowerCase(), displayName: PEOPLE[key], emailAddress: `${key}@example.com` };
};
const search = (options: RequestOptions) => {
  const wanted = String(options.body?.jql).match(/\d+/g) ?? [];
  const issues = wanted.filter((id) => ISSUES[id])
    .map((id) => ({ id, key: ISSUES[id].key, fields: { summary: ISSUES[id].summary } }));
  return { issues, total: issues.length };
};
const issue = (options: RequestOptions) => {
  const key = String(options.path?.issueIdOrKey).toUpperCase();
  const id = Object.keys(ISSUES).find((issueId) => ISSUES[issueId].key === key);
  if (!id) throw apiError(404);
  return { id, key, fields: { summary: ISSUES[id].summary } };
};

/** Jira's own routes, answered as for the caller described above. */
export const JIRA_ROUTES: Record<string, unknown> = {
  'GET /api/2/mypermissions': permissions, 'GET /api/2/project/{projectIdOrKey}': project, 'GET /api/2/user': user,
  [SEARCH]: search, 'GET /api/2/issue/{issueIdOrKey}': issue,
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
  registerQalityReadTools(recorder.registrar, {
    instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}

const status = (id: number, name: string, category: string) =>
  ({ id, name, isDefault: id === 1, position: id, color: { name: 'GREEN', background: '#fff' }, category });
export const UNEXECUTED = status(1, 'Unexecuted', 'UNFINISHED');
export const PASSED = status(2, 'Passed', 'PASSED');
export const FAILED = status(3, 'Failed', 'FAILED');

export const CYCLE_ROW = {
  id: 7, name: 'Release 2.0 regression', versionId: '10100', dueDate: '15/Jan/27', createdDate: '01/Dec/26 10:00 AM',
  projectId: '10000', comment: '<p>Regression for <b>2.0</b>, ask jane.doe@example.com</p>', isClosed: false,
  testCaseExistInCycle: false, numberOfTestCases: 3,
  statuses: [{ status: PASSED, total: 2, percent: 66.67 }, { status: FAILED, total: 1, percent: 33.33 }],
};

export const CYCLE_READ = {
  ...CYCLE_ROW,
  testCases: [
    { id: 71, testCaseId: 20002, position: 2, statusDetail: FAILED,
      testExecution: { id: 501, status: FAILED, executionAssignee: 'JIRAUSER11' },
      issuesLinkedToExecution: [20010, 30004] },
    { id: 70, testCaseId: 20001, position: 1, statusDetail: PASSED,
      testExecution: { id: 500, status: PASSED, executionAssignee: 'JIRAUSER10' }, issuesLinkedToExecution: [] },
    { id: 72, testCaseId: 30004, position: 3, statusDetail: PASSED,
      testExecution: { id: 502, status: PASSED, executionAssignee: 'JIRAUSER10' }, issuesLinkedToExecution: [] },
  ],
};

export const STEP_ROWS = [
  { id: 3, testCaseId: 20001, position: 2, step: '<p>Enter the password and press <b>Sign in</b></p>',
    data: 'user: tester1', result: 'Signed in', attachments: '[{"id":90001}]', valid: true },
  { id: 2, testCaseId: 20001, position: 1, step: 'Open the login page', data: '', result: '<p>The form shows</p>',
    attachments: '[]', valid: true },
];

const IN_CYCLE = {
  id: 70, testCaseId: 20001, testCycleId: 7, position: 1, statusDetail: PASSED,
  testCycle: { id: 7, name: 'Release 2.0 regression', projectId: '10000', comment: 'Regression' },
  testExecution: { id: 600, createdBy: 'JIRAUSER10', finalStatusBy: 'JIRAUSER11' },
};

export const EXECUTION_PAGE = {
  totalElements: 3, totalPages: 1,
  content: [
    { id: 601, testCaseId: 20001, executionAssignee: 'JIRAUSER99', statusObject: UNEXECUTED, testSteps: [] },
    { id: 600, testCaseId: 20001, executionAssignee: 'JIRAUSER10', createdDate: '2026-12-20T10:15:00+01:00',
      comment: '<p>Works, reported by ravi@example.com</p>', statusObject: FAILED, testCaseInCycle: IN_CYCLE,
      testSteps: [
        { id: 1, testCaseStepId: 2, comment: 'Shows', attachments: '[]', linkedIssues: [], statusObject: PASSED },
        { id: 2, testCaseStepId: 3, comment: '<p>Spinner never stops</p>', attachments: '[{"id":90002},{"id":90003}]',
          linkedIssues: [
            { testExecutionStepId: 2, linkedIssueId: 20010 }, { testExecutionStepId: 2, linkedIssueId: 30004 },
          ],
          statusObject: FAILED },
      ] },
    { id: 602, testCaseId: 20001, executionAssignee: 'JIRAUSER10', statusObject: PASSED, testSteps: [],
      testCaseInCycle: { id: 90, testCycle: { id: 9, name: 'Security audit', projectId: '10001' } } },
  ],
};

export const FOLDER_ROWS = [
  { id: 2, name: 'Payments', projectId: '10000', parentId: null, testCases: [{ id: 5, testCaseId: 20002, position: 1 }],
    totalSubfolders: 0, totalTestCases: 1, canEdit: true },
  { id: 1, name: 'Login', projectId: '10000', parentId: null, testCases: [], totalSubfolders: 1, totalTestCases: 2,
    canEdit: false },
  { id: 4, name: 'Audit', projectId: '10001', parentId: null, testCases: [], totalSubfolders: 0, totalTestCases: 9 },
];

export const FOLDER_READ = {
  id: 1, name: 'Login', projectId: '10000', parentId: null, totalSubfolders: 2, totalTestCases: 3, canEdit: true,
  testCases: [
    { id: 11, testCaseId: 20002, position: 2 }, { id: 10, testCaseId: 20001, position: 1 },
    { id: 12, testCaseId: 30004, position: 3 },
  ],
  subfolders: [
    { id: 3, name: 'SSO', projectId: '10000', parentId: 1, totalSubfolders: 0, totalTestCases: 4, testCases: [] },
    { id: 5, name: 'Moved', projectId: '10001', parentId: 1, totalSubfolders: 0, totalTestCases: 1, testCases: [] },
  ],
};
