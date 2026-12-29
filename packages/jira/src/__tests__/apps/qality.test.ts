import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { QALITY_CATALOG } from '../../apps/qality/catalog.js';
import { probeQality } from '../../apps/qality/client.js';
import {
  BASE, CYCLE, CYCLE_READ, CYCLE_ROW, CYCLES, EXECUTION_PAGE, EXECUTIONS, FOLDER, FOLDER_READ, FOLDER_ROWS, FOLDERS,
  PASSED, PRIVATE_DATA, PROBE, SEARCH, STEP_ROWS, STEPS, apiError, appCalls, calls, mockedRequest, routeRequests, setup,
} from './qality-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const ELSEWHERE = { ...CYCLE_ROW, id: 8, projectId: '10001', name: 'Security audit' };

describe('QAlity Plus tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default, for everyone', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(QALITY_CATALOG.tools).sort());
    expect(Object.values(QALITY_CATALOG.tools).every((tool) => tool.access === 'read')).toBe(true);
    expect(Object.values(QALITY_CATALOG.tools).every((tool) => !tool.anyOfPermissions)).toBe(true);
    expect(QALITY_CATALOG.toolsets.qality_tests.default).toBe(false);
  });

  it('detects the app by its attachment setting, and a 404 as not installed', async () => {
    routeRequests({ [PROBE]: true });
    await expect(probeQality(1000)).resolves.toBe(true);

    routeRequests({ [PROBE]: apiError(404) });
    await expect(probeQality(1000)).rejects.toMatchObject({ status: 404 });
  });

  it('lists a project\'s test cycles with the project\'s id, keeping only that project\'s', async () => {
    routeRequests({ [CYCLES]: { content: [CYCLE_ROW, ELSEWHERE], totalElements: 2, totalPages: 1 } });

    const { data } = await setup().callJson('qality_listTestCycles', { projectKey: 'web' });

    expect(data).toEqual({
      projectKey: 'WEB', page: 1, pages: 1, total: 2, cyclesHidden: 1,
      cycles: [{
        id: 7, name: 'Release 2.0 regression', versionId: '10100', dueDate: '15/Jan/27', created: '01/Dec/26 10:00 AM',
        closed: false, description: 'Regression for 2.0, ask an email address', testCaseCount: 3,
        statuses: [
          { status: 'Passed', statusCategory: 'PASSED', total: 2, percent: 66.67 },
          { status: 'Failed', statusCategory: 'FAILED', total: 1, percent: 33.33 },
        ],
      }],
    });
    expect(calls(CYCLES)[0][1].query).toEqual({ projectIds: '10000', includeStatuses: true, page: 0 });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('sends the filters and page asked for', async () => {
    routeRequests({ [CYCLES]: { content: [], totalElements: 0, totalPages: 0 } });

    await setup().callJson('qality_listTestCycles', {
      projectKey: 'WEB', name: 'regression', versionId: 10100, closed: false, page: 3,
    });

    expect(calls(CYCLES)[0][1].query).toEqual({
      projectIds: '10000', name: 'regression', versionId: '10100', isClosed: false, includeStatuses: true, page: 2,
    });
  });

  it('asks the app nothing about a project the caller may not browse, and explains a project it refuses', async () => {
    routeRequests({ [CYCLES]: { content: [ELSEWHERE] } });
    expect((await setup().callJson('qality_listTestCycles', { projectKey: 'SEC' })).error)
      .toContain('Project SEC was not found, or you may not browse it.');
    expect(appCalls()).toHaveLength(0);

    routeRequests({ [CYCLES]: apiError(500) });
    expect((await setup().callJson('qality_listTestCycles', { projectKey: 'WEB' })).error)
      .toContain('QAlity Plus couldn\'t answer about the test cycles of WEB (500): QAlity Plus may not be turned on '
        + 'for WEB.');
  });

  it('reads a cycle\'s test cases in order, as Jira\'s search shows them, with testers by display name', async () => {
    routeRequests({ [CYCLE]: CYCLE_READ });

    const { data } = await setup().callJson('qality_getTestCycle', { cycleId: 7 });

    expect(data).toMatchObject({ id: 7, name: 'Release 2.0 regression', projectKey: 'WEB', testCaseCount: 3 });
    expect((data as Record<string, unknown>).testCases).toEqual([
      { key: 'WEB-1', summary: 'Login test', status: 'Passed', statusCategory: 'PASSED', executionId: 500,
        tester: 'Jane Doe' },
      { key: 'WEB-2', summary: 'Checkout test', status: 'Failed', statusCategory: 'FAILED', executionId: 501,
        tester: 'Ravi Patel', linkedIssues: ['WEB-10'], linkedIssuesHidden: 1 },
    ]);
    expect(data).toMatchObject({ testCasesHidden: 1 });
    expect(calls(CYCLE)[0][1].path).toEqual({ testCycleId: 7 });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('names a cycle\'s first 200 test cases and counts the rest', async () => {
    const many = Array.from({ length: 201 }, (_, index) =>
      ({ id: index, testCaseId: 20001, position: index, statusDetail: PASSED, testExecution: { id: index } }));
    routeRequests({ [CYCLE]: { ...CYCLE_ROW, testCases: many } });

    const { data } = await setup().callJson('qality_getTestCycle', { cycleId: 7 });

    expect((data as { testCases: unknown[] }).testCases).toHaveLength(200);
    expect(data).toMatchObject({ testCasesNotListed: 1 });
  });

  it('gives nothing of a cycle in a project the caller may not browse, and explains one the app lacks', async () => {
    routeRequests({ [CYCLE]: { ...CYCLE_READ, projectId: '10001' } });
    expect((await setup().callJson('qality_getTestCycle', { cycleId: 7 })).error)
      .toContain('QAlity Plus has no test cycle 7, or you may not browse its project.');
    expect(calls(SEARCH)).toHaveLength(0);

    routeRequests({ [CYCLE]: apiError(500) });
    expect((await setup().callJson('qality_getTestCycle', { cycleId: 99 })).error)
      .toContain('QAlity Plus couldn\'t answer about test cycle 99 (500): it may not exist.');
  });

  it('reads a test case\'s steps in order, as text, with attachments counted', async () => {
    routeRequests({ [STEPS]: STEP_ROWS });

    const { data } = await setup().callJson('qality_getTestSteps', { issueKey: 'web-1' });

    expect(data).toEqual({
      issueKey: 'WEB-1', summary: 'Login test',
      steps: [
        { id: 2, position: 1, step: 'Open the login page', result: 'The form shows' },
        { id: 3, position: 2, step: 'Enter the password and press Sign in', data: 'user: tester1', result: 'Signed in',
          attachments: 1 },
      ],
    });
    expect(calls(STEPS)[0][1].path).toEqual({ testCaseId: '20001' });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('asks the app nothing about a test case Jira doesn\'t show the caller', async () => {
    routeRequests({ [STEPS]: STEP_ROWS, [EXECUTIONS]: EXECUTION_PAGE });

    expect((await setup().callJson('qality_getTestSteps', { issueKey: 'SEC-4' })).error)
      .toContain('Jira found no issue SEC-4, or you may not browse it.');
    expect((await setup().callJson('qality_listExecutions', { issueKey: 'SEC-4' })).error)
      .toContain('Jira found no issue SEC-4, or you may not browse it.');
    expect(appCalls()).toHaveLength(0);
  });

  it('lists a test case\'s executions, counting those in cycles of projects the caller may not browse', async () => {
    routeRequests({ [EXECUTIONS]: EXECUTION_PAGE });

    const { data } = await setup().callJson('qality_listExecutions', { issueKey: 'WEB-1', page: 2 });

    expect(data).toEqual({
      issueKey: 'WEB-1', summary: 'Login test', page: 2, pages: 1, total: 3, executionsHidden: 1,
      executions: [
        { id: 601, status: 'Unexecuted', statusCategory: 'UNFINISHED', adHoc: true },
        { id: 600, status: 'Failed', statusCategory: 'FAILED', tester: 'Jane Doe', created: '2026-12-20T10:15:00+01:00',
          cycle: { id: 7, name: 'Release 2.0 regression' }, comment: 'Works, reported by an email address',
          steps: [
            { testStepId: 2, status: 'Passed', statusCategory: 'PASSED', comment: 'Shows' },
            { testStepId: 3, status: 'Failed', statusCategory: 'FAILED', comment: 'Spinner never stops', attachments: 2,
              linkedIssues: ['WEB-10'], linkedIssuesHidden: 1 },
          ] },
      ],
    });
    expect(calls(EXECUTIONS)[0][1].query).toEqual({ testCaseId: '20001', page: 1 });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
    expect(JSON.stringify(data)).not.toContain('Security audit');
  });

  it('lists a project\'s top-level folders, keeping only that project\'s', async () => {
    routeRequests({ [FOLDERS]: FOLDER_ROWS });

    const { data } = await setup().callJson('qality_listFolders', { projectKey: 'WEB' });

    expect(data).toEqual({
      projectKey: 'WEB', folders: [
        { id: 1, name: 'Login', subfolderCount: 1, testCaseCount: 2 },
        { id: 2, name: 'Payments', subfolderCount: 0, testCaseCount: 1 },
      ],
    });
    expect(calls(FOLDERS)[0][1].query).toBeUndefined();
  });

  it('reads a folder\'s subfolders and test cases, as Jira\'s search shows them', async () => {
    routeRequests({ [FOLDER]: FOLDER_READ });

    const { data } = await setup().callJson('qality_listFolders', { projectKey: 'WEB', folderId: 1 });

    expect(data).toEqual({
      projectKey: 'WEB', id: 1, name: 'Login', subfolderCount: 2, testCaseCount: 3,
      folders: [{ id: 3, name: 'SSO', subfolderCount: 0, testCaseCount: 4 }], foldersHidden: 1,
      testCases: [{ key: 'WEB-1', summary: 'Login test' }, { key: 'WEB-2', summary: 'Checkout test' }],
      testCasesHidden: 1,
    });
    expect(calls(FOLDER)[0][1].path).toEqual({ folderId: 1 });
  });

  it('refuses a folder of another project', async () => {
    routeRequests({ [FOLDER]: { ...FOLDER_READ, projectId: '10001' } });

    expect((await setup().callJson('qality_listFolders', { projectKey: 'WEB', folderId: 1 })).error)
      .toContain('No folder 1 belongs to WEB. List them with qality_listFolders.');
  });

  it('explains a 404 from the app as not installed, and its refusals', async () => {
    routeRequests({ [STEPS]: apiError(404) });
    expect((await setup().callJson('qality_getTestSteps', { issueKey: 'WEB-1' })).error)
      .toContain('QAlity Plus didn\'t answer about the test steps of WEB-1 (404). Check that QAlity Plus - '
        + 'Test Management for Jira is installed and enabled.');

    routeRequests({ [FOLDERS]: apiError(401) });
    expect((await setup().callJson('qality_listFolders', { projectKey: 'WEB' })).error)
      .toContain('QAlity Plus refused this (401).');
  });

  it('sends only GET requests to the app, and only to the routes above', async () => {
    routeRequests({
      [CYCLES]: { content: [CYCLE_ROW] }, [CYCLE]: CYCLE_READ, [STEPS]: STEP_ROWS, [EXECUTIONS]: EXECUTION_PAGE,
      [FOLDERS]: FOLDER_ROWS, [FOLDER]: FOLDER_READ,
    });
    const recorder = setup();
    await recorder.callJson('qality_listTestCycles', { projectKey: 'WEB' });
    await recorder.callJson('qality_getTestCycle', { cycleId: 7 });
    await recorder.callJson('qality_getTestSteps', { issueKey: 'WEB-1' });
    await recorder.callJson('qality_listExecutions', { issueKey: 'WEB-1' });
    await recorder.callJson('qality_listFolders', { projectKey: 'WEB' });
    await recorder.callJson('qality_listFolders', { projectKey: 'WEB', folderId: 1 });

    const routes = new Set(appCalls().map((call) => `${call[1].method} ${call[1].url}`));
    expect([...routes].sort()).toEqual([CYCLES, CYCLE, STEPS, EXECUTIONS, FOLDERS, FOLDER].sort());
    expect(mockedRequest.mock.calls.every((call) => call[1].method === 'GET' || call[1].url === '/api/2/search'))
      .toBe(true);
    expect(appCalls().every((call) => String(call[1].url).startsWith(`${BASE}/`))).toBe(true);
  });
});
