import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import {
  apiError, calls, HOME, mockedRequest, PROJECT, REPORT, routeRequests, setup,
} from './powerscripts-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const PROJECT_BEAN = {
  id: '10000', key: 'PROJ', name: 'Project',
  issueTypes: [{ id: '10001', name: 'Bug' }, { id: '10002', name: 'Task' }],
};

const sil = (description: string, path: string) =>
  ({ type: 'class', description, path, content: null, errors: null, actions: null });
const jira = (description: string) => ({ type: 'class', description, path: null, content: null, errors: null });
const group = (description: string, actions: unknown[]) =>
  ({ type: '', description, path: null, content: null, errors: null, actions });

// As the Workflow Viewer gives it, asked neither to load nor to check the scripts.
const REPORT_BEAN = {
  projectKey: 'PROJ', workflowName: 'Bug workflow', issueTypeId: '10001', issueTypeUrl: '/images/icons/bug.png',
  issueTypeName: 'Bug', draft: false, hasDraft: true, wfSchemeName: 'PROJ scheme', totalScreensNo: 2,
  standardScreens: [], userDefinedScreens: [],
  transitions: [
    {
      transitionId: 1, transition: 'Create', initialState: '', finalState: 'To Do', conditions: null,
      validators: group('', [jira('Only users with <b>Create Issues</b> permission')]),
      postFunctions: group('', [sil('Executing Power Scripts SIL action', `${HOME}/wf/create.sil`)]),
      screenBean: { screenId: 1, name: 'Create screen', description: '', tabs: [] },
    },
    {
      transitionId: 11, transition: 'Done', initialState: 'In Progress', finalState: 'Done',
      conditions: group('AND', [
        jira('Only the <b>assignee</b> of the issue can execute this transition.'),
        group('OR', [
          sil('Executing Power Scripts SIL condition', `${HOME}/wf/canClose.sil`),
          jira('Only users in group <b>jira-administrators</b>'),
        ]),
      ]),
      validators: group('', []),
      postFunctions: group('', [sil('Executing Power Scripts SIL action', `${HOME}/wf/create.sil`)]),
      screenBean: null,
    },
    {
      transitionId: 21, transition: 'Reopen', initialState: '*Global*', finalState: 'To Do',
      conditions: group('OR', [jira('Status is Done'), jira('Status is Closed')]),
      validators: group('', []), postFunctions: group('', []), screenBean: null,
    },
  ],
};

describe('powerscripts_getWorkflowScripts', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('reads a workflow\'s transitions with their functions, groups of conditions and SIL scripts', async () => {
    routeRequests({ [PROJECT]: PROJECT_BEAN, [REPORT]: REPORT_BEAN });

    const { data } = await setup()
      .callJson('powerscripts_getWorkflowScripts', { projectKey: 'proj', issueType: 'bug' });

    expect(data).toEqual({
      project: 'PROJ', issueType: 'Bug', workflow: 'Bug workflow', workflowScheme: 'PROJ scheme', draft: false,
      hasDraft: true, scripts: [`${HOME}/wf/create.sil`, `${HOME}/wf/canClose.sil`],
      transitions: [
        {
          id: 1, name: 'Create', to: 'To Do', screen: 'Create screen',
          validators: [{ description: 'Only users with Create Issues permission' }],
          postFunctions: [{ description: 'Executing Power Scripts SIL action', script: `${HOME}/wf/create.sil` }],
        },
        {
          id: 11, name: 'Done', from: 'In Progress', to: 'Done',
          conditions: [
            { description: 'Only the assignee of the issue can execute this transition.' },
            {
              any: [
                { description: 'Executing Power Scripts SIL condition', script: `${HOME}/wf/canClose.sil` },
                { description: 'Only users in group jira-administrators' },
              ],
            },
          ],
          postFunctions: [{ description: 'Executing Power Scripts SIL action', script: `${HOME}/wf/create.sil` }],
        },
        {
          id: 21, name: 'Reopen', from: '*Global*', to: 'To Do',
          conditions: [{ any: [{ description: 'Status is Done' }, { description: 'Status is Closed' }] }],
        },
      ],
    });
    expect(calls(PROJECT)[0][1].path).toEqual({ projectIdOrKey: 'proj' });
    expect(calls(REPORT)[0][1].query).toEqual({ pkey: 'PROJ', it: '10001', d: false, lc: false, cs: false });
    expect(mockedRequest.mock.calls.every((call) => call[1].method === 'GET')).toBe(true);
  });

  it('takes the issue type by id, reads a draft, and keeps to the transitions named', async () => {
    routeRequests({ [PROJECT]: PROJECT_BEAN, [REPORT]: { ...REPORT_BEAN, draft: true } });

    const { data } = await setup().callJson('powerscripts_getWorkflowScripts',
      { projectKey: 'PROJ', issueType: '10001', draft: true, transition: 'reopen' });

    expect(data).toMatchObject({ draft: true, scripts: [] });
    expect(data.transitions.map((transition: { name: string }) => transition.name)).toEqual(['Reopen']);
    expect(calls(REPORT)[0][1].query).toMatchObject({ it: '10001', d: true, lc: false, cs: false });
  });

  it('names the project\'s issue types when it has no such type, and asks the app nothing', async () => {
    routeRequests({ [PROJECT]: PROJECT_BEAN });

    const { error } = await setup()
      .callJson('powerscripts_getWorkflowScripts', { projectKey: 'PROJ', issueType: 'Epic' });

    expect(error).toContain('Project PROJ has no issue type Epic. Its issue types: Bug, Task.');
    expect(calls(REPORT)).toHaveLength(0);
  });

  it('explains a project Jira does not show and a workflow the app does not find', async () => {
    routeRequests({ [PROJECT]: apiError(404) });
    expect((await setup().callJson('powerscripts_getWorkflowScripts', { projectKey: 'NOPE', issueType: 'Bug' })).error)
      .toContain('Project NOPE was not found.');

    // The app answers nothing when it finds no workflow, such as a draft the workflow doesn't have.
    routeRequests({ [PROJECT]: PROJECT_BEAN, [REPORT]: () => undefined });
    expect((await setup().callJson('powerscripts_getWorkflowScripts',
      { projectKey: 'PROJ', issueType: 'Bug', draft: true })).error)
      .toContain('Power Scripts found no draft of the workflow for issue type Bug in project PROJ.');
  });
});
