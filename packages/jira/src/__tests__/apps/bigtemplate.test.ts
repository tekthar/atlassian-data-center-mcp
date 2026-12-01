import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { BIGTEMPLATE_CATALOG } from '../../apps/bigtemplate/catalog.js';
import { forgetBigTemplateToken } from '../../apps/bigtemplate/client.js';
import { registerBigTemplateReadTools } from '../../apps/bigtemplate/read-tools.js';
import { callBigPicture, forgetBigPictureToken } from '../../apps/bigpicture/client.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  headers?: Record<string, string>;
}

const APP = '/softwareplant-bigtemplate/1.0';
const AUTH = `${APP}/system/auth`;
const BASE = `${APP}/app/bigtemplate`;
const PROJECT = '/api/2/project/{projectIdOrKey}';

/** A JWT whose payload says when it expires. */
const jwt = (expSeconds: number, tag: string) =>
  `h.${Buffer.from(JSON.stringify({ exp: expSeconds, tag })).toString('base64url')}.s`;

/** Answers routes by URL; a route holding an array of answers gives them in turn. */
function routeRequests(routes: Record<string, unknown>) {
  const queues = new Map(Object.entries(routes).map(([url, answer]) => [url, Array.isArray(answer) && url.endsWith('#queue') ? [...answer] : answer]));
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const queued = queues.get(`${options.url}#queue`);
    const answer = Array.isArray(queued) ? queued.shift() : queues.get(options.url);
    if (answer === undefined) throw new Error(`Unexpected request to ${options.url}`);
    if (answer instanceof Error) throw answer;
    return answer;
  });
}

const calls = () => mockedRequest.mock.calls.map(([, options]) => options as RequestOptions);
const appCalls = () => calls().filter((options) => options.url.startsWith(BASE));

