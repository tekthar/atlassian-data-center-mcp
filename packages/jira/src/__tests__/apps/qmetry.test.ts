import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { QMETRY_CATALOG } from '../../apps/qmetry/catalog.js';
import { probeQmetry } from '../../apps/qmetry/client.js';
import { registerQmetryReadTools } from '../../apps/qmetry/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
  body?: unknown;
}

const BASE = '/qtm4j/ui/latest';
const PROJECTS = `GET ${BASE}/projects`;
const CASE_SEARCH = `POST ${BASE}/testcases/search`;
const CASE_VERSIONS = `GET ${BASE}/testcases/QA-TC-1`;
const CASE_DETAIL = `GET ${BASE}/testcases/QA-TC-1/versions/2`;
const CASE_STEPS = `POST ${BASE}/testcases/tcUid1/versions/2/teststeps/search`;
const CYCLE_SEARCH = `POST ${BASE}/testcycles/search`;
const CYCLE = `GET ${BASE}/testcycles/QA-TR-1`;
const CYCLE_CASES = `POST ${BASE}/testcycles/cyUid1/testcases/search`;
const PROJECT = 'GET /api/2/project/{projectIdOrKey}';
const MY_PERMISSIONS = 'GET /api/2/mypermissions';
const USER = 'GET /api/2/user';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

const calls = (route: string) => mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);
const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

/*
 * The caller may browse QA (10000). In ADM (10002) they administer the project without Browse projects, and Jira
 * answers 404 for SEC (10003), a project it doesn't show them.
 */
const IDS: Record<string, string> = { QA: '10000', ADM: '10002', SEC: '10003' };
const permissions = (options: RequestOptions) => {
  const key = options.query?.projectKey ?? Object.keys(IDS).find((name) => IDS[name] === options.query?.projectId);
  if (key !== 'QA' && key !== 'ADM') throw apiError(404);
  return { permissions: { BROWSE_PROJECTS: { key: 'BROWSE_PROJECTS', havePermission: key === 'QA' } } };
};
const projects = (options: RequestOptions) => {
  const key = String(options.path?.projectIdOrKey);
  if (key !== 'QA' && key !== 'ADM') throw apiError(404);
  return { id: IDS[key], key };
};
const USERS: Record<string, string> = { JIRAUSER1: 'Jane Smith', JIRAUSER2: 'Ben Wong' };
const users = (options: RequestOptions) => {
  const name = USERS[String(options.query?.key)];
  if (!name) throw apiError(404);
  return { key: options.query?.key, name: 'jsmith', emailAddress: 'jane@example.com', displayName: name };
};

