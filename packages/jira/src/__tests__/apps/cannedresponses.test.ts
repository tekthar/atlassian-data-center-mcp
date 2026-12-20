import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { CANNED_RESPONSES_CATALOG } from '../../apps/cannedresponses/catalog.js';
import { probeCannedResponses } from '../../apps/cannedresponses/client.js';
import { registerCannedResponsesReadTools } from '../../apps/cannedresponses/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  query?: Record<string, unknown>;
}

const BASE = '/comment-templates/1.0';
const LICENSE = `GET ${BASE}/license`;
const TEMPLATES = `GET ${BASE}/templates`;
const UNRENDERED = `GET ${BASE}/template/unrendered`;
const MY_PERMISSIONS = 'GET /api/2/mypermissions';

const calls = (route: string) => mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);
const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

/*
 * The caller may browse SUP and HR, where the app is switched off for them. They administer ADM without Browse
 * projects, and Jira answers 404 for SEC.
 */
const permissions = (options: RequestOptions) => {
  const key = String(options.query?.projectKey);
  if (!['SUP', 'HR', 'ADM'].includes(key)) throw apiError(404);
  return { permissions: { BROWSE_PROJECTS: { key: 'BROWSE_PROJECTS', havePermission: key !== 'ADM' } } };
};

const entry = (id: unknown, name: string, type: string, scopeId: string) => ({ id, name, type, scopeId, scopeName: type });
const MINE = [entry(4, 'Thanks', 'USER', 'USER'), entry(0, 'Hi', 'USER', 'USER')];
const GLOBAL = entry(7, 'Outage notice', 'GENERAL', 'GENERAL');
const IN_SUP = [
  ...MINE, GLOBAL, entry(12, 'Refund approved', 'PROJECT', 'PROJECT:SUP'),
  entry(13, 'Ops escalation', 'PROJECT', 'PROJECT:OPS'), entry('x', 'Broken', 'PROJECT', 'PROJECT:SUP'),
  entry(14, 'Odd', 'GROUP', 'GROUP'),
];
const templates = (options: RequestOptions) => {
  if (options.query?.projectKey === 'SUP') return { templates: IN_SUP, shouldUserSeePlugin: true, projectKey: 'SUP' };
  if (options.query?.projectKey === 'HR') return { templates: MINE, shouldUserSeePlugin: false, projectKey: 'HR' };
  return { templates: [...MINE, GLOBAL], shouldUserSeePlugin: true };
};
const TEXT: Record<string, unknown> = {
  'USER:4': { name: 'Thanks', content: 'Thanks $reporterFirstName$,\n\n$cursorPosition$', unresolvedMacros: false },
  'GENERAL:7': { name: 'Outage notice', content: 'h3. Outage\n* We are on it, $reporterName$.', unresolvedMacros: false },
  'PROJECT:SUP:12': { name: 'Refund approved', content: '<p>Your refund for <b>$issueKey$</b> is approved.</p>' },
};
const unrendered = (options: RequestOptions) => {
  const text = TEXT[String(options.query?.template)];
  if (!text) throw apiError(500);
  return text;
};
const ROUTES = { [MY_PERMISSIONS]: permissions, [TEMPLATES]: templates, [UNRENDERED]: unrendered };