function setup() {
  const recorder = createRecordingRegistrar();
  registerBigTemplateReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const TEMPLATE = {
  id: 7, name: 'Risk register', description: 'Quarterly risks', fileName: 'risks.xlsx', valid: true, internal: false,
  templateType: 'EXCEL', traversalType: 'TOKEN', lastModifyTs: 1764240000000, imageBase64: 'iVBORw0KGgo...',
  contextType: 'RISK', scopeId: '10000', isEnabled: true, isGlobalDefault: false,
};
const DESCRIBED = {
  id: 7, name: 'Risk register', description: 'Quarterly risks', kind: 'EXCEL', module: 'RISK', enabled: true, valid: true,
  fileName: 'risks.xlsx', lastModified: new Date(1764240000000).toISOString(),
};
const AUTH_ANSWER = { authentication: jwt(Math.floor(Date.now() / 1000) + 900, 'bt'), refresh: 'r' };

describe('BigTemplate tools', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    forgetBigTemplateToken();
    forgetBigPictureToken();
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(BIGTEMPLATE_CATALOG.tools).sort());
    expect(Object.values(BIGTEMPLATE_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(BIGTEMPLATE_CATALOG.toolsets.bigtemplate_templates.default).toBe(false);
  });

  it('lists a project\'s templates by the project\'s id, with BigTemplate\'s own token and no preview image', async () => {
    routeRequests({ [AUTH]: AUTH_ANSWER, [PROJECT]: { id: '10000', key: 'PROJ' }, [`${BASE}/project/10000/templates`]: { status: 'BT_OK', templates: [TEMPLATE] } });

    const { data } = await setup().callJson('bigtemplate_getTemplates', { scope: 'project', projectKey: 'PROJ' });

    expect(data).toEqual({ scope: 'project', projectKey: 'PROJ', templates: [DESCRIBED] });
    expect(appCalls()[0].headers?.['bp-authorization']).toBe(`Bearer ${AUTH_ANSWER.authentication}`);
    expect(JSON.stringify(data)).not.toContain('iVBOR');
  });

  it('passes on a project status other than BT_OK', async () => {
    routeRequests({ [AUTH]: AUTH_ANSWER, [PROJECT]: { id: '10000', key: 'PROJ' }, [`${BASE}/project/10000/templates`]: { status: 'BT_NOT_INITIALIZED', templates: [] } });

    const { data } = await setup().callJson('bigtemplate_getTemplates', { scope: 'project', projectKey: 'PROJ' });

    expect(data).toMatchObject({ status: 'BT_NOT_INITIALIZED', templates: [] });
  });

  it.each([
    [{ scope: 'global' }, `${BASE}/global/0/templates`],
    [{ scope: 'program', boxId: 'PROG-1' }, `${BASE}/exportapi/program/PROG-1/templates`],
  ])('lists templates for %j', async (args, url) => {
    routeRequests({ [AUTH]: AUTH_ANSWER, [url]: [TEMPLATE] });

    const { data } = await setup().callJson('bigtemplate_getTemplates', args);

    expect(appCalls().map((options) => options.url)).toEqual([url]);
    expect(data.templates).toEqual([DESCRIBED]);
  });

  it('reads one template', async () => {
    routeRequests({ [AUTH]: AUTH_ANSWER, [`${BASE}/exportapi/program/PROG-1/templates/7`]: { ...TEMPLATE, isGlobalDefault: true, internal: true } });

    const { data } = await setup().callJson('bigtemplate_getTemplate', { scope: 'program', boxId: 'PROG-1', templateId: 7 });

    expect(data).toEqual({ ...DESCRIBED, globalDefault: true, builtIn: true });
  });

  it('says what a scope is missing before calling BigTemplate', async () => {
    const result = await setup().callJson('bigtemplate_getTemplates', { scope: 'program' });

    expect(result.success).toBe(false);
    expect(JSON.stringify(result)).toContain('scope program needs boxId');
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('reads the configuration and what each scope can hold', async () => {
    const scopeConfig = { contextTypeConfigs: [{ contextType: 'GANTT', fileTypes: ['xlsx', 'mpp'] }], traversalTypes: ['TOKEN'], maxFileSize: 10485760 };
    routeRequests({
      [AUTH]: AUTH_ANSWER,
      [`${BASE}/configuration`]: { catalogIds: ['10000', '10001'], isEnabledForAllCatalogs: false },
      [`${BASE}/global/config`]: scopeConfig, [`${BASE}/project/config`]: scopeConfig, [`${BASE}/program/config`]: scopeConfig,
    });

    const { data } = await setup().callJson('bigtemplate_getConfiguration', {});

    expect(data.enabledForAllProjects).toBe(false);
    expect(data.enabledProjectIds).toEqual(['10000', '10001']);
    expect(data.scopes.program).toEqual({ modules: [{ module: 'GANTT', fileTypes: ['xlsx', 'mpp'] }], maxFileSizeBytes: 10485760 });
    expect(calls().filter((options) => options.url === AUTH)).toHaveLength(1);
  });

  it('fetches a new token and tries once more when BigTemplate refuses the token', async () => {
    const fresh = jwt(Math.floor(Date.now() / 1000) + 900, 'fresh');
    routeRequests({
      [`${AUTH}#queue`]: [AUTH_ANSWER, { authentication: fresh }],
      [`${BASE}/global/0/templates#queue`]: [Object.assign(new Error('Unauthorized'), { status: 401 }), [TEMPLATE]],
    });

    const { data } = await setup().callJson('bigtemplate_getTemplates', { scope: 'global' });

    expect(data.templates).toHaveLength(1);
    expect(appCalls().map((options) => options.headers?.['bp-authorization'])).toEqual([`Bearer ${AUTH_ANSWER.authentication}`, `Bearer ${fresh}`]);
  });

  it('explains a refusal of global templates', async () => {
    routeRequests({ [AUTH]: AUTH_ANSWER, [`${BASE}/global/0/templates`]: Object.assign(new Error('Forbidden'), { status: 403 }) });

    const result = await setup().callJson('bigtemplate_getTemplates', { scope: 'global' });

    expect(result.success).toBe(false);
    expect(JSON.stringify(result)).toContain('Global templates need a Jira administrator');
  });

  it('keeps BigTemplate\'s token apart from BigPicture\'s', async () => {
    routeRequests({
      [AUTH]: AUTH_ANSWER,
      '/softwareplant-bigpicture/1.0/system/auth': { authentication: 'bp-token' },
      '/softwareplant-bigpicture/1.0/public/ppm/box/box-types': [],
      [`${BASE}/global/0/templates`]: [],
    });

    await setup().callJson('bigtemplate_getTemplates', { scope: 'global' });
    await callBigPicture({ method: 'GET', url: '/ppm/box/box-types' }, 'Box types');

    const tokens = calls().filter((options) => !options.url.endsWith('/system/auth')).map((options) => options.headers?.['bp-authorization']);
    expect(tokens).toEqual([`Bearer ${AUTH_ANSWER.authentication}`, 'Bearer bp-token']);
  });
});