function setup() {
  const recorder = createRecordingRegistrar();
  registerQmetryReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const STATUS = { id: 1, name: 'To Do', color: '#ccc', isDefault: true };
const PRIORITY = { id: 2, name: 'High', priorityIconUrl: '/icons/high.png' };
const FOLDER = { id: 4, name: 'Checkout', path: '/Web/Checkout', createdById: 7, projectId: 10000 };

const CASE_ROW = {
  id: 'tcUid1', key: 'QA-TC-1', projectId: 10000, versionNo: 2, isLatestVersion: true, archived: false,
  summary: 'Pay by card', status: STATUS, priority: PRIORITY, assignee: 'JIRAUSER1', isAutomated: false,
  labels: [{ id: 1, name: 'smoke' }], components: [{ id: 3, name: 'Web', description: 'Front end' }],
  folders: [FOLDER], updated: { updatedBy: 'JIRAUSER2', updatedOn: '16/Dec/2026 10:15' },
  customFields: { Owner: { customFieldTypeName: 'User', userValue: 'JIRAUSER9' } },
};

const CASE_DETAIL_ANSWER = {
  data: {
    id: 'tcUid1', key: 'QA-TC-1', projectId: 10000, version: { versionNo: 2, isLatestVersion: true },
    summary: 'Pay by card', status: STATUS, priority: PRIORITY, assignee: 'JIRAUSER1', reporter: 'JIRAUSER9',
    isAutomated: false, archived: false, isParameterized: false,
    description: '<p>Pay with a <b>saved</b> card</p>', precondition: 'Signed in',
    estimatedTime: '00:10', labels: [{ id: 1, name: 'smoke' }], fixVersions: [{ id: 5, name: '2.0' }],
    sprint: { id: 6, name: 'Sprint 12', boardName: 'Web' }, folders: [FOLDER],
    created: { createdBy: 'JIRAUSER2', createdOn: '01/Dec/2026 09:00' }, updated: { updatedBy: 'JIRAUSER1', updatedOn: '16/Dec/2026 10:15' },
    customFields: { Owner: { userValue: 'JIRAUSER9' } },
  },
  warningMessages: [],
};

const STEP = (seqNo: number, details: string) => ({
  id: 100 + seqNo, seqNo, stepDetails: details, testData: '4111 1111', expectedResult: '<p>Paid</p>',
  attachmentCount: seqNo === 1 ? 2 : 0, fileName: 'card.png', filePath: '/var/qmetry/card.png', testcase_version_id: 55,
});

const CYCLE_ROW = {
  id: 'cyUid1', key: 'QA-TR-1', projectId: 10000, archived: false, summary: 'Release 2.0 regression', status: STATUS,
  priority: PRIORITY, assignee: 'JIRAUSER2', isAutomated: false, folder: FOLDER, plannedStartDate: '01/Dec/2026',
  plannedEndDate: '20/Dec/2026', testcaseCount: 2,
  testcaseExecutionProgress: [{ id: 1, name: 'Pass', color: 'green', count: 1 }, { id: 2, name: 'Not Executed', count: 1 }],
};

const EXECUTION_ROWS = {
  total: 3, startAt: 0, maxResults: 2,
  userDisplayNames: { JIRAUSER1: 'Jane Smith' },
  data: [
    {
      id: 'tcUid1', key: 'QA-TC-1', projectId: 10000, versionNo: 2, summary: 'Pay by card', testCycleTestCaseMapId: 9,
      testCaseExecutionId: 31,
      executionResult: { id: 1, name: 'Pass', color: 'green' }, executionAssignee: 'JIRAUSER1', executedBy: 'JIRAUSER2',
      executionPlannedDate: '15/Dec/2026', environment: { id: 1, name: 'Chrome' }, build: { id: 2, name: '2.0.1' },
      actualTime: 60000, executionDefectCount: 0, comments: '<p>Fine on <i>staging</i></p>',
    },
    {
      id: 'tcUid2', key: 'QA-TC-2', projectId: 10000, versionNo: 1, summary: 'Pay by wallet',
      executionResult: { name: 'Not Executed' },
    },
  ],
};

/** A step linking a shared test case, which the app answers with that test case's own steps in its place. */
const SHARED_STEP = (seqNo: number, projectId: number, key: string, summary: string) => ({
  id: 100 + seqNo, seqNo, shareable_testcase_version_id: 70 + seqNo, testcase_version_id: 55,
  shareable: {
    shareableTestcaseUID: `shUid${seqNo}`, shareableVersionNo: 1, shareableKey: key, summary, latestVersion: true,
    archived: false, projectId, linkedTestStepId: 100 + seqNo,
    shareableTestSteps: [{
      id: 900 + seqNo, seqNo: `${seqNo}.1`, seqNumber: 1, stepDetails: `<p>${summary}, first</p>`,
      expectedResult: 'Done', projectId, attachmentCount: 0, testcase_version_id: 70 + seqNo,
    }],
  },
});

describe('QMetry Test Management tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(QMETRY_CATALOG.tools).sort());
    expect(Object.values(QMETRY_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(QMETRY_CATALOG.toolsets.qmetry_tests.default).toBe(false);
  });

  it('detects the app by reading one of its projects, from the path its own pages use', async () => {
    routeRequests({ [PROJECTS]: { startAt: 0, maxResults: 1, total: 0, data: [] } });
    await expect(probeQmetry(1000)).resolves.toEqual({ startAt: 0, maxResults: 1, total: 0, data: [] });
    expect(calls(PROJECTS)[0][1].query).toEqual({ startAt: 0, maxResults: 1 });

    routeRequests({ [PROJECTS]: apiError(404) });
    await expect(probeQmetry(1000)).rejects.toMatchObject({ status: 404 });
  });

  it('lists only the projects QMetry is on for that Jira lets the caller browse', async () => {
    routeRequests({
      [MY_PERMISSIONS]: permissions,
      [PROJECTS]: {
        startAt: 0, maxResults: 3, total: 5,
        data: [
          { id: 10000, key: 'QA', name: 'Quality', isQmetryEnabled: true, permissionEnabled: false, avatarId: 3, executionResultButtons: 'x' },
          { id: 10002, key: 'ADM', name: 'Admin only', isQmetryEnabled: true },
          { id: 10003, key: 'SEC', name: 'Secret', isQmetryEnabled: true },
        ],
      },
    });

    const { data } = await setup().callJson('qmetry_listProjects', { search: 'a', maxResults: 3 });

    expect(data).toEqual({
      startAt: 0,
      projects: [{ id: 10000, key: 'QA', name: 'Quality', qmetryPermissions: false }],
      nextStartAt: 3,
    });
    expect(calls(PROJECTS)[0][1].query).toEqual({ startAt: 0, maxResults: 3, searchText: 'a' });
    expect(calls(MY_PERMISSIONS).map((call) => call[1].query.projectId)).toEqual(['10000', '10002', '10003']);
    expect(JSON.stringify(data)).not.toMatch(/Admin only|Secret|avatar/);
  });

  it('finds test cases in a browsable project by the project\'s id, naming people by display name only', async () => {
    routeRequests({
      [MY_PERMISSIONS]: permissions, [PROJECT]: projects, [USER]: users,
      [CASE_SEARCH]: { total: 1, startAt: 0, maxResults: 25, userDisplayNames: { JIRAUSER1: 'Jane Smith' }, data: [CASE_ROW] },
    });

    const { data } = await setup().callJson('qmetry_findTestCases', { projectKey: 'qa', search: 'card' });

    expect(data).toEqual({
      project: 'QA', total: 1, startAt: 0,
      testCases: [{
        id: 'tcUid1', key: 'QA-TC-1', summary: 'Pay by card', status: 'To Do', priority: 'High', assignee: 'Jane Smith',
        automated: false, archived: false, version: 2, latestVersion: true, labels: ['smoke'], components: ['Web'],
        folders: ['/Web/Checkout'], updated: '16/Dec/2026 10:15',
      }],
    });
    const [, options] = calls(CASE_SEARCH)[0];
    expect(options.body).toEqual({ filter: { projectId: 10000, searchText: 'card', archived: undefined } });
    expect(options.query).toEqual({ fields: expect.stringContaining('summary,status'), startAt: 0, maxResults: 25 });
    expect(calls(USER).map((call) => call[1].query.key)).toEqual(['JIRAUSER2']);
    expect(JSON.stringify(data)).not.toMatch(/JIRAUSER|icon|color|customFields/);
  });

  it('asks the app nothing for a project the caller may not browse', async () => {
    routeRequests({ [MY_PERMISSIONS]: permissions, [PROJECT]: projects, [CASE_SEARCH]: { data: [] }, [CYCLE_SEARCH]: { data: [] } });

    for (const projectKey of ['ADM', 'SEC']) {
      expect((await setup().callJson('qmetry_findTestCases', { projectKey })).error)
        .toContain(`Project ${projectKey} was not found, or you may not browse it.`);
      expect((await setup().callJson('qmetry_findTestCycles', { projectKey })).error).toContain(`Project ${projectKey} was not found`);
    }
    expect(calls(CASE_SEARCH)).toHaveLength(0);
    expect(calls(CYCLE_SEARCH)).toHaveLength(0);
  });

  it('reads a test case at its latest version with its steps as text, once Jira lets the caller browse its project', async () => {
    routeRequests({
      [MY_PERMISSIONS]: permissions, [USER]: users,
      [CASE_VERSIONS]: [{ versionNo: 1, isLatestVersion: false }, { versionNo: 2, isLatestVersion: true }],
      [CASE_DETAIL]: CASE_DETAIL_ANSWER,
      [CASE_STEPS]: { total: 3, startAt: 0, data: [STEP(1, '<p>Open <b>checkout</b></p>'), STEP(2, 'Pay\nwith card')] },
    });

    const { data } = await setup().callJson('qmetry_getTestCase', { testCase: 'QA-TC-1', maxSteps: 2 });

    expect(data).toEqual({
      id: 'tcUid1', key: 'QA-TC-1', summary: 'Pay by card', status: 'To Do', priority: 'High', assignee: 'Jane Smith',
      automated: false, archived: false, version: 2, parameterized: false, precondition: 'Signed in',
      description: 'Pay with a saved card', labels: ['smoke'], fixVersions: ['2.0'], sprint: 'Sprint 12',
      estimatedTime: '00:10', created: '01/Dec/2026 09:00', createdBy: 'Ben Wong', updated: '16/Dec/2026 10:15',
      updatedBy: 'Jane Smith', folders: ['/Web/Checkout'], stepCount: 3, stepsStartAt: 0,
      steps: [
        { order: 1, step: 'Open checkout', testData: '4111 1111', expectedResult: 'Paid', attachments: 2 },
        { order: 2, step: 'Pay\nwith card', testData: '4111 1111', expectedResult: 'Paid' },
      ],
      nextStepsStartAt: 2,
    });
    expect(calls(CASE_DETAIL)[0][1].query.fields).toContain('description,precondition');
    expect(calls(CASE_STEPS)[0][1]).toMatchObject({ query: { startAt: 0, maxResults: 2 }, body: { filter: {} } });
    expect(calls(MY_PERMISSIONS)[0][1].query).toEqual(expect.objectContaining({ projectId: '10000' }));
    expect(JSON.stringify(data)).not.toMatch(/JIRAUSER|filePath|card\.png|testcase_version_id|reporter/);
  });

  it('reads the version asked for without listing the versions', async () => {
    routeRequests({
      [MY_PERMISSIONS]: permissions, [USER]: users, [CASE_DETAIL]: CASE_DETAIL_ANSWER, [CASE_STEPS]: { total: 0, data: [] },
    });

    const { data } = await setup().callJson('qmetry_getTestCase', { testCase: 'QA-TC-1', version: 2 });

    expect(data).toMatchObject({ key: 'QA-TC-1', version: 2, steps: [], stepCount: 0 });
    expect(calls(CASE_VERSIONS)).toHaveLength(0);
  });

  it('shows a shared test case\'s steps only from a project the caller may browse, asking once each', async () => {
    routeRequests({
      [MY_PERMISSIONS]: permissions, [USER]: users, [CASE_DETAIL]: CASE_DETAIL_ANSWER,
      [CASE_STEPS]: {
        total: 4, startAt: 0,
        data: [
          STEP(1, 'Open checkout'), SHARED_STEP(2, 10000, 'QA-TC-9', 'Sign in'),
          SHARED_STEP(3, 10003, 'SEC-TC-4', 'Unlock the vault'), SHARED_STEP(4, 10003, 'SEC-TC-5', 'Read the vault'),
        ],
      },
    });

    const { data } = await setup().callJson('qmetry_getTestCase', { testCase: 'QA-TC-1', version: 2 });

    expect(data).toMatchObject({
      stepCount: 4, stepsStartAt: 0, stepsHidden: 2,
      steps: [
        { order: 1, step: 'Open checkout' },
        {
          order: 2,
          shared: {
            testCase: 'QA-TC-9', version: 1, summary: 'Sign in',
            steps: [{ order: '2.1', step: 'Sign in, first', expectedResult: 'Done' }],
          },
        },
      ],
    });
    expect(data.nextStepsStartAt).toBeUndefined();
    expect(JSON.stringify(data)).not.toMatch(/SEC|vault|shareable|shUid/);
    expect(calls(MY_PERMISSIONS).map((call) => call[1].query.projectId)).toEqual(['10000', '10003']);
  });

  it('shows nothing of a test case or cycle in a project the caller may not browse', async () => {
    for (const projectId of [10002, 10003]) {
      routeRequests({
        [MY_PERMISSIONS]: permissions, [USER]: users, [CASE_DETAIL]: { data: { ...CASE_DETAIL_ANSWER.data, projectId } },
        [CYCLE]: { data: { ...CYCLE_ROW, projectId } }, [CASE_STEPS]: { data: [] }, [CYCLE_CASES]: { data: [] },
      });

      const testCase = await setup().callJson('qmetry_getTestCase', { testCase: 'QA-TC-1', version: 2 });
      const cycle = await setup().callJson('qmetry_getTestCycle', { testCycle: 'QA-TR-1' });

      expect(testCase.error).toContain('Test case QA-TC-1 was not found, or you may not browse its project.');
      expect(cycle.error).toContain('Test cycle QA-TR-1 was not found, or you may not browse its project.');
      expect(JSON.stringify([testCase, cycle])).not.toMatch(/Pay by card|regression/);
      expect(calls(CASE_STEPS)).toHaveLength(0);
      expect(calls(CYCLE_CASES)).toHaveLength(0);
    }
  });

  it('finds test cycles with how many test cases have each result', async () => {
    routeRequests({
      [MY_PERMISSIONS]: permissions, [PROJECT]: projects, [USER]: users,
      [CYCLE_SEARCH]: { total: 4, startAt: 2, maxResults: 1, data: [CYCLE_ROW] },
    });

    const { data } = await setup().callJson('qmetry_findTestCycles', { projectKey: 'QA', archived: true, startAt: 2, maxResults: 1 });

    expect(data).toEqual({
      project: 'QA', total: 4, startAt: 2, nextStartAt: 3,
      testCycles: [{
        id: 'cyUid1', key: 'QA-TR-1', summary: 'Release 2.0 regression', status: 'To Do', priority: 'High',
        assignee: 'Ben Wong', automated: false, archived: false, folder: '/Web/Checkout', plannedStart: '01/Dec/2026',
        plannedEnd: '20/Dec/2026', testCaseCount: 2, progress: [{ result: 'Pass', count: 1 }, { result: 'Not Executed', count: 1 }],
      }],
    });
    expect(calls(CYCLE_SEARCH)[0][1].body).toEqual({ filter: { projectId: 10000, searchText: undefined, archived: true } });
  });

  it('reads a test cycle with its test cases\' latest results, a page at a time', async () => {
    routeRequests({
      [MY_PERMISSIONS]: permissions, [USER]: users,
      [CYCLE]: { data: { ...CYCLE_ROW, description: '<p>Before <b>2.0</b></p>', reporter: 'JIRAUSER1', defectCount: 1 } },
      [CYCLE_CASES]: EXECUTION_ROWS,
    });

    const { data } = await setup().callJson('qmetry_getTestCycle', { testCycle: 'QA-TR-1', maxTestCases: 2 });

    expect(data).toMatchObject({
      key: 'QA-TR-1', description: 'Before 2.0', reporter: 'Jane Smith', defectCount: 1, testCasesStartAt: 0,
      testCases: [
        {
          testCase: { id: 'tcUid1', key: 'QA-TC-1', version: 2, summary: 'Pay by card' }, result: 'Pass',
          assignee: 'Jane Smith', executedBy: 'Ben Wong', plannedDate: '15/Dec/2026', environment: 'Chrome', build: '2.0.1',
          actualTimeMs: 60000, comment: 'Fine on staging',
        },
        { testCase: { id: 'tcUid2', key: 'QA-TC-2', version: 1, summary: 'Pay by wallet' }, result: 'Not Executed' },
      ],
      nextTestCasesStartAt: 2,
    });
    expect(calls(CYCLE)[0][1].query.fields).toContain('testcaseExecutionProgress');
    expect(calls(CYCLE_CASES)[0][1]).toMatchObject({ query: { startAt: 0, maxResults: 2 }, body: { filter: {} } });
    expect(JSON.stringify(data)).not.toMatch(/JIRAUSER|testCycleTestCaseMapId|color/);
  });

  it('shows a cycle\'s test cases only from projects the caller may browse, asking once each', async () => {
    routeRequests({
      [MY_PERMISSIONS]: permissions, [USER]: users, [CYCLE]: { data: CYCLE_ROW },
      [CYCLE_CASES]: {
        total: 5, startAt: 0,
        data: [
          EXECUTION_ROWS.data[0],
          { id: 'secUid1', key: 'SEC-TC-1', projectId: 10003, versionNo: 1, summary: 'Rotate the vault keys',
            executionResult: { name: 'Fail' }, executedBy: 'JIRAUSER1', comments: 'Key leaked' },
        ],
      },
    });

    const { data } = await setup().callJson('qmetry_getTestCycle', { testCycle: 'QA-TR-1', maxTestCases: 2 });

    expect(data).toMatchObject({
      key: 'QA-TR-1', testCasesStartAt: 0, testCasesHidden: 1, nextTestCasesStartAt: 2,
      testCases: [{ testCase: { id: 'tcUid1', key: 'QA-TC-1', summary: 'Pay by card' }, result: 'Pass' }],
    });
    expect(JSON.stringify(data)).not.toMatch(/SEC|secUid1|vault|leaked|Fail/);
    expect(calls(MY_PERMISSIONS).map((call) => call[1].query.projectId)).toEqual(['10000', '10003']);
  });

  it('tells a cycle row\'s project by its key without its id, and hides a row with neither', async () => {
    routeRequests({
      [MY_PERMISSIONS]: permissions, [USER]: users, [CYCLE]: { data: CYCLE_ROW },
      [CYCLE_CASES]: {
        total: 4,
        data: [
          { id: 'a', key: 'QA-TC-2', summary: 'Pay by wallet' }, { id: 'b', key: 'ADM-TC-1', summary: 'Audit trail' },
          { id: 'c', key: 'ADM-TC-2', summary: 'Audit export' }, { id: 'd', summary: 'Keyless' },
        ],
      },
    });

    const { data } = await setup().callJson('qmetry_getTestCycle', { testCycle: 'QA-TR-1' });

    expect(data).toMatchObject({ testCases: [{ testCase: { key: 'QA-TC-2' } }], testCasesHidden: 3 });
    expect(JSON.stringify(data)).not.toMatch(/ADM|Audit|Keyless/);
    expect(calls(MY_PERMISSIONS).map((call) => call[1].query.projectKey)).toEqual([undefined, 'QA', 'ADM']);
  });

  it('explains an id the app doesn\'t have and a refusal', async () => {
    routeRequests({ [CASE_VERSIONS]: apiError(404) });
    expect((await setup().callJson('qmetry_getTestCase', { testCase: 'QA-TC-1' })).error)
      .toContain('Test case QA-TC-1 was not found, or you may not browse its project.');

    routeRequests({ [CYCLE]: apiError(403) });
    expect((await setup().callJson('qmetry_getTestCycle', { testCycle: 'QA-TR-1' })).error)
      .toContain('QMetry refused this (403): its licence may not be valid');

    routeRequests({ [PROJECTS]: apiError(401) });
    expect((await setup().callJson('qmetry_listProjects', {})).error).toContain('QMetry refused this (401)');
  });

  it('writes nothing: every call is a GET or one of the app\'s searches', async () => {
    routeRequests({
      [MY_PERMISSIONS]: permissions, [PROJECT]: projects, [USER]: users, [PROJECTS]: { data: [] },
      [CASE_SEARCH]: { data: [] }, [CYCLE_SEARCH]: { data: [] }, [CASE_DETAIL]: CASE_DETAIL_ANSWER, [CASE_STEPS]: { data: [] },
      [CYCLE]: { data: CYCLE_ROW }, [CYCLE_CASES]: { data: [] },
    });

    await setup().callJson('qmetry_listProjects', {});
    await setup().callJson('qmetry_findTestCases', { projectKey: 'QA' });
    await setup().callJson('qmetry_findTestCycles', { projectKey: 'QA' });
    await setup().callJson('qmetry_getTestCase', { testCase: 'QA-TC-1', version: 2 });
    await setup().callJson('qmetry_getTestCycle', { testCycle: 'QA-TR-1' });

    const posts = mockedRequest.mock.calls.filter((call) => call[1].method !== 'GET').map((call) => call[1].url);
    expect(posts.every((url: string) => url.endsWith('/search'))).toBe(true);
    expect(posts).toHaveLength(4);
  });
});
