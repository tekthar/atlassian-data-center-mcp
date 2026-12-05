import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { AIO_TESTS_CATALOG } from '../../apps/aiotests/catalog.js';
import { probeAioTests } from '../../apps/aiotests/client.js';
import { registerAioTestsReadTools } from '../../apps/aiotests/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
}

const API = '/aio-tcms-api/1.0/project/{project}';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

const sent = (url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.url === url);

function setup() {
  const recorder = createRecordingRegistrar();
  registerAioTestsReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const CREATED = Date.UTC(2026, 10, 2);
const UPDATED = Date.UTC(2026, 10, 30);

const testCase = (id: number, key: string, extra: Record<string, unknown> = {}) => ({
  ID: id, jiraProjectID: 10000, key, version: 2, title: `<b>Case</b> ${key}`, permission: { value: 7 },
  status: { ID: 1, name: 'Published' }, priority: { ID: 2, name: 'High', isDefault: false }, type: { ID: 1, name: 'Functional' },
  automationStatus: { ID: 3, name: 'Automated' }, folder: { ID: 4, name: 'Checkout' }, ownedByID: 'JIRAUSER10000',
  jiraRequirementIDs: ['10221'], tags: [{ associationID: 1, tag: { ID: 9, name: 'smoke' } }], estimatedEffort: 600,
  createdDate: CREATED, updatedDate: UPDATED, isArchived: false, attachments: [{ ID: 1, name: 'shot.png', checksum: 'abc' }], ...extra,
});

const run = (id: number, status: string, extra: Record<string, unknown> = {}) => ({
  ID: id, testRunStatus: { ID: status === 'Passed' ? 1 : 2, name: status }, executedByID: 'JIRAUSER10001', effort: 120, isAutomated: false,
  jiraDefectIDs: status === 'Failed' ? [10301] : [], createdDate: CREATED + id, updatedDate: UPDATED,
  comments: [{ ID: 1, comment: '<p>Broke on <i>Safari</i></p>', authorID: 'JIRAUSER10001', createdDate: CREATED }],
  testRunSteps: [{ testRunStepStatus: { name: 'Passed' } }, { testRunStepStatus: { name: status } }, {}],
  testCycle: { ID: 5, key: 'PROJ-CY-5', title: 'Sprint 42 regression' }, ...extra,
});

const cycle = {
  ID: 5, key: 'PROJ-CY-5', title: 'Sprint 42 regression', objective: '<p>Regress the <b>checkout</b></p>', folder: { name: 'Sprints' },
  ownedByID: 'JIRAUSER10000', startDate: CREATED, endDate: UPDATED, isClosed: false, isArchived: false, isLockedForEdit: true,
  tags: [], jiraTaskIDs: ['10400'], jiraReleaseIDs: [10010], jiraComponentIDs: [], createdDate: CREATED, updatedDate: UPDATED,
  customFields: [{ ID: 1, name: 'Environment', value: [{ ID: 2, name: 'Staging' }, { ID: 3, name: 'Prod' }] }, { ID: 2, name: 'Empty', value: null }],
};

describe('AIO Tests tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(AIO_TESTS_CATALOG.tools).sort());
    expect(Object.values(AIO_TESTS_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(AIO_TESTS_CATALOG.toolsets.aiotests_testing.default).toBe(false);
  });

  it('detects the app with GET /user/keep-alive, which only answers 200', async () => {
    routeRequests({ 'GET /aio-tcms/1.0/user/keep-alive': '' });

    await probeAioTests(1000);

    expect(sent('/aio-tcms/1.0/user/keep-alive')).toHaveLength(1);
  });

  it('lists a page of cases, with where the next page starts', async () => {
    routeRequests({ [`GET ${API}/testcase`]: { items: [testCase(17, 'PROJ-TC-17')], startAt: 25, maxResults: 25, isLast: false } });

    const { data } = await setup().callJson('aiotests_getTestCases', { project: 'PROJ', startAt: 25 });

    expect(sent(`${API}/testcase`)[0]).toMatchObject({ path: { project: 'PROJ' }, query: { startAt: 25, maxResults: 25 } });
    expect(data).toEqual({
      project: 'PROJ', startAt: 25, count: 1, isLast: false, nextStartAt: 26,
      cases: [{
        id: 17, key: 'PROJ-TC-17', title: 'Case PROJ-TC-17', version: 2, status: 'Published', priority: 'High', type: 'Functional',
        automation: 'Automated', folder: 'Checkout', ownerKey: 'JIRAUSER10000', requirementIssueIds: ['10221'], tags: ['smoke'],
        estimatedEffortSeconds: 600, created: '2026-11-02T00:00:00.000Z', updated: '2026-11-30T00:00:00.000Z',
      }],
    });
  });

  it('refuses a page size AIO Tests would turn into 100', async () => {
    await expect(setup().call('aiotests_getTestCases', { project: 'PROJ', limit: 5 })).rejects.toThrow();
    await expect(setup().call('aiotests_getTestCases', { project: 'PROJ/../x' })).rejects.toThrow();
  });

  it('opens a case with its steps, custom fields and comments, counting attachments', async () => {
    const detail = testCase(17, 'PROJ-TC-17', {
      description: '<p>Add to <b>cart</b></p>', precondition: 'Item in stock', scriptType: { name: 'Classic' }, versions: [{ version: 1 }, { version: 2 }],
      steps: [
        { ID: 1, stepType: 'TEXT', step: 'Open <i>search</i>', data: 'shoes', expectedResult: 'Results show' },
        { ID: 2, stepType: 'REFERENCE', referencedCase: { key: 'PROJ-TC-3', title: 'Log in' } },
      ],
      customFields: [{ ID: 1, name: 'Browser', value: 'Firefox' }, { ID: 2, name: 'Run on CI', value: true }],
      datasetParameters: [{ ID: 1, name: 'user' }], dataSets: [{ user: 'anna' }, { user: 'ben' }], automationKey: 'com.shop.CartTest.add',
    });
    routeRequests({ [`GET ${API}/testcase/{testCase}/detail`]: detail, [`GET ${API}/testcase/{testCase}/comment`]: [{ comment: 'Flaky on CI', authorID: 'JIRAUSER10002', createdDate: 1764460800 }] });

    const { data } = await setup().callJson('aiotests_getTestCase', { project: 'PROJ', testCase: 'PROJ-TC-17', version: 2, withComments: true });

    expect(sent(`${API}/testcase/{testCase}/detail`)[0]).toMatchObject({ path: { project: 'PROJ', testCase: 'PROJ-TC-17' }, query: { version: 2 } });
    expect(data).toMatchObject({
      key: 'PROJ-TC-17', description: 'Add to cart', precondition: 'Item in stock', scriptType: 'Classic', stepCount: 2,
      steps: [{ order: 1, type: 'TEXT', step: 'Open search', data: 'shoes', expectedResult: 'Results show' }, { order: 2, type: 'REFERENCE', referencedCase: 'PROJ-TC-3' }],
      customFields: [{ name: 'Browser', value: 'Firefox' }, { name: 'Run on CI', value: true }], dataSetParameters: ['user'], dataSets: 2,
      automationKey: 'com.shop.CartTest.add', versions: 2, attachments: 1,
      comments: [{ text: 'Flaky on CI', authorKey: 'JIRAUSER10002', created: '2025-11-30T00:00:00.000Z' }],
    });
    expect(JSON.stringify(data)).not.toContain('checksum');
  });

  it('reads the comments only when asked', async () => {
    routeRequests({ [`GET ${API}/testcase/{testCase}/detail`]: testCase(17, 'PROJ-TC-17') });

    const { data } = await setup().callJson('aiotests_getTestCase', { project: 'PROJ', testCase: '17' });

    expect(sent(`${API}/testcase/{testCase}/comment`)).toHaveLength(0);
    expect(data.comments).toBeUndefined();
  });

  it('lists cycles', async () => {
    routeRequests({ [`GET ${API}/testcycle`]: { items: [cycle], startAt: 0, maxResults: 10, isLast: true } });

    const { data } = await setup().callJson('aiotests_getTestCycles', { project: '10000', limit: 10 });

    expect(data).toEqual({
      project: '10000', startAt: 0, count: 1, isLast: true,
      cycles: [{
        id: 5, key: 'PROJ-CY-5', title: 'Sprint 42 regression', objective: 'Regress the checkout', folder: 'Sprints', ownerKey: 'JIRAUSER10000',
        start: '2026-11-02T00:00:00.000Z', end: '2026-11-30T00:00:00.000Z', locked: true, taskIssueIds: ['10400'], releaseIds: [10010],
        created: '2026-11-02T00:00:00.000Z', updated: '2026-11-30T00:00:00.000Z',
      }],
    });
  });

  it('opens a cycle with its totals, naming the run statuses', async () => {
    routeRequests({
      [`GET ${API}/testcycle/{testCycle}/detail`]: cycle,
      [`GET ${API}/testcycle/{testCycle}/summary`]: { ID: 5, totalTests: 12, totalRuns: 15, estimatedEffort: 3600, actualEffort: 4200, testRunDistribution: { 1: 9, 2: 2, 7: 1 } },
      [`GET ${API}/config/testrun/status`]: [{ ID: 1, name: 'Passed' }, { ID: 2, name: 'Failed' }],
    });

    const { data } = await setup().callJson('aiotests_getTestCycle', { project: 'PROJ', testCycle: 'PROJ-CY-5' });

    expect(data).toMatchObject({
      key: 'PROJ-CY-5', objective: 'Regress the checkout', customFields: [{ name: 'Environment', value: ['Staging', 'Prod'] }],
      summary: {
        cases: 12, runs: 15, estimatedEffortSeconds: 3600, actualEffortSeconds: 4200,
        casesByStatus: [{ status: 'Passed', cases: 9 }, { status: 'Failed', cases: 2 }, { status: 'Status 7', cases: 1 }],
      },
    });
    expect(data.componentIds).toBeUndefined();
  });

  it('reads a cycle\'s runs, newest first, with step results and defects', async () => {
    routeRequests({
      [`GET ${API}/testcycle/{testCycle}/testrun`]: {
        items: [{ testCase: testCase(17, 'PROJ-TC-17'), assignedToID: 'JIRAUSER10001', runs: [run(40, 'Passed'), run(41, 'Failed'), run(39, 'Passed')] },
          { testCase: testCase(18, 'PROJ-TC-18'), runs: [] }],
        startAt: 0, maxResults: 25, isLast: true,
      },
    });

    const { data } = await setup().callJson('aiotests_getCycleRuns', { project: 'PROJ', testCycle: '5', runsPerCase: 2 });

    expect(data.cases[0]).toEqual({
      case: { id: 17, key: 'PROJ-TC-17', title: 'Case PROJ-TC-17', version: 2, status: 'Published' }, assigneeKey: 'JIRAUSER10001',
      runCount: 3, latestStatus: 'Failed',
      runs: [
        {
          id: 41, status: 'Failed', executedByKey: 'JIRAUSER10001', effortSeconds: 120, automated: false, defectIssueIds: [10301],
          stepResults: { Passed: 1, Failed: 1, 'No status': 1 }, comments: [{ text: 'Broke on Safari', authorKey: 'JIRAUSER10001', created: '2026-11-02T00:00:00.000Z' }],
          created: new Date(CREATED + 41).toISOString(), updated: '2026-11-30T00:00:00.000Z',
        },
        expect.objectContaining({ id: 40, status: 'Passed' }),
      ],
    });
    expect(data.cases[1]).toEqual({ case: expect.objectContaining({ key: 'PROJ-TC-18' }), runCount: 0 });
  });

  it('finds the cases covering an issue and adds up their latest results', async () => {
    routeRequests({
      [`GET ${API}/traceability/requirement/{issue}`]: [
        { testCase: testCase(17, 'PROJ-TC-17'), testRuns: [run(41, 'Failed'), run(40, 'Passed')] },
        { testCase: testCase(18, 'PROJ-TC-18'), testRuns: [run(42, 'Passed')] },
        { testCase: testCase(19, 'PROJ-TC-19', { permission: { value: 0, error: 'JIRA_PROJ_NO_ACCESS' } }), testRuns: [] },
      ],
    });

    const { data } = await setup().callJson('aiotests_getRequirementCoverage', { project: 'PROJ', issue: 'proj-12', runsPerCase: 2, sinceDays: 30 });

    expect(sent(`${API}/traceability/requirement/{issue}`)[0]).toMatchObject({
      path: { project: 'PROJ', issue: 'proj-12' }, query: { maxRunCount: 2, runCreatedSinceDays: 30 },
    });
    expect(data).toMatchObject({ project: 'PROJ', issue: 'PROJ-12', caseCount: 3, latestResults: { Failed: 1, Passed: 1, 'Not run': 1 } });
    expect(data.cases[0].runs[0]).toMatchObject({ id: 41, status: 'Failed', cycle: { key: 'PROJ-CY-5', title: 'Sprint 42 regression' } });
    expect(data.cases[2]).toMatchObject({ key: 'PROJ-TC-19', restricted: 'JIRA_PROJ_NO_ACCESS' });
  });

  it('explains a 404 and a refusal', async () => {
    routeRequests({ [`GET ${API}/testcase`]: Object.assign(new Error('404'), { status: 404 }) });
    const missing = await setup().callJson('aiotests_getTestCases', { project: 'PROJ' });
    expect(JSON.stringify(missing)).toContain('AIO Tests is installed');

    routeRequests({ [`GET ${API}/testcycle`]: Object.assign(new Error('401'), { status: 401 }) });
    const refused = await setup().callJson('aiotests_getTestCycles', { project: 'PROJ' });
    expect(JSON.stringify(refused)).toContain('AIO Tests turned on for the project');
  });
});
