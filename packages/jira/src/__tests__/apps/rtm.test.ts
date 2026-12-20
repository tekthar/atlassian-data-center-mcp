import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { RTM_CATALOG } from '../../apps/rtm/catalog.js';
import { probeRtm } from '../../apps/rtm/client.js';
import {
  apiError, calls, COMMON, JIRA, mockedRequest, MY_PERMISSIONS, PROBE, refusal, REQUIREMENT, routeRequests, SEARCH,
  searched, setup, step, TCE, TEST_CASE, TEST_EXECUTION, TEST_PLAN, TREE,
} from './rtm-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const TREE_ANSWER = {
  id: 4, testKey: 'QA-F-1', issueId: null, folderName: 'All',
  children: [
    {
      testKey: 'QA-F-2', folderName: 'Checkout',
      children: [
        { testKey: 'QA-2', issueId: 20002, children: [] },
        { testKey: 'QA-99', issueId: 20099, children: [] },
        { testKey: 'QA-F-3', folderName: 'Cards', children: [{ testKey: 'QA-3', issueId: 20003, children: [] }] },
      ],
    },
    { testKey: 'SEC-1', issueId: 30001, children: [] },
    { testKey: 'QA-4', issueId: 20004, children: [] },
  ],
};

const TEST_CASE_ANSWER = {
  ...COMMON, testKey: 'QA-2', summary: 'Card payment works', timeEstimate: 600, environment: 'Chrome',
  preconditions: '<p>Signed in with a <b>saved</b> card</p>',
  groups: [
    {
      id: 2, name: 'Pay', ordinal: 2, linkedFromId: null,
      steps: [step(2, 'Press Pay', '<p>Paid</p>'), step(1, 'Open cart', 'Cart shows')],
    },
    { id: 3, name: 'Shared login', ordinal: 1, linkedFromId: 77, steps: [step(1, 'Sign in as admin', 'Signed in')] },
  ],
  coveredRequirements: { SET: [{ testKey: 'QA-1', issueId: 20001 }, { testKey: 'SEC-1', issueId: 30001 }] },
};

const execution = (testKey: string, testCaseId: number, overrides: Record<string, unknown> = {}) => ({
  testKey, id: 50, summary: 'Card payment works', actualTime: 120, assigneeId: 'JIRAUSER2', environment: 'Staging',
  preconditions: 'Signed in', result: { id: 1, name: 'Pass', color: '#0f0', finalStatus: true },
  priority: { id: 3, name: 'High' }, executionDate: '2026-12-18T10:15:00', creationDate: '2026-12-17T09:00:00',
  updatedDate: '2026-12-18T10:16:00', attachmentIds: [81],
  testCase: { testKey: `T-${testCaseId}`, issueId: testCaseId }, testExecution: { testKey: 'QA-20', issueId: 20020 },
  defects: [], executionGroups: [], ...overrides,
});

