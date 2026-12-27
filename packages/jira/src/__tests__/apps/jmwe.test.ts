import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { JMWE_CATALOG } from '../../apps/jmwe/catalog.js';
import { JMWE_OPT_IN_SETTINGS, registerJmweOptInTools } from '../../apps/jmwe/opt-in-tools.js';
import { registerJmweReadTools } from '../../apps/jmwe/read-tools.js';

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

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    if (!(options.url in routes)) throw new Error(`Unexpected request to ${options.url}`);
    const response = routes[options.url];
    if (response instanceof Error) throw response;
    return response;
  });
}

const sent = (index = 0) => mockedRequest.mock.calls[index][1] as RequestOptions;
const BASE = '/jmwe/1';

function setup() {
  const recorder = createRecordingRegistrar();
  registerJmweReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

describe('JMWE tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued read tool, in toolsets that are off by default', () => {
    const reads = Object.entries(JMWE_CATALOG.tools).filter(([, entry]) => entry.access === 'read').map(([name]) => name);

    expect(setup().registrar.registeredTools().sort()).toEqual(reads.sort());
    expect(Object.values(JMWE_CATALOG.toolsets).every((toolset) => !toolset.default)).toBe(true);
  });

  const EXPORT = {
    workflowExtensions: [
      { extensionType: 'POST_FUNCTION', extensionName: 'Comment Issue Post Function', transitionId: 2, transitionName: 'Close Issue',
        workflowName: 'mcp-live workflow', projects: ['MCPSD'], disabled: false,
        configuration: '<function type="class">\r\n  <arg name="value">Closed &amp; &lt;done&gt;</arg>\r\n  <arg name="runAsUser"></arg>\r\n</function>\r\n' },
      { extensionType: 'CONDITION', extensionName: 'Build-your-own Condition', transitionId: 2, transitionName: 'Close Issue',
        workflowName: 'mcp-live workflow', projects: ['MCPSD'], disabled: true,
        configuration: '<condition type="class"><arg name="groovyExpression"><![CDATA[!!issue.summary]]></arg></condition>' },
      { extensionType: 'POST_FUNCTION', extensionName: 'Set field value', transitionId: 5, transitionName: 'Resolve',
        workflowName: 'Other', projects: [], disabled: false, configuration: '' },
    ],
    scheduledActions: [],
  };

  it('lists only the workflows with JMWE extensions, from the configuration export', async () => {
    routeRequests({ [`${BASE}/configurations/export`]: EXPORT });

    const result = await setup().callJson('jmwe_getWorkflowExtensions', {});

    expect(sent()).toMatchObject({ method: 'GET', url: `${BASE}/configurations/export` });
    expect(result.data).toEqual([
      { workflowName: 'mcp-live workflow', projects: ['MCPSD'], extensions: { POST_FUNCTION: 1, CONDITION: 1 } },
      { workflowName: 'Other', projects: [], extensions: { POST_FUNCTION: 1 } },
    ]);
  });

  it('gives one workflow\'s extensions by transition, with their settings as args', async () => {
    routeRequests({ [`${BASE}/configurations/export`]: EXPORT });

    const result = await setup().callJson('jmwe_getWorkflowExtensions', { workflowName: 'mcp-live workflow' });

    expect(result.data).toEqual({
      workflowName: 'mcp-live workflow', projects: ['MCPSD'], transitions: [{
        transitionId: 2, transitionName: 'Close Issue', extensions: [
          { extensionType: 'POST_FUNCTION', extensionName: 'Comment Issue Post Function', disabled: false, args: { value: 'Closed & <done>' } },
          { extensionType: 'CONDITION', extensionName: 'Build-your-own Condition', disabled: true, args: { groovyExpression: '!!issue.summary' } },
        ],
      }],
    });
  });

  it('says so when no workflow of that name has JMWE extensions', async () => {
    routeRequests({ [`${BASE}/configurations/export`]: EXPORT });

    const result = await setup().callJson('jmwe_getWorkflowExtensions', { workflowName: 'jira' });

    expect(result.error).toContain('No workflow named "jira" has JMWE extensions');
  });

  it('says which versions have the export, and what to use instead, when JMWE has none', async () => {
    routeRequests({ [`${BASE}/configurations/export`]: Object.assign(new Error('Not Found'), { status: 404 }) });

    const result = await setup().callJson('jmwe_getWorkflowExtensions', { workflowName: 'jira' });

    expect(result.error).toContain('JMWE 10.1.3, for Jira 11, has it; 9.3.6, for Jira 10, doesn\'t');
    expect(result.error).toContain('jira_getWorkflowDefinition');
  });

  it('lists shared items without their content unless asked, gets one by id, and lists scripts whole', async () => {
    routeRequests({ [`${BASE}/shared-conditions`]: [], [`${BASE}/shared-actions/{id}`]: {}, [`${BASE}/shared-scripts`]: [] });
    const tools = setup();

    await tools.callJson('jmwe_getSharedItems', { kind: 'conditions' });
    await tools.callJson('jmwe_getSharedItems', { kind: 'actions', id: 'a1b2' });
    await tools.callJson('jmwe_getSharedItems', { kind: 'scripts' });

    expect(sent(0).query).toEqual({ skipContent: true });
    expect(sent(1).path).toEqual({ id: 'a1b2' });
    expect(sent(2).query).toBeUndefined();
  });

  it('leaves out the lists JMWE empties when content is skipped, and shapes them when it isn\'t', async () => {
    const action = {
      id: 'a1', name: 'Shared comment', postFunctions: [{ id: 'p1', displayName: 'Comment issue', html: '<script></script>',
        configuration: '<function type="class"><arg name="value">hi</arg><arg name="enabled">true</arg><arg name="runAsUser"></arg></function>' }],
    };
    routeRequests({ [`${BASE}/shared-actions`]: [{ ...action, postFunctions: [] }], [`${BASE}/shared-actions/{id}`]: action });
    const tools = setup();

    const listed = await tools.callJson('jmwe_getSharedItems', { kind: 'actions' });
    const one = await tools.callJson('jmwe_getSharedItems', { kind: 'actions', id: 'a1' });

    expect(listed.data).toEqual([{ id: 'a1', name: 'Shared comment' }]);
    expect(one.data).toEqual({
      id: 'a1', name: 'Shared comment', postFunctions: [{ id: 'p1', displayName: 'Comment issue', args: { value: 'hi', enabled: 'true' } }],
    });
  });

  it('says an unknown shared script was not found, though JMWE answers 400', async () => {
    routeRequests({ [`${BASE}/shared-scripts/{id}`]: Object.assign(new Error('Bad Request'), { status: 400, body: { errors: { key: 'Not found' } } }) });

    const result = await setup().callJson('jmwe_getSharedItems', { kind: 'scripts', id: 'nope' });

    expect(result.error).toContain('Shared script nope was not found');
  });

  it('reads event-based and scheduled actions by their list and get routes, never the run route', async () => {
    routeRequests({
      [`${BASE}/event-actions`]: [], [`${BASE}/scheduled-actions/{actionId}`]: {}, [`${BASE}/scheduled-actions/status`]: [],
    });
    const tools = setup();

    await tools.callJson('jmwe_getEventBasedActions', {});
    await tools.callJson('jmwe_getScheduledActions', { actionId: 'nightly-cleanup' });
    await tools.callJson('jmwe_getScheduledActionStatus', {});

    expect(mockedRequest.mock.calls.map(([, options]) => (options as RequestOptions).url)).toEqual([
      `${BASE}/event-actions`, `${BASE}/scheduled-actions/{actionId}`, `${BASE}/scheduled-actions/status`,
    ]);
    expect(mockedRequest.mock.calls.every(([, options]) => (options as RequestOptions).method === 'GET')).toBe(true);
    expect(sent(1).path).toEqual({ actionId: 'nightly-cleanup' });
  });

  it('searches logs by issue, leaving JMWE\'s defaults to what isn\'t given, and reads one execution\'s logs', async () => {
    const failure = { id: 2, outcome: 'FAILURE', message: 'boom', stacktrace: 'java', groovyStacktrace: 'java', userAvatar: 'https://example' };
    routeRequests({ [`${BASE}/logs`]: [failure], [`${BASE}/logs/{correlationId}`]: [failure] });
    const tools = setup();

    const listed = await tools.callJson('jmwe_getLogs', { issueKey: 'PROJ-12', successes: true });
    const detail = await tools.callJson('jmwe_getLogDetails', { correlationId: 'abc-123' });

    expect(sent(0).query).toEqual({ issueKey: 'PROJ-12', successes: true, triggeredBy: undefined });
    expect(sent(1).path).toEqual({ correlationId: 'abc-123' });
    expect(listed.data).toEqual([{ id: 2, outcome: 'FAILURE', message: 'boom' }]);
    expect(detail.data).toEqual([{ id: 2, outcome: 'FAILURE', message: 'boom', stacktrace: 'java', groovyStacktrace: 'java' }]);
  });

  it('turns a username into the user key JMWE matches triggeredBy against', async () => {
    routeRequests({ '/api/2/user': { name: 'admin', key: 'JIRAUSER10000' }, [`${BASE}/logs`]: [] });

    await setup().callJson('jmwe_getLogs', { triggeredBy: 'admin' });

    expect(sent(0).query).toMatchObject({ username: 'admin' });
    expect(sent(1).query).toMatchObject({ triggeredBy: 'JIRAUSER10000' });
  });

  it('passes a user key through when Jira knows no such username', async () => {
    routeRequests({ '/api/2/user': Object.assign(new Error('Not Found'), { status: 404 }), [`${BASE}/logs`]: [] });

    await setup().callJson('jmwe_getLogs', { triggeredBy: 'JIRAUSER10000' });

    expect(sent(1).query).toMatchObject({ triggeredBy: 'JIRAUSER10000' });
  });

  it('explains a refusal in terms of who JMWE lets in', async () => {
    routeRequests({ [`${BASE}/shared-scripts`]: Object.assign(new Error('Forbidden'), { status: 403 }) });

    const result = await setup().callJson('jmwe_getSharedItems', { kind: 'scripts' });

    expect(result.error).toContain('JMWE refused this (403)');
  });
});

