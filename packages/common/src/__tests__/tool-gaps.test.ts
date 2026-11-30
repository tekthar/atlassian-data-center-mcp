import { forPublicIssue, issueFormUrl, MAX_ISSUE_URL_LENGTH, titleFrom } from '../gap-report.js';
import { registerSecret } from '../redact.js';
import { draftGapIssue, enabledPlugins, findAppGaps, resolveApp, type KnownApp } from '../tool-gaps.js';

const fields = (url: string) => Object.fromEntries(new URL(url).searchParams);

const plugin = (key: string, name: string, vendor: string, extra: Record<string, unknown> = {}) =>
  ({ key, name, version: '1.2.3', vendor: { name: vendor }, enabled: true, userInstalled: true, ...extra });

const PLUGIN_LIST = {
  plugins: [
    plugin('com.xpandit.plugins.xray', 'Xray', 'Xpand IT'),
    plugin('com.alphaserve.powerbi-connector-jira', 'Power BI Connector for Jira', 'Alphaserve'),
    plugin('softwareplant.bigtemplate', 'BigTemplate', 'Appfire', { enabled: false }),
    plugin('com.atlassian.servicedesk', 'Jira Service Management', 'Atlassian'),
    plugin('tac.jira software.languages.de_DE', 'German Language Pack', 'Atlassian Community'),
    plugin('com.riadalabs.jira.plugins.insight', 'Assets Plugin', 'Atlassian'),
    plugin('com.example.bundled', 'Bundled helper', 'Example', { userInstalled: false }),
  ],
};

const KNOWN: KnownApp[] = [
  { id: 'xray', name: 'Xray', pluginKeys: ['com.xpandit.plugins.xray'] },
  { id: 'structure', name: 'Structure', pluginKeys: ['com.almworks.jira.structure'] },
  { id: 'gantt', name: 'Gantt Charts for Structure', pluginKeys: ['com.almworks.structure.gantt'] },
  { id: 'assets', name: 'Assets', pluginKeys: ['com.riadalabs.jira.plugins.insight'] },
];

const CONTEXT = { product: 'Jira', productVersion: '11.3.13', server: 'mcp-jira-dc' as const, tool: 'jira_reportToolGap' };

describe('issue form links', () => {
  it('fills the form fields from the query string and leaves out empty ones', () => {
    const url = issueFormUrl('feature_request.yml', { title: 'Sprint goals', problem: 'List goals & dates', today: ' ', proposal: undefined });

    expect(url.startsWith('https://github.com/tekthar/atlassian-data-center-mcp/issues/new?')).toBe(true);
    expect(fields(url)).toEqual({ template: 'feature_request.yml', title: 'Sprint goals', problem: 'List goals & dates' });
    expect(url).toContain('List%20goals%20%26%20dates');
  });

  it('shortens the longest field until the link fits', () => {
    const url = issueFormUrl('feature_request.yml', { title: 'Long', problem: 'é'.repeat(5000), today: 'short' }, 2000);

    expect(url.length).toBeLessThanOrEqual(2000);
    expect(fields(url).problem.endsWith('…')).toBe(true);
    expect(fields(url)).toMatchObject({ title: 'Long', today: 'short' });
    expect(MAX_ISSUE_URL_LENGTH).toBe(8000);
  });

  it('masks the instance address, emails and registered secrets', () => {
    registerSecret('s3cret-token-value');
    const text = 'Opened https://jira.example.com:8443/browse/X-1 on jira.example.com:8443 for ann@example.com with s3cret-token-value';

    expect(forPublicIssue(text, 'https://jira.example.com:8443/rest')).toBe('Opened <instance> on <instance> for <email> with [REDACTED]');
  });

  it('makes a title from the first line, cut at a word', () => {
    expect(titleFrom('Short task\nmore')).toBe('Short task');
    expect(titleFrom('word '.repeat(30), 30)).toBe('word word word word word…');
  });

  it('masks addresses in linear time, however many + or dots the text has', () => {
    const noise = '+'.repeat(50_000) + '.'.repeat(50_000);
    const started = Date.now();

    expect(forPublicIssue(`${noise} mail a.b+c@example.co.uk`)).toBe(`${noise} mail <email>`);
    expect(Date.now() - started).toBeLessThan(1000);
  });
});