describe('Requirements & Test Management tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(RTM_CATALOG.tools).sort());
    expect(Object.values(RTM_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(RTM_CATALOG.toolsets.rtm_tests.default).toBe(false);
  });

  it('detects the app by asking whether a test key no item has is free', async () => {
    routeRequests({ [PROBE]: true });
    await expect(probeRtm(1000)).resolves.toBe(true);

    routeRequests({ [PROBE]: apiError(404) });
    await expect(probeRtm(1000)).rejects.toMatchObject({ status: 404 });
  });

  it('reads a tree depth first with folder paths, a page at a time, showing only the issues Jira shows', async () => {
    routeRequests({ ...JIRA, [TREE]: TREE_ANSWER });

    const args = { projectKey: 'qa', tree: 'test-cases', startAt: 1, maxResults: 5 };
    const { data } = await setup().callJson('rtm_getTree', args);

    expect(data).toEqual({
      project: 'QA', tree: 'test-cases', rootTestKey: 'QA-F-1', total: 7, startAt: 1,
      nodes: [
        { issueKey: 'QA-2', summary: 'Card payment works', testKey: 'QA-2', path: 'Checkout' },
        { folder: 'Cards', testKey: 'QA-F-3', path: 'Checkout' },
        { issueKey: 'QA-3', summary: 'Card is declined', testKey: 'QA-3', path: 'Checkout / Cards' },
      ],
      issuesHidden: 2,
      nextStartAt: 6,
    });
    expect(searched()).toEqual(['id in (20002, 20099, 20003, 30001)']);
    expect(calls(SEARCH)[0][1].body).toEqual(expect.objectContaining({ fields: ['summary'], validateQuery: false }));
  });

  it('asks for no tree in a project the caller may not browse or that Jira doesn\'t show them', async () => {
    routeRequests({ ...JIRA });
    for (const projectKey of ['ADM', 'SEC']) {
      const { error } = await setup().callJson('rtm_getTree', { projectKey, tree: 'requirements' });
      expect(error).toContain(`Project ${projectKey} was not found, or you may not browse it.`);
    }
    expect(mockedRequest.mock.calls.some((call) => String(call[1].url).startsWith('/rtm/'))).toBe(false);
  });

  it('explains a project the app isn\'t on for, and defects kept across projects', async () => {
    const crossProject = refusal('Cannot make changes on tree in cross project defects settings');
    routeRequests({ ...JIRA, 'GET /rtm/1.0/api/v2/tree/10000/defects': crossProject });
    const { error } = await setup().callJson('rtm_getTree', { projectKey: 'QA', tree: 'defects' });
    expect(error).toContain('has no defects tree in project QA: it may not be on for the project, or it keeps defects '
      + 'across projects.');
    expect(error).not.toContain('Cannot make changes');
  });

  it('reads a requirement with the test cases covering it that Jira shows, naming people by display name', async () => {
    routeRequests({
      ...JIRA,
      [REQUIREMENT]: {
        ...COMMON, testKey: 'QA-1', summary: 'Pay by card', issueTypeId: 10100, epicName: 'Payments',
        coveredTestCases: {
          SET: [{ testKey: 'QA-2', issueId: 20002 }, { testKey: 'SEC-1', issueId: 30001 }],
          ADD: [{ testKey: 'QA-2', issueId: 20002 }, { testKey: 'QA-3', issueId: 20003 }, { testKey: 'X' }],
        },
      },
    });

    const { data } = await setup().callJson('rtm_getRequirement', { testKey: 'QA-1' });

    expect(data).toEqual({
      testKey: 'QA-1', project: 'QA', summary: 'Pay by card', description: 'Pay with a *saved* card', status: 'To Do',
      priority: 'High', assignee: 'Jane Smith', labels: ['checkout'], components: ['Web'], versions: ['2.0'],
      folderTestKey: 'QA-F-3', epicName: 'Payments',
      coveredByTestCases: [
        { testKey: 'QA-2', issueKey: 'QA-2', summary: 'Card payment works' },
        { testKey: 'QA-3', issueKey: 'QA-3', summary: 'Card is declined' },
      ],
      testCasesHidden: 2,
    });
    expect(JSON.stringify(data)).not.toMatch(/JIRAUSER|SEC-1|jane@|10100/);
  });

  it('reads a test case with its own steps as text, leaving out shared step groups and attachments', async () => {
    routeRequests({ ...JIRA, [TEST_CASE]: TEST_CASE_ANSWER });

    const { data } = await setup().callJson('rtm_getTestCase', { testKey: 'QA-2' });

    expect(data).toMatchObject({
      testKey: 'QA-2', environment: 'Chrome', timeEstimateSeconds: 600, preconditions: 'Signed in with a saved card',
      stepGroups: [{
        name: 'Pay',
        steps: [
          { number: 1, cells: { Action: 'Open cart', 'Expected result': 'Cart shows' } },
          { number: 2, cells: { Action: 'Press Pay', 'Expected result': 'Paid' } },
        ],
      }],
      linkedStepGroupsLeftOut: 1,
      coveredRequirements: [{ testKey: 'QA-1', issueKey: 'QA-1', summary: 'Pay by card' }],
      requirementsHidden: 1,
    });
    expect(JSON.stringify(data)).not.toMatch(/admin|card\.png|columnId|SEC-1/);
  });

  it('reads a test plan with the test cases and executions in it that Jira shows', async () => {
    routeRequests({
      ...JIRA,
      [TEST_PLAN]: {
        ...COMMON, testKey: 'QA-10', summary: 'Release 2.0 regression', environment: 'Staging', timeEstimate: 3600,
        includedTestCases: { SET: [{ testKey: 'QA-2', issueId: 20002 }, { testKey: 'QA-99', issueId: 20099 }] },
        executions: [{ testKey: 'QA-20', issueId: 20020 }, { testKey: 'SEC-2', issueId: 30002 }],
      },
    });

    const { data } = await setup().callJson('rtm_getTestPlan', { testKey: 'QA-10' });

    expect(data).toMatchObject({
      testKey: 'QA-10', environment: 'Staging', timeEstimateSeconds: 3600,
      testCases: [{ testKey: 'QA-2', issueKey: 'QA-2', summary: 'Card payment works' }], testCasesHidden: 1,
      testExecutions: [{ testKey: 'QA-20', issueKey: 'QA-20', summary: 'Regression on staging' }],
      testExecutionsHidden: 1,
    });
    expect(searched()).toEqual(['id in (20002, 20099, 20020, 30002)']);
  });

  it('reads a test execution\'s test case executions a page at a time, each only when Jira shows its test case',
    async () => {
    routeRequests({
      ...JIRA,
      [TEST_EXECUTION]: {
        ...COMMON, testKey: 'QA-20', summary: 'Regression on staging',
        result: { statusId: 2, statusName: 'Failed', statusColor: 'red' },
        testPlan: { testKey: 'SEC-5', issueId: 30005 },
        testCaseExecutions: ['QA-20-1', 'QA-20-2', 'QA-20-3', 'QA-20-4', 'QA-20-5'].map((testKey) => ({ testKey })),
      },
      [TCE('QA-20-2')]: execution('QA-20-2', 20002),
      [TCE('QA-20-3')]: execution('QA-20-3', 30001),
      [TCE('QA-20-4')]: refusal('Something went wrong.'),
    });

    const args = { testKey: 'QA-20', executionsStartAt: 1, maxExecutions: 3 };
    const { data } = await setup().callJson('rtm_getTestExecution', args);

    expect(data).toMatchObject({
      testKey: 'QA-20', result: 'Failed', testPlanHidden: true,
      testCaseExecutions: {
        total: 5, startAt: 1, hidden: 2, nextStartAt: 4,
        items: [{
          testKey: 'QA-20-2', summary: 'Card payment works', result: 'Pass', priority: 'High', assignee: 'Ben Wong',
          environment: 'Staging', executionDate: '2026-12-18T10:15:00', actualTime: 120,
          testCase: { testKey: 'T-20002', issueKey: 'QA-2', summary: 'Card payment works' },
        }],
      },
    });
    expect(data).not.toHaveProperty('testPlan');
    expect(calls(TCE('QA-20-1'))).toHaveLength(0);
    expect(calls(TCE('QA-20-5'))).toHaveLength(0);
    expect(JSON.stringify(data)).not.toMatch(/SEC-|30001|JIRAUSER/);
  });
});