function setup() {
  const recorder = createRecordingRegistrar();
  registerCannedResponsesReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

describe('Canned Responses tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(CANNED_RESPONSES_CATALOG.tools).sort());
    expect(Object.values(CANNED_RESPONSES_CATALOG.tools).every((tool) => tool.access === 'read')).toBe(true);
    expect(CANNED_RESPONSES_CATALOG.toolsets.cannedresponses_templates.default).toBe(false);
  });

  it('detects the app by its licence check, which reads no template', async () => {
    routeRequests({ [LICENSE]: { valid: true } });
    await expect(probeCannedResponses(1000)).resolves.toEqual({ valid: true });

    routeRequests({ [LICENSE]: apiError(404) });
    await expect(probeCannedResponses(1000)).rejects.toMatchObject({ status: 404 });
  });

  it('lists only the caller\'s own templates without a project, leaving the global ones to a project', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('cannedresponses_listTemplates', {});

    expect(data).toEqual({
      total: 2, startAt: 0,
      templates: [{ template: 'USER:4', name: 'Thanks', scope: 'personal' }, { template: 'USER:0', name: 'Hi', scope: 'personal' }],
    });
    expect(calls(TEMPLATES)[0][1].query).toEqual({});
    expect(calls(MY_PERMISSIONS)).toHaveLength(0);
  });

  it('lists a browsable project\'s templates with the global ones, counting other scopes without naming them', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('cannedresponses_listTemplates', { projectKey: 'sup' });

    expect(data).toEqual({
      project: 'SUP', availableInProject: true, total: 4, startAt: 0, templatesHidden: 3,
      templates: [
        { template: 'USER:4', name: 'Thanks', scope: 'personal' },
        { template: 'USER:0', name: 'Hi', scope: 'personal' },
        { template: 'GENERAL:7', name: 'Outage notice', scope: 'global' },
        { template: 'PROJECT:SUP:12', name: 'Refund approved', scope: 'project SUP' },
      ],
    });
    expect(calls(MY_PERMISSIONS)[0][1].query).toMatchObject({ projectKey: 'SUP' });
    expect(calls(TEMPLATES)[0][1].query).toEqual({ projectKey: 'SUP' });
    expect(JSON.stringify(data)).not.toMatch(/OPS|Ops|Broken|Odd|GROUP/);
  });

  it('keeps the list to templates whose name matches, a page at a time', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('cannedresponses_listTemplates', { projectKey: 'SUP', search: 'O', maxResults: 1, startAt: 1 });

    expect(data.total).toBe(2);
    expect(data.templates.map((template: { template: string }) => template.template)).toEqual(['PROJECT:SUP:12']);
    expect(data.nextStartAt).toBeUndefined();
  });

  it('says when the app offers no templates in a project, listing only the caller\'s own', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('cannedresponses_listTemplates', { projectKey: 'HR' });

    expect(data).toMatchObject({ project: 'HR', availableInProject: false, total: 2 });
  });

  it('asks the app nothing for a project the caller may not browse, even one they administer', async () => {
    routeRequests(ROUTES);

    for (const projectKey of ['ADM', 'SEC']) {
      expect((await setup().callJson('cannedresponses_listTemplates', { projectKey })).error)
        .toContain(`Project ${projectKey} was not found, or you may not browse it.`);
      expect((await setup().callJson('cannedresponses_getTemplate', { template: `PROJECT:${projectKey}:5` })).error)
        .toContain(`Project ${projectKey} was not found, or you may not browse it.`);
    }
    expect(calls(TEMPLATES)).toHaveLength(0);
    expect(calls(UNRENDERED)).toHaveLength(0);
  });

  it('reads one of the caller\'s own templates unfilled, its macros as written', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('cannedresponses_getTemplate', { template: 'USER:4' });

    expect(data).toEqual({ template: 'USER:4', name: 'Thanks', scope: 'personal', text: 'Thanks $reporterFirstName$,\n\n$cursorPosition$' });
    expect(calls(UNRENDERED)[0][1].query).toEqual({ template: 'USER:4' });
    expect(calls(MY_PERMISSIONS)).toHaveLength(0);
  });

  it('reads a project\'s template in its own project, its HTML as plain text', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('cannedresponses_getTemplate', { template: 'PROJECT:SUP:12' });

    expect(data).toEqual({
      template: 'PROJECT:SUP:12', name: 'Refund approved', scope: 'project SUP', project: 'SUP',
      text: 'Your refund for $issueKey$ is approved.',
    });
    expect(calls(UNRENDERED)[0][1].query).toEqual({ template: 'PROJECT:SUP:12', projectKey: 'SUP' });
  });

  it('reads a global template only in a project', async () => {
    routeRequests(ROUTES);

    expect((await setup().callJson('cannedresponses_getTemplate', { template: 'GENERAL:7' })).error)
      .toContain('A global template is offered only in a project');
    expect(calls(TEMPLATES)).toHaveLength(0);

    const { data } = await setup().callJson('cannedresponses_getTemplate', { template: 'GENERAL:7', projectKey: 'sup' });
    expect(data).toMatchObject({ scope: 'global', project: 'SUP', text: 'h3. Outage\n* We are on it, $reporterName$.' });
  });

  it('refuses a project\'s template asked for in another project', async () => {
    routeRequests(ROUTES);

    expect((await setup().callJson('cannedresponses_getTemplate', { template: 'PROJECT:SUP:12', projectKey: 'HR' })).error)
      .toContain('Template PROJECT:SUP:12 is kept to project SUP');
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('reads no template the app does not list for the caller, whatever scope it is asked under', async () => {
    routeRequests(ROUTES);

    for (const args of [{ template: 'USER:13' }, { template: 'USER:7' }, { template: 'PROJECT:SUP:13' }, { template: 'GENERAL:12', projectKey: 'HR' }]) {
      expect((await setup().callJson('cannedresponses_getTemplate', args)).error).toContain('was not found, or it isn\'t offered to you');
    }
    expect(calls(UNRENDERED)).toHaveLength(0);
  });

  it('accepts only a template named as the list names it', async () => {
    routeRequests(ROUTES);

    for (const template of ['USER', 'PROJECT:SUP', 'PROJECT:sup:12', 'USER:4/../7', 'GROUP:4', 'USER:-1']) {
      await expect(setup().call('cannedresponses_getTemplate', { template })).rejects.toThrow();
    }
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('explains a refusal from the app', async () => {
    routeRequests({ ...ROUTES, [TEMPLATES]: apiError(403) });

    expect((await setup().callJson('cannedresponses_listTemplates', {})).error)
      .toContain('Canned Responses refused this (403)');
  });
});
