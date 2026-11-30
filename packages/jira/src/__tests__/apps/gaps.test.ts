import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { GAPS_CATALOG, GAPS_TOOL, registerGapTools } from '../../apps/gaps.js';
import { JIRA_APPS } from '../../apps/index.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
}

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return route;
  });
}

const refusal = (status: number) => Object.assign(new Error('Unauthorized'), { status, statusText: 'Unauthorized', body: {} });

const plugin = (key: string, name: string, vendor: string, version = '1.0.0') =>
  ({ key, name, version, vendor: { name: vendor }, enabled: true, userInstalled: true });

const PLUGINS = {
  plugins: [
    plugin('plugin.tts', 'Time to SLA', 'Appfire', '12.1.0'),
    plugin('com.kanoah.test-manager', 'Zephyr', 'SmartBear', '12.12.1-jira11'),
    plugin('com.alphaserve.powerbi-connector-jira', 'Power BI Connector for Jira', 'Tempo Software', '9.6.8-jira11'),
    plugin('com.atlassian.servicedesk', 'Jira Service Management', 'Atlassian'),
  ],
};

const SERVER_INFO = { version: '11.3.13', baseUrl: 'https://jira.example.com' };

const fields = (url: string) => Object.fromEntries(new URL(url).searchParams);

function setup(offered: string[] = ['timetosla']) {
  const recorder = createRecordingRegistrar();
  registerGapTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 }, { known: JIRA_APPS, offered });
  return recorder;
}

describe('gap tools', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  it('registers both tools as reads in a toolset off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(GAPS_CATALOG.tools).sort());
    expect(GAPS_CATALOG.toolsets.jira_gaps.default).toBe(false);
    expect(GAPS_CATALOG.tools[GAPS_TOOL]).toEqual({ toolset: 'jira_gaps', access: 'read' });
    expect(GAPS_CATALOG.tools.jira_findAppGaps).toEqual({ toolset: 'jira_gaps', access: 'read' });
  });

  it('knows every app by its plugin keys', () => {
    for (const app of JIRA_APPS) expect(app.pluginKeys.length).toBeGreaterThan(0);
    expect(new Set(JIRA_APPS.flatMap((app) => app.pluginKeys)).size).toBe(JIRA_APPS.flatMap((app) => app.pluginKeys).length);
  });

  it('drafts a feature request without reading the plugin manager when no app is named', async () => {
    routeRequests({ 'GET /api/2/serverInfo': SERVER_INFO });

    const { data } = await setup().callJson(GAPS_TOOL, {
      task: 'List the sprint goals of a board', tried: 'Nothing in jira_searchTools for "sprint goal" on https://jira.example.com/browse/X-1',
    });

    expect(mockedRequest.mock.calls.map((call) => (call[1] as RequestOptions).url)).toEqual(['/api/2/serverInfo']);
    expect(data).toMatchObject({ form: 'Feature request', title: 'List the sprint goals of a board', jiraVersion: '11.3.13' });
    expect(data.next).toContain('Nothing has been sent');
    expect(fields(data.issueUrl)).toMatchObject({
      template: 'feature_request.yml',
      server: 'mcp-jira-dc',
      today: 'Nothing in jira_searchTools for "sprint goal" on <instance>\n\nDrafted by an agent with jira_reportToolGap.',
    });
  });

  it('names a supported app and its installed version when the plugin manager answers', async () => {
    routeRequests({ 'GET /api/2/serverInfo': SERVER_INFO, 'GET /plugins/1.0/': PLUGINS });

    const { data } = await setup().callJson(GAPS_TOOL, { task: 'Reset an SLA on an issue', app: 'time to sla' });

    expect(data.app).toEqual({ name: 'Time to SLA', version: '12.1.0', supported: true, marketplace: 'https://marketplace.atlassian.com/plugins/plugin.tts' });
    expect(fields(data.issueUrl)).toMatchObject({
      template: 'app_support.yml',
      title: 'Time to SLA: Reset an SLA on an issue',
      kind: 'A supported app is missing a task I need',
      versions: 'Time to SLA 12.1.0 on Jira Data Center 11.3.13',
    });
  });

  it('asks the plugin manager for its own media type and reads the text it answers', async () => {
    routeRequests({ 'GET /api/2/serverInfo': SERVER_INFO, 'GET /plugins/1.0/': JSON.stringify(PLUGINS) });

    const { data } = await setup().callJson(GAPS_TOOL, { task: 'Refresh a Power BI dataset', app: 'power bi' });
    const pluginRequest = mockedRequest.mock.calls.map((call) => call[1]).find((options) => options.url === '/plugins/1.0/');

    expect(pluginRequest.headers).toEqual({ Accept: 'application/vnd.atl.plugins.installed+json' });
    expect(data.app).toMatchObject({ name: 'Power BI Connector for Jira', version: '9.6.8-jira11', supported: false });
    expect(data.title).toBe('Support for Power BI Connector for Jira');
  });

  it('still drafts the issue for a user the plugin manager refuses, with the app version left unknown', async () => {
    routeRequests({ 'GET /api/2/serverInfo': SERVER_INFO, 'GET /plugins/1.0/': refusal(401) });

    const { data } = await setup().callJson(GAPS_TOOL, { task: 'Export a dashboard to Power BI', app: 'Power BI Connector' });

    expect(data.app).toBeUndefined();
    expect(fields(data.issueUrl)).toMatchObject({
      title: 'Support for Power BI Connector',
      kind: "Support for an app that isn't supported yet",
      versions: 'Power BI Connector (version unknown) on Jira Data Center 11.3.13',
    });
  });

  it('lists the installed apps with and without tools, with a request link for each without', async () => {
    routeRequests({ 'GET /api/2/serverInfo': SERVER_INFO, 'GET /plugins/1.0/': PLUGINS });

    const { data } = await setup(['timetosla']).callJson('jira_findAppGaps');

    expect(data.jiraVersion).toBe('11.3.13');
    expect(data.supported).toEqual([
      { app: 'Zephyr', id: 'zephyr', version: '12.12.1-jira11', toolsOffered: false },
      { app: 'Time to SLA', id: 'timetosla', version: '12.1.0', toolsOffered: true },
    ]);
    expect(data.unsupported.map((app: { app: string }) => app.app)).toEqual(['Power BI Connector for Jira']);
    expect(fields(data.unsupported[0].requestUrl).versions).toBe('Power BI Connector for Jira 9.6.8-jira11 on Jira Data Center 11.3.13');
  });

  it('says only administrators may list the installed apps when the plugin manager refuses', async () => {
    routeRequests({ 'GET /api/2/serverInfo': SERVER_INFO, 'GET /plugins/1.0/': refusal(403) });

    const result = await setup().call('jira_findAppGaps');

    expect(result.isError).toBe(true);
    expect(JSON.parse((result.content[0] as { text: string }).text).error).toContain('Only a Jira administrator may list the installed apps');
  });
});