describe('JMWE tools that run something', () => {
  beforeEach(() => jest.resetAllMocks());

  const setupOptIns = (env: Record<string, string | undefined>) => {
    const recorder = createRecordingRegistrar();
    registerJmweOptInTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 }, env);
    return recorder;
  };

  it('registers the run tool only when its own setting is true', () => {
    expect(setupOptIns({}).registrar.registeredTools()).toEqual([]);
    expect(setupOptIns({ JIRA_JMWE_SCHEDULED_ACTION_RUN_ENABLED: 'false' }).registrar.registeredTools()).toEqual([]);
    expect(setupOptIns({ JIRA_JMWE_SCHEDULED_ACTION_RUN_ENABLED: 'true' }).registrar.registeredTools()).toEqual(['jmwe_runScheduledAction']);
  });

  it('catalogues it as destructive and for Jira administrators', () => {
    for (const name of Object.keys(JMWE_OPT_IN_SETTINGS)) {
      expect(JMWE_CATALOG.tools[name]).toMatchObject({ access: 'destructive', anyOfPermissions: ['ADMINISTER', 'SYSTEM_ADMIN'] });
    }
  });

  it('reads the action, then starts it on its run route and points to the status tool', async () => {
    routeRequests({
      [`${BASE}/scheduled-actions/{actionId}`]: { id: 'nightly-cleanup', name: 'Nightly cleanup' },
      [`${BASE}/scheduled-actions/{actionId}/run`]: undefined,
    });

    const result = await setupOptIns({ JIRA_JMWE_SCHEDULED_ACTION_RUN_ENABLED: 'yes' }).callJson('jmwe_runScheduledAction', { actionId: 'nightly-cleanup' });

    expect(sent(1)).toMatchObject({ method: 'GET', url: `${BASE}/scheduled-actions/{actionId}/run`, path: { actionId: 'nightly-cleanup' } });
    expect(result.data).toEqual({ started: true, actionId: 'nightly-cleanup', name: 'Nightly cleanup', followWith: 'jmwe_getScheduledActionStatus' });
  });

  it('refuses an unknown action instead of calling the run route, which answers 200 for any id', async () => {
    routeRequests({ [`${BASE}/scheduled-actions/{actionId}`]: Object.assign(new Error('Not Found'), { status: 404 }) });

    const result = await setupOptIns({ JIRA_JMWE_SCHEDULED_ACTION_RUN_ENABLED: 'true' }).callJson('jmwe_runScheduledAction', { actionId: 'no-such-action' });

    expect(result.error).toContain('Scheduled action no-such-action was not found');
    expect(mockedRequest).toHaveBeenCalledTimes(1);
  });
});