describe('installed apps', () => {
  it('reads the enabled plugins from the plugin manager list', () => {
    expect(enabledPlugins(PLUGIN_LIST).map((found) => found.key)).not.toContain('softwareplant.bigtemplate');
    expect(enabledPlugins({})).toEqual([]);
  });

  it('splits installed apps into supported and unsupported, leaving out Atlassian and bundled plugins', () => {
    const gaps = findAppGaps(PLUGIN_LIST, { ...CONTEXT, known: KNOWN, offered: ['xray'] });

    expect(gaps.supported).toEqual([
      { app: 'Xray', id: 'xray', version: '1.2.3', toolsOffered: true },
      { app: 'Assets', id: 'assets', version: '1.2.3', toolsOffered: false },
    ]);
    expect(gaps.unsupported).toHaveLength(1);
    expect(gaps.unsupported[0]).toMatchObject({
      app: 'Power BI Connector for Jira',
      vendor: 'Alphaserve',
      marketplace: 'https://marketplace.atlassian.com/plugins/com.alphaserve.powerbi-connector-jira',
    });
    expect(fields(gaps.unsupported[0].requestUrl)).toEqual({
      template: 'app_support.yml',
      title: 'Support for Power BI Connector for Jira',
      kind: "Support for an app that isn't supported yet",
      app: 'Power BI Connector for Jira, https://marketplace.atlassian.com/plugins/com.alphaserve.powerbi-connector-jira',
      versions: 'Power BI Connector for Jira 1.2.3 on Jira Data Center 11.3.13',
    });
  });

  it('resolves an app by id or name, preferring the closest name and the apps it knows', () => {
    const plugins = enabledPlugins(PLUGIN_LIST);

    expect(resolveApp('xray', KNOWN, plugins)).toEqual({
      name: 'Xray', version: '1.2.3', supported: true, marketplace: 'https://marketplace.atlassian.com/plugins/com.xpandit.plugins.xray',
    });
    expect(resolveApp('Gantt Charts for Structure', KNOWN)?.name).toBe('Gantt Charts for Structure');
    expect(resolveApp('structure', KNOWN)?.name).toBe('Structure');
    expect(resolveApp('power bi', KNOWN, plugins)).toMatchObject({ name: 'Power BI Connector for Jira', supported: false });
    expect(resolveApp('Nothing Installed', KNOWN, plugins)).toBeUndefined();
    expect(resolveApp(' ', KNOWN, plugins)).toBeUndefined();
  });
});

describe('gap issues', () => {
  it('drafts a feature request for a task outside any app', () => {
    const issue = draftGapIssue({ task: 'List the sprint goals of a board', tried: 'jira_searchTools found nothing' }, CONTEXT);

    expect(issue).toMatchObject({ form: 'Feature request', title: 'List the sprint goals of a board' });
    expect(fields(issue.url)).toEqual({
      template: 'feature_request.yml',
      title: 'List the sprint goals of a board',
      server: 'mcp-jira-dc',
      problem: 'List the sprint goals of a board',
      today: 'jira_searchTools found nothing\n\nDrafted by an agent with jira_reportToolGap.',
    });
  });

  it('drafts an app support request for a supported app missing a task, with its versions', () => {
    const app = resolveApp('xray', KNOWN, enabledPlugins(PLUGIN_LIST));
    const report = { task: 'Import Cucumber results', app: 'xray', proposal: 'POST /rest/raven/1.0/import/execution/cucumber' };
    const issue = draftGapIssue(report, { ...CONTEXT, app });

    expect(issue.title).toBe('Xray: Import Cucumber results');
    expect(fields(issue.url)).toMatchObject({
      kind: 'A supported app is missing a task I need',
      app: 'Xray, https://marketplace.atlassian.com/plugins/com.xpandit.plugins.xray',
      versions: 'Xray 1.2.3 on Jira Data Center 11.3.13',
      tasks: 'Import Cucumber results\n\nIdea: POST /rest/raven/1.0/import/execution/cucumber\n\nDrafted by an agent with jira_reportToolGap.',
    });
  });

  it('asks for an app it cannot find by the name given, with the versions left for the user', () => {
    const issue = draftGapIssue({ task: 'Read a canvas', app: 'Canvas Boards' }, { ...CONTEXT, productVersion: undefined });

    expect(issue).toMatchObject({ form: 'Jira app support', title: 'Support for Canvas Boards' });
    expect(fields(issue.url)).toMatchObject({
      kind: "Support for an app that isn't supported yet",
      app: 'Canvas Boards',
      versions: 'Canvas Boards (version unknown) on Jira Data Center (version unknown)',
    });
  });

  it('masks the instance address in what the agent wrote', () => {
    const report = { task: 'Read https://jira.example.com/secure/Dashboard.jspa gadgets' };
    const issue = draftGapIssue(report, { ...CONTEXT, instanceUrl: 'https://jira.example.com/rest' });

    expect(fields(issue.url).problem).toBe('Read <instance> gadgets');
  });
});
