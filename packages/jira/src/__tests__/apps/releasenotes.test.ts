import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { RELEASE_NOTES_CATALOG } from '../../apps/releasenotes/catalog.js';
import { probeReleaseNotes } from '../../apps/releasenotes/client.js';
import {
  LOGS, PRIVATE_DATA, PROBE, RULE, RULES, RULE_ROW, SEARCH, TEMPLATE, TEMPLATES, apiError, calls, mockedRequest, page,
  routeRequests, setup,
} from './releasenotes-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const REFUSAL = apiError(400, { errorMessages: ['You are not authorized to access this action. Please login or '
  + 'contact administrator. Check <a href="https://example.com">this article</a>.'] });

describe('Automated Release Notes tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default, for everyone', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(RELEASE_NOTES_CATALOG.tools).sort());
    expect(Object.values(RELEASE_NOTES_CATALOG.tools).every((tool) => tool.access === 'read')).toBe(true);
    expect(Object.values(RELEASE_NOTES_CATALOG.tools).every((tool) => !tool.anyOfPermissions)).toBe(true);
    expect(RELEASE_NOTES_CATALOG.toolsets.releasenotes_rules.default).toBe(false);
  });

  it('detects the app by a 405 to GET on a POST route, and a 404 as not installed', async () => {
    routeRequests({ [PROBE]: apiError(405) });
    await expect(probeReleaseNotes(1000)).resolves.toBeUndefined();

    routeRequests({ [PROBE]: apiError(404) });
    await expect(probeReleaseNotes(1000)).rejects.toMatchObject({ status: 404 });
  });

  it('lists a project\'s rules with the project\'s id, keeping only that project\'s, by display name', async () => {
    const elsewhere = { ...RULE_ROW, id: 6, projectId: 10001, name: 'Another project' };
    routeRequests({ [RULES]: page([RULE_ROW, elsewhere], 2) });

    const { data } = await setup().callJson('releasenotes_listRules', { projectKey: 'web' });

    expect(data).toEqual({
      projectKey: 'WEB', page: 1, pages: 1, total: 2, rulesHidden: 1,
      rules: [{
        id: 5, name: 'Release notes on release', enabled: true, trigger: 'release', actions: 4,
        actionTypes: ['email', 'confluence', 'postToEndpoint', 'slack'], lastRun: '20/Dec/26 10:15 AM',
        lastChanged: '18/Dec/26 4:02 PM', changedBy: 'Jane Doe',
      }],
    });
    expect(calls(RULES)[0][1].query)
      .toEqual({ projectId: '10000', pageNumber: 0, pageSize: 25, isCrossProject: false });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('sends the filters and page asked for', async () => {
    routeRequests({ [RULES]: page([]) });

    await setup().callJson('releasenotes_listRules', {
      projectKey: 'WEB', name: 'notes', trigger: 'sprintCompleted', enabled: false, page: 3, limit: 10,
    });

    expect(calls(RULES)[0][1].query).toEqual({
      projectId: '10000', pageNumber: 2, pageSize: 10, isCrossProject: false, name: 'notes', triggerIds: '7',
      enableIds: 'false',
    });
  });

  it('reads a rule\'s schedule and actions without addresses, endpoints, tokens or channel ids', async () => {
    routeRequests({ [RULE]: RULE_ROW });

    const { data } = await setup().callJson('releasenotes_getRule', { projectKey: 'WEB', ruleId: 5 });

    expect(data).toMatchObject({
      projectKey: 'WEB', id: 5, trigger: 'release', versionPattern: '^v\\d+', timezone: 'Europe/Istanbul',
      runsAs: 'Ravi Patel', notifyOnRun: 'onFailure', notifies: ['Jane Doe'], notifiesNotShown: 1,
    });
    expect(data.actions).toEqual([
      { id: 41, name: 'Mail the release notes', type: 'email', order: 1, template: 'Customer email',
        attachments: ['PDF notes'], sendsTo: { people: 2, groups: ['release-managers'], projectRoles: ['Developers'],
          watchers: true, externalAddresses: 2, bcc: true } },
      { id: 42, name: 'Publish to Confluence', type: 'confluence', order: 2, template: 'Release page',
        publishesTo: { confluence: 'Docs wiki', space: 'DOCS', pageAction: 'createOrUpdate' } },
      { id: 43, name: 'Notify the deploy bot', type: 'postToEndpoint', order: 3, template: 'JSON payload' },
      { id: 44, name: 'Tell the team', type: 'slack', order: 4, template: 'Slack summary',
        publishesTo: { slack: 'Engineering workspace' } },
    ]);
    expect(calls(RULE)[0][1]).toMatchObject({ path: { ruleId: 5 }, query: { projectId: '10000' } });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
    expect(JSON.stringify(data)).not.toContain('Hidden Person');
  });

  it('refuses a rule that belongs to another project or to the cross-project view', async () => {
    const tools = setup();
    for (const answer of [{ ...RULE_ROW, projectId: 10001 }, { ...RULE_ROW, crossProject: true }]) {
      routeRequests({ [RULE]: answer });
      const result = await tools.call('releasenotes_getRule', { projectKey: 'WEB', ruleId: 5 });
      expect(result.isError).toBe(true);
      expect(JSON.stringify(result.content)).toContain('No rule 5 belongs to WEB.');
    }
  });

  it('refuses a project the caller may not browse before asking the app', async () => {
    routeRequests({});

    const result = await setup().call('releasenotes_listRules', { projectKey: 'SEC' });

    expect(result.isError).toBe(true);
    expect(JSON.stringify(result.content)).toContain('Project SEC was not found, or you may not browse it.');
    expect(calls(RULES)).toHaveLength(0);
  });

  it('explains the app\'s refusal to someone without its project permission', async () => {
    routeRequests({ [TEMPLATES]: REFUSAL });

    const { error } = await setup().callJson('releasenotes_listTemplates', { projectKey: 'WEB' });

    expect(error).toBe('Automated Release Notes refused this (400): it answers only people who may browse the '
      + 'project and hold its "Manage Automated release notes and reports" project permission or Administer Projects '
      + 'there, in a project the app is turned on for.');
  });

  it('lists the templates a project can use: its own, global and cross-project ones', async () => {
    const template = (id: number, level: number, projectId: number, fields: Record<string, unknown> = {}) => ({
      id, level, projectId, name: `Template ${id}`, type: 1, body: '<p>secret body</p>', usedInCount: 2,
      lastModifiedBy: 'JIRAUSER11', modified: '01/Dec/26 9:00 AM', ...fields,
    });
    routeRequests({ [TEMPLATES]: page([template(1, 1, 10000), template(2, 2, 0, { type: 4 }),
      template(3, 3, 0, { type: 3 }), template(4, 1, 10001)]) });

    const { data } = await setup().callJson('releasenotes_listTemplates', { projectKey: 'WEB', type: 'email' });

    expect(data.templates).toEqual([
      { id: 1, name: 'Template 1', type: 'email', level: 'project', usedInActions: 2,
        lastChanged: '01/Dec/26 9:00 AM', changedBy: 'Ravi Patel' },
      expect.objectContaining({ id: 2, type: 'markdown', level: 'global' }),
      expect.objectContaining({ id: 3, type: 'confluence', level: 'crossProject' }),
    ]);
    expect(data.templatesHidden).toBe(1);
    expect(calls(TEMPLATES)[0][1].query).toMatchObject({ projectId: '10000', types: '1', isCrossProject: false });
    expect(JSON.stringify(data)).not.toContain('secret body');
  });

  it('reads a template\'s subject and body as text, with mail addresses replaced and a long body cut', async () => {
    const body = `<h1>Release \${version.name}</h1><p>Questions? Write to releases@example.com.</p>${'x'.repeat(9000)}`;
    routeRequests({ [TEMPLATE]: { id: 7, level: 1, projectId: 10000, name: 'Customer email', type: 1,
      subject: 'Release ${version.name} is out', body, useIfJql: true, lastModifiedBy: 'JIRAUSER10' } });

    const { data } = await setup().callJson('releasenotes_getTemplate', { projectKey: 'WEB', templateId: 7 });

    expect(data).toMatchObject({ projectKey: 'WEB', id: 7, type: 'email', level: 'project', changedBy: 'Jane Doe',
      subject: 'Release ${version.name} is out', usesIfJql: true, bodyCut: true });
    expect(data.body).toMatch(/^Release \$\{version\.name\}\s+Questions\? Write to an email address\./);
    expect(data.body.length).toBeLessThanOrEqual(8001);
    expect(calls(TEMPLATE)[0][1]).toMatchObject({ path: { templateId: 7 }, query: { projectId: '10000' } });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('reads the runs newest first, naming a highlighted issue only when Jira shows it', async () => {
    const run = (id: number, fields: Record<string, unknown>) => ({
      id, projectId: 10000, ruleId: 5, rule: 'Release notes on release', actionName: 'Mail the release notes',
      triggerType: 2, template: 'Customer email', version: 'v2.4', triggeredBy: 'Jane Doe', status: 'SUCCESS',
      displayDate: '20/Dec/26 10:15 AM', confUrl: 'https://wiki.example.com/x', slackUrl: 'https://hooks.slack.com/x',
      actions: { showActions: true, emailLink: true, pdfLink: true, confLink: false }, ...fields,
    });
    routeRequests({ [LOGS]: page([
      run(91, { spotlightIssue: 'WEB-1' }),
      run(90, { status: 'FAILURE', statusMessage: 'Mail to cto@example.com bounced', spotlightIssue: 'SEC-4',
        triggeredBy: 'JIRAUSER77' }),
      run(89, { projectId: 10001 }),
    ]) });

    const { data } = await setup().callJson('releasenotes_listExecutions', { projectKey: 'WEB', status: 'FAILURE' });

    expect(data.runs).toEqual([
      expect.objectContaining({ id: 91, status: 'SUCCESS', startedBy: 'Jane Doe', outputs: ['email', 'pdf'],
        spotlightIssue: 'WEB-1', trigger: 'release', versions: 'v2.4', when: '20/Dec/26 10:15 AM' }),
      expect.objectContaining({ id: 90, status: 'FAILURE', message: 'Mail to an email address bounced',
        spotlightIssueHidden: true }),
    ]);
    expect(data.runs[1]).not.toHaveProperty('startedBy');
    expect(data.runsHidden).toBe(1);
    expect(calls(LOGS)[0][1].query).toEqual({ projectId: '10000', pageNumber: 0, pageSize: 25, isCrossProject: false,
      sortBy: 'id', sortDirection: 'DESC', actions: 'FAILURE' });
    expect(calls(SEARCH)[0][1].body).toMatchObject({ jql: 'key in (WEB-1, SEC-4)' });
    expect(JSON.stringify(data)).not.toMatch(/SEC-4|wiki\.example|hooks\.slack|@|JIRAUSER/);
  });

  it('only ever sends GET requests to the app, and never asks it to run a rule or build a file', async () => {
    routeRequests({ [RULES]: page([RULE_ROW]), [RULE]: RULE_ROW, [TEMPLATES]: page([]), [LOGS]: page([]) });
    const tools = setup();

    await tools.callJson('releasenotes_listRules', { projectKey: 'WEB' });
    await tools.callJson('releasenotes_getRule', { projectKey: 'WEB', ruleId: 5 });
    await tools.callJson('releasenotes_listTemplates', { projectKey: 'WEB' });
    await tools.callJson('releasenotes_listExecutions', { projectKey: 'WEB' });

    const appCalls = mockedRequest.mock.calls.map((call) => call[1])
      .filter((options) => options.url.startsWith('/arn'));
    expect(appCalls.every((options) => options.method === 'GET')).toBe(true);
    expect(appCalls.some((options) => /execute|file|preview|api-token/.test(options.url))).toBe(false);
  });
});
