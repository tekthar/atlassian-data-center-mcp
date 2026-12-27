import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { PROJECT_CONFIGURATOR_CATALOG as CATALOG } from '../../apps/projectconfigurator/catalog.js';
import { probeProjectConfigurator } from '../../apps/projectconfigurator/client.js';
import { registerProjectConfiguratorReadTools } from '../../apps/projectconfigurator/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

/*
 * Jira lists projects WEB and OPS to the caller, not SEC, and knows jdoe as Jane Doe but not ghost. Server paths,
 * usernames and the attachments folder appear only in the app's answers, never in the tools'.
 */
interface RequestOptions {
  method: string; url: string; path?: Record<string, unknown>; query?: Record<string, unknown>;
}

const mockedRequest = request as jest.Mock;
const BASE = '/projectconfigurator/1.0';
const PROBE = `GET ${BASE}/history-log/total/1`;
const TOTAL = `GET ${BASE}/history-log/total/{rowsPerPage}`;
const HISTORY = `GET ${BASE}/history-log/{page}/{rowsPerPage}`;
const EXPORTS = `GET ${BASE}/setting/export`;
const IMPORTS = `GET ${BASE}/setting/import`;
const PROJECTS = 'GET /api/2/project';
const USER = 'GET /api/2/user';
const PRIVATE_DATA = /\/var\/atlassian|jdoe|ghost|C:\\\\|\/mnt\/imports|SEC/;

const apiError = (status: number) => Object.assign(new Error(String(status)), { status });
const user = (options: RequestOptions) => {
  if (options.query?.username === 'jdoe') return { name: 'jdoe', displayName: 'Jane Doe' };
  throw apiError(404);
};

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

const calls = (route: string) =>
  mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);

const RUNS = [
  {
    id: 12, taskUuid: '5b1c2d3e-0000-4000-8000-000000000012', date: '27/12/2026 09:41:05', user: 'jdoe',
    event: 'Configuration Import', result: 'Import completed with warnings', resources: [
      { id: 40, displayName: 'Summary', path: '/var/atlassian/jira/projectconfigurator/IMPORT/summary.txt',
        type: 'SUMMARY', fileName: null, content: null },
      { id: 41, displayName: 'Import trace', path: '/var/atlassian/jira/projectconfigurator/IMPORT/trace.txt',
        type: 'IMPORT_TRACE', fileName: null, content: null },
    ],
  },
  { id: 11, taskUuid: '5b1c2d3e-0000-4000-8000-000000000011', date: '26/12/2026 17:02:59', user: 'ghost',
    event: 'Complete Export', result: 'Export completed', resources: [] },
];

const EXPORT_SETTINGS = [
  { id: 1, name: 'Web &amp; ops nightly', selectedProjectKeys: '[&#34;WEB&#34;,&#34;OPS&#34;,&#34;SEC&#34;]',
    exportScope: 'CONFIG_ONLY', fileName: '/var/atlassian/jira/export/web-ops.xml', filterUnusedCF: 'true',
    attachmentMode: 'NONE', filterCFMode: 'USED', userExportMode: 'ALL', groupExportMode: 'NONE',
    jiraFilterExportMode: 'SHARED', jiraDashboardExportMode: 'NONE', agileBoardsExportMode: 'ALL' },
  { id: 2, name: 'Security only', selectedProjectKeys: 'SEC', exportScope: 'COMPLETE', fileName: 'sec.zip' },
];

const IMPORT_SETTINGS = [
  { id: 7, name: 'Staging &#39;dry&#39; run', importMode: 'MERGE', importUploadType: 'SERVER', isSimulation: 'true',
    attachmentsPath: '/mnt/imports/attachments', createExtraProjects: 'false', smartCFContexts: 'true',
    publishDrafts: 'false', doNotLoadObjects: '', allowDifferentJiraVersionData: 'false' },
];

