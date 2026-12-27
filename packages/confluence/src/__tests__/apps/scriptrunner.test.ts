import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../confluence-client/core/request.js';
import { SCRIPTRUNNER_CATALOG } from '../../apps/scriptrunner/catalog.js';
import { registerScriptRunnerReadTools } from '../../apps/scriptrunner/read-tools.js';

jest.mock('../../confluence-client/core/request.js', () => ({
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

const CORE = '/rest/scriptrunner/latest';
const CONFLUENCE = '/rest/scriptrunner-confluence/latest';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    if (!(options.url in routes)) throw new Error(`Unexpected request to ${options.url}`);
    const response = routes[options.url];
    if (response instanceof Error) throw response;
    return response;
  });
}

const sent = (index = 0) => mockedRequest.mock.calls[index][1] as RequestOptions;
const failure = (status: number, statusText: string) => Object.assign(new Error(statusText), { status, statusText });

function setup() {
  const recorder = createRecordingRegistrar();
  registerScriptRunnerReadTools(recorder.registrar, { instanceType: 'Confluence Data Center edition instance', getPageSize: () => 25 });
  return { ...recorder, data: async (name: string, args: Record<string, unknown> = {}) => (await recorder.callJson(name, args)).data };
}

describe('ScriptRunner for Confluence tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in toolsets that are off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(SCRIPTRUNNER_CATALOG.tools).sort());
    expect(Object.values(SCRIPTRUNNER_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(Object.values(SCRIPTRUNNER_CATALOG.toolsets).every((toolset) => !toolset.default)).toBe(true);
  });

  it('lists the script roots from the shared core, marking directories when asked for them', async () => {
    routeRequests({
      [`${CORE}/idea/scriptroots`]: [{
        info: { rootPath: '/var/confluence/scripts', defaultRoot: true },
        files: { 'com/acme/Labels.groovy': { isFile: true }, 'com/acme': { isFile: false } },
      }],
    });

    const result = await setup().data('scriptrunner_listScriptFiles', { includeDirectories: true });

    expect(result).toEqual([{ rootPath: '/var/confluence/scripts', defaultRoot: true, files: ['com/acme/Labels.groovy', 'com/acme/'] }]);
    expect(sent()).toMatchObject({ method: 'GET', query: { showDirectories: true, groovyFilesOnly: false } });
  });

  it('reads a script file, decoding the base64 content ScriptRunner sends', async () => {
    routeRequests({ [`${CORE}/idea/file`]: { content: Buffer.from('log.warn "hi"').toString('base64') } });

    const result = await setup().data('scriptrunner_getScriptFile', { rootPath: '/var/confluence/scripts', filePath: 'Hi.groovy' });

    expect(result).toEqual({ rootPath: '/var/confluence/scripts', filePath: 'Hi.groovy', content: 'log.warn "hi"' });
    expect(sent().query).toEqual({ rootPath: '/var/confluence/scripts', filePath: 'Hi.groovy' });
  });

  it('lists built-in scripts filtered by text, and the space administrators\' own list from the Confluence API', async () => {
    const copySpace = { class: 'com.onresolve.scriptrunner.canned.confluence.admin.CopySpace', name: 'Copy space', description: 'Copies a space', tags: ['space'] };
    const labels = { className: 'com.onresolve.scriptrunner.canned.confluence.admin.ManageLabels', name: 'Manage labels', description: 'Adds or removes labels' };
    routeRequests({ [`${CORE}/canned/available`]: [copySpace, labels], [`${CONFLUENCE}/space_administrator/canned/available`]: [labels] });

    expect(await setup().data('scriptrunner_listBuiltInScripts', { search: 'SPACE' })).toEqual([
      { className: copySpace.class, name: 'Copy space', description: 'Copies a space', tags: ['space'], helpUrl: undefined },
    ]);
    expect(await setup().data('scriptrunner_listBuiltInScripts', { forSpaceAdmins: true }))
      .toEqual([expect.objectContaining({ className: labels.className, name: 'Manage labels' })]);
  });

  it('asks for a built-in script\'s parameters with the values chosen so far, and rejects a class name that isn\'t one', async () => {
    routeRequests({ [`${CORE}/canned/{scriptName}/params`]: [{ name: 'FIELD_SPACE', label: 'Space', self: 'x' }] });
    const tools = setup();

    expect(await tools.data('scriptrunner_getBuiltInScriptParams', { className: 'a.b.CopySpace', values: { FIELD_SPACE: 'ENG' } }))
      .toEqual([{ name: 'FIELD_SPACE', label: 'Space' }]);
    expect(sent()).toMatchObject({ method: 'POST', path: { scriptName: 'a.b.CopySpace' }, body: { FIELD_SPACE: 'ENG' } });
    await expect(tools.call('scriptrunner_getBuiltInScriptParams', { className: '../etc' })).rejects.toThrow();
  });

  it('reads listeners, script macros and CQL functions from the Confluence API, and jobs, endpoints and fragments from the core', async () => {
    routeRequests({
      [`${CONFLUENCE}/listeners`]: [{ id: 'l1', events: ['PageCreateEvent'], _links: {} }],
      [`${CONFLUENCE}/listeners/{id}`]: { id: 'l1', scriptText: 'log.info(event)' },
      [`${CONFLUENCE}/macros`]: [{ key: 'hello', scriptText: 'return "hi"' }],
      [`${CONFLUENCE}/cql-functions`]: [{ name: 'linkedPagesOf' }],
      [`${CORE}/scheduled-jobs`]: [{ id: 'j1' }],
      [`${CORE}/custom/customadmin`]: [{ id: 'r1' }],
      [`${CORE}/fragments`]: [{ id: 'f1' }],
    });
    const tools = setup();

    expect(await tools.data('scriptrunner_getListeners', {})).toEqual([{ id: 'l1', events: ['PageCreateEvent'] }]);
    expect(await tools.data('scriptrunner_getListeners', { id: 'l1' })).toEqual({ id: 'l1', scriptText: 'log.info(event)' });
    expect(await tools.data('scriptrunner_getScriptMacros', {})).toEqual([{ key: 'hello', scriptText: 'return "hi"' }]);
    expect(await tools.data('scriptrunner_getCqlFunctions', {})).toEqual([{ name: 'linkedPagesOf' }]);
    expect(await tools.data('scriptrunner_getScheduledJobs', {})).toEqual([{ id: 'j1' }]);
    expect(await tools.data('scriptrunner_getRestEndpoints', {})).toEqual([{ id: 'r1' }]);
    expect(await tools.data('scriptrunner_getFragments', {})).toEqual([{ id: 'f1' }]);
    expect(mockedRequest.mock.calls.every((call) => (call[1] as RequestOptions).method === 'GET')).toBe(true);
  });

  it('says an id is unknown when ScriptRunner answers it with 200 and null', async () => {
    routeRequests({ [`${CORE}/scheduled-jobs/{id}`]: null });

    const result = await setup().callJson('scriptrunner_getScheduledJobs', { id: 'gone' });

    expect(result.error).toContain('Scheduled job gone was not found. List the scheduled jobs without an id to see their ids.');
    expect(sent().path).toEqual({ id: 'gone' });
  });

  it('explains a refusal in terms of who ScriptRunner lets in, and a 404 in terms of the subject', async () => {
    routeRequests({ [`${CONFLUENCE}/macros`]: failure(403, 'Forbidden'), [`${CORE}/idea/file`]: failure(404, 'Not Found') });
    const tools = setup();

    const refused = await tools.callJson('scriptrunner_getScriptMacros', {});
    const missing = await tools.callJson('scriptrunner_getScriptFile', { rootPath: 'r', filePath: 'Gone.groovy' });

    expect(refused.error).toContain('ScriptRunner refused this (403). Only Confluence administrators');
    expect(missing.error).toContain('Script file Gone.groovy was not found (404)');
    expect(missing.error).toContain('ScriptRunner for Confluence is installed');
  });
});
