import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import {
  apiError, COMMON, JIRA, mockedRequest, refusal, REQUIREMENT, routeRequests, SEARCH, searched, setup, step, TCE,
  TEST_CASE,
} from './rtm-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const executionStep = (ordinal: number, status: string, result: string, defects: number[]) => ({
  id: 700 + ordinal, ordinal, step: step(ordinal, `Step ${ordinal}`, 'Done'), result,
  currentStatus: { id: 1, name: status, color: '#f00' },
  evidences: [{ id: 5, fileName: 'screen.png', url: '/secure/attachment/5/screen.png' }],
  executionDefects: defects.map((issueId, index) => ({ id: index + 1, issueId })),
});

const EXECUTION = {
  testKey: 'QA-20-QA-2', id: 51, summary: 'Card payment works', actualTime: 95, assigneeId: 'JIRAUSER9',
  environment: 'Staging', preconditions: '<ul><li>Signed in</li></ul>', result: { id: 2, name: 'Fail', color: 'red' },
  priority: { id: 3, name: 'High' }, executionDate: '2026-12-18T10:15:00', creationDate: '2026-12-17T09:00:00',
  updatedDate: '2026-12-18T10:16:00', attachmentIds: [81, 82],
  testCase: { testKey: 'QA-2', issueId: 20002 }, testExecution: { testKey: 'QA-20', issueId: 20020 },
  defects: [{ testKey: 'QA-30', issueId: 20030 }, { testKey: 'SEC-9', issueId: 30009 }],
  executionGroups: [
    {
      id: 1, name: 'Pay', ordinal: 1, linkedFrom: null,
      executionSteps: [
        executionStep(1, 'Pass', '', []),
        executionStep(2, 'Fail', '<p>Card form <b>crashed</b></p>', [20030, 30008]),
      ],
    },
    {
      id: 2, name: 'Shared login', ordinal: 2, linkedFrom: 20002,
      executionSteps: [executionStep(1, 'Pass', 'admin ok', [])],
    },
  ],
};

describe('Requirements & Test Management test case executions', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('reads one with step results and the defects Jira shows, once it shows its test case and execution', async () => {
    routeRequests({ ...JIRA, [TCE('QA-20-QA-2')]: EXECUTION });

    const { data } = await setup().callJson('rtm_getTestCaseExecution', { testKey: 'QA-20-QA-2' });

    expect(data).toEqual({
      testKey: 'QA-20-QA-2', summary: 'Card payment works', result: 'Fail', priority: 'High', environment: 'Staging',
      executionDate: '2026-12-18T10:15:00', actualTime: 95,
      testCase: { testKey: 'QA-2', issueKey: 'QA-2', summary: 'Card payment works' },
      testExecution: { testKey: 'QA-20', issueKey: 'QA-20', summary: 'Regression on staging' },
      preconditions: 'Signed in', created: '2026-12-17T09:00:00', updated: '2026-12-18T10:16:00',
      stepGroups: [{
        name: 'Pay',
        steps: [
          { number: 1, cells: { Action: 'Step 1', 'Expected result': 'Done' }, status: 'Pass' },
          {
            number: 2, cells: { Action: 'Step 2', 'Expected result': 'Done' }, status: 'Fail',
            actualResult: 'Card form crashed', defects: ['QA-30'],
          },
        ],
      }],
      linkedStepGroupsLeftOut: 1,
      stepDefectsHidden: 1,
      defects: [{ testKey: 'QA-30', issueKey: 'QA-30', summary: 'Card form crashes' }],
      defectsHidden: 1,
    });
    expect(searched()).toEqual(['id in (20002, 20020, 20030, 30009, 30008)']);
    expect(JSON.stringify(data)).not.toMatch(/JIRAUSER|screen\.png|SEC-9|admin ok|30008/);
  });

  it('answers as not found when Jira doesn\'t show its test case or its test execution', async () => {
    const hidden = [
      { testCase: { testKey: 'SEC-1', issueId: 30001 } },
      { testExecution: { testKey: 'QA-99', issueId: 20099 } },
      { testCase: null },
    ];
    for (const overrides of hidden) {
      routeRequests({ ...JIRA, [TCE('QA-20-QA-2')]: { ...EXECUTION, ...overrides } });
      const { data, error } = await setup().callJson('rtm_getTestCaseExecution', { testKey: 'QA-20-QA-2' });
      expect(data).toBeUndefined();
      expect(error).toContain('found no test case execution with test key QA-20-QA-2 that you may see.');
      expect(error).not.toMatch(/Card|crash|SEC-1|QA-99/);
    }
  });

  it('answers the app\'s refusals alike, without its message, and explains a missing app and no sign-in', async () => {
    routeRequests({ ...JIRA, [TEST_CASE]: refusal('You do not have the permission to see the specified issue.') });
    const hidden = await setup().callJson('rtm_getTestCase', { testKey: 'QA-2' });
    expect(hidden.error).toContain('found no test case with test key QA-2 that you may see.');
    expect(hidden.error).not.toContain('permission');

    routeRequests({ ...JIRA, [REQUIREMENT]: apiError(404) });
    expect((await setup().callJson('rtm_getRequirement', { testKey: 'QA-1' })).error)
      .toContain('Requirements & Test Management\'s API was not found (404)');

    routeRequests({ ...JIRA, [TCE('QA-20-QA-2')]: apiError(401) });
    expect((await setup().callJson('rtm_getTestCaseExecution', { testKey: 'QA-20-QA-2' })).error)
      .toContain('refused this (401): it found no one signed in to Jira.');
    expect(mockedRequest.mock.calls.some((call) => call[1].url === '/api/2/search')).toBe(false);
  });

  it('refuses a test key that isn\'t one before asking the app', async () => {
    routeRequests({ ...JIRA });
    for (const testKey of ['../tree/10000/requirements', 'QA-1?x=1', 'QA 1', '']) {
      await expect(setup().callJson('rtm_getRequirement', { testKey })).rejects.toThrow();
    }
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('only reads: GETs to the app and Jira, and Jira\'s search', async () => {
    routeRequests({ ...JIRA, [TCE('QA-20-QA-2')]: EXECUTION, [TEST_CASE]: { ...COMMON, testKey: 'QA-2', groups: [] } });
    await setup().callJson('rtm_getTestCaseExecution', { testKey: 'QA-20-QA-2' });
    await setup().callJson('rtm_getTestCase', { testKey: 'QA-2' });
    const methods = mockedRequest.mock.calls
      .map((call) => `${call[1].method} ${call[1].method === 'GET' ? '' : call[1].url}`);
    expect(new Set(methods)).toEqual(new Set(['GET ', SEARCH]));
  });
});