function setup() {
  const recorder = createRecordingRegistrar();
  registerProjectConfiguratorReadTools(recorder.registrar, {
    instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}

describe('Project Configurator for Jira tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(CATALOG.tools).sort());
    expect(Object.values(CATALOG.tools).every((tool) => tool.access === 'read')).toBe(true);
    expect(CATALOG.toolsets.projectconfigurator_history.default).toBe(false);
  });

  it('offers every tool to system administrators only, as the app answers no one else', () => {
    expect(Object.values(CATALOG.tools).map((tool) => tool.anyOfPermissions))
      .toEqual([['SYSTEM_ADMIN'], ['SYSTEM_ADMIN'], ['SYSTEM_ADMIN']]);
  });

  it('detects the app by its history count, a 403 from its filter, and a 404 as not installed', async () => {
    routeRequests({ [PROBE]: '3.0' });
    await expect(probeProjectConfigurator(1000)).resolves.toBe('3.0');

    routeRequests({ [PROBE]: apiError(403) });
    await expect(probeProjectConfigurator(1000)).resolves.toBeUndefined();

    routeRequests({ [PROBE]: apiError(404) });
    await expect(probeProjectConfigurator(1000)).rejects.toMatchObject({ status: 404 });
  });

  it('reads the history newest first, people named by username, times year first, and no server paths', async () => {
    routeRequests({ [HISTORY]: RUNS, [TOTAL]: '2.0', [USER]: user });

    const { data } = await setup().callJson('projectconfigurator_listHistory', { page: 1, limit: 2 });

    expect(data).toEqual({
      page: 1, pages: 2, runs: [
        { id: 12, taskId: '5b1c2d3e-0000-4000-8000-000000000012', when: '2026-12-27 09:41:05',
          event: 'Configuration Import', result: 'Import completed with warnings', by: 'Jane Doe',
          files: [{ kind: 'Summary', type: 'SUMMARY' }, { kind: 'Import trace', type: 'IMPORT_TRACE' }] },
        { id: 11, taskId: '5b1c2d3e-0000-4000-8000-000000000011', when: '2026-12-26 17:02:59',
          event: 'Complete Export', result: 'Export completed' },
      ],
    });
    expect(calls(HISTORY)[0][1].path).toEqual({ page: 1, rowsPerPage: 2 });
    expect(calls(USER).map((call) => call[1].query)).toEqual([
      expect.objectContaining({ key: undefined, username: 'jdoe' }),
      expect.objectContaining({ key: undefined, username: 'ghost' }),
    ]);
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('pages from page 1, 25 runs a page by default, and still answers without a page count', async () => {
    routeRequests({ [HISTORY]: [], [TOTAL]: apiError(500) });

    const { data } = await setup().callJson('projectconfigurator_listHistory', {});

    expect(data).toEqual({ page: 1, runs: [] });
    expect(calls(HISTORY)[0][1].path).toEqual({ page: 1, rowsPerPage: 25 });
  });

  it('lists export settings as plain text, only the projects Jira lists for you, and file names alone', async () => {
    routeRequests({ [EXPORTS]: EXPORT_SETTINGS, [PROJECTS]: [{ key: 'WEB' }, { key: 'OPS' }] });

    const { data } = await setup().callJson('projectconfigurator_listExportSettings', {});

    expect(data).toEqual({
      total: 2, settings: [
        { id: 1, name: 'Web & ops nightly', projects: ['WEB', 'OPS'], projectsHidden: 1, scope: 'CONFIG_ONLY',
          fileName: 'web-ops.xml', unusedCustomFieldsLeftOut: true, customFieldFilter: 'USED', attachments: 'NONE',
          users: 'ALL', groups: 'NONE', filters: 'SHARED', dashboards: 'NONE', agileBoards: 'ALL' },
        { id: 2, name: 'Security only', projectsHidden: 1, scope: 'COMPLETE', fileName: 'sec.zip' },
      ],
    });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('keeps to the settings whose name contains the text, asking Jira nothing when none match', async () => {
    routeRequests({ [EXPORTS]: EXPORT_SETTINGS, [PROJECTS]: [{ key: 'WEB' }] });
    const tools = setup();

    const some = await tools.callJson('projectconfigurator_listExportSettings', { name: '& OPS' });
    expect(some.data).toMatchObject({ total: 1, settings: [{ id: 1, projects: ['WEB'], projectsHidden: 2 }] });

    mockedRequest.mockClear();
    const none = await tools.callJson('projectconfigurator_listExportSettings', { name: 'weekly' });
    expect(none.data).toEqual({ total: 0, settings: [] });
    expect(calls(PROJECTS)).toHaveLength(0);
  });

  it('lists import settings, saying a server folder is set for attachments without naming it', async () => {
    routeRequests({ [IMPORTS]: IMPORT_SETTINGS });

    const { data } = await setup().callJson('projectconfigurator_listImportSettings', {});

    expect(data).toEqual({
      total: 1, settings: [{
        id: 7, name: 'Staging \'dry\' run', mode: 'MERGE', uploadType: 'SERVER', simulation: true,
        createExtraProjects: false, smartCustomFieldContexts: true, publishDrafts: false,
        allowDifferentJiraVersionData: false, attachmentsFromServerFolder: true,
      }],
    });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('explains a refusal by the app and a missing app', async () => {
    const tools = setup();

    routeRequests({ [IMPORTS]: apiError(403) });
    const refused = await tools.call('projectconfigurator_listImportSettings', {});
    expect(refused.isError).toBe(true);
    expect(JSON.stringify(refused.content)).toContain('system administrators only');

    routeRequests({ [EXPORTS]: apiError(404) });
    const missing = await tools.call('projectconfigurator_listExportSettings', {});
    expect(JSON.stringify(missing.content)).toContain('Check that Project Configurator for Jira is installed');
  });

  it('refuses a page size or page out of range before asking the app', async () => {
    const tools = setup();

    await expect(tools.call('projectconfigurator_listHistory', { limit: 500 })).rejects.toThrow();
    await expect(tools.call('projectconfigurator_listHistory', { page: 0 })).rejects.toThrow();
    await expect(tools.call('projectconfigurator_listExportSettings', { name: '' })).rejects.toThrow();

    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('only ever sends GET requests to the app, never one that saves, deletes, uploads or imports', async () => {
    routeRequests({ [HISTORY]: RUNS, [TOTAL]: 1, [USER]: user, [EXPORTS]: EXPORT_SETTINGS, [IMPORTS]: [],
      [PROJECTS]: [] });
    const tools = setup();

    await tools.callJson('projectconfigurator_listHistory', {});
    await tools.callJson('projectconfigurator_listExportSettings', {});
    await tools.callJson('projectconfigurator_listImportSettings', {});

    const appCalls = mockedRequest.mock.calls.filter((call) => String(call[1].url).startsWith(BASE));
    expect(appCalls.map((call) => `${call[1].method} ${call[1].url}`).sort())
      .toEqual([EXPORTS, TOTAL, HISTORY, IMPORTS].sort());
  });
});
