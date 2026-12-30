import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { TFS4JIRA_CATALOG } from '../../apps/tfs4jira/catalog.js';
import { probeTfs4Jira } from '../../apps/tfs4jira/client.js';
import { authorOf, text } from '../../apps/tfs4jira/shape.js';
import {
  ASSOCIATED, BASE, GIT, NAMED, PANEL_PROJECTS, PRIVATE_DATA, PROJECT, SEARCH, SETTINGS, SETTINGS_ANSWER, TFVC,
  WORK_ITEM, answer, apiError, appCalls, calls, mockedRequest, routeRequests, setup,
} from './tfs4jira-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const TFVC_READ = {
  id: '1201', kind: 'TFVC changeset', date: '2026-01-01T00:00:00.000Z', author: 'Jane Doe',
  comment: 'WEB-1 fix the login form, ask an email address, see SEC-4',
  url: 'http://tfs.example.com:8080/tfs/DefaultCollection/_versionControl/changeset/1201',
  checkinNotes: [{ name: 'Code Reviewer', value: 'Ravi Patel' }, { name: 'Security Reviewer' }],
  fileCount: 2, files: [{ change: 'edited', path: '$/Web/Login.cs' }, { change: 'added', path: '$/Web/LoginTests.cs' }],
  issues: [{ key: 'WEB-1', summary: 'Login fails' }], issuesNotFound: 1,
};

describe('TFS4JIRA tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, with the setup for Jira administrators only', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(TFS4JIRA_CATALOG.tools).sort());
    expect(Object.values(TFS4JIRA_CATALOG.tools).every((tool) => tool.access === 'read')).toBe(true);
    const { tools } = TFS4JIRA_CATALOG;
    expect(tools.tfs4jira_getSynchronizerSetup.anyOfPermissions).toEqual(['ADMINISTER', 'SYSTEM_ADMIN']);
    expect(tools.tfs4jira_getIssueCheckins.anyOfPermissions).toBeUndefined();
    expect(tools.tfs4jira_listProjectCheckins.anyOfPermissions).toBeUndefined();
    expect(TFS4JIRA_CATALOG.toolsets.tfs4jira_checkins.default).toBe(false);
  });

  it('detects the app by its settings route, answered or refused, and a 404 as not installed', async () => {
    routeRequests({ [SETTINGS]: SETTINGS_ANSWER });
    await expect(probeTfs4Jira(1000)).resolves.toBeUndefined();

    routeRequests({ [SETTINGS]: apiError(401) });
    await expect(probeTfs4Jira(1000)).resolves.toBeUndefined();

    routeRequests({ [SETTINGS]: apiError(404) });
    await expect(probeTfs4Jira(1000)).rejects.toMatchObject({ status: 404 });
  });

  it('lists an issue\'s check-ins from its comments and work items, each once, newest first', async () => {
    routeRequests({ [NAMED]: answer(TFVC, GIT), [ASSOCIATED]: answer(TFVC, WORK_ITEM) });

    const { data } = await setup().callJson('tfs4jira_getIssueCheckins', { issueKey: 'web-1' });

    expect(data).toMatchObject({ issueKey: 'WEB-1', summary: 'Login fails', total: 3 });
    const [git, tfvc, workItem] = (data as { checkins: Array<Record<string, unknown>> }).checkins;
    expect(git).toMatchObject({
      id: GIT.id, kind: 'Git commit', author: 'Ravi Patel', foundBy: ['comment'], fileCount: 30, filesNotListed: 10,
      issues: [{ key: 'WEB-1', summary: 'Login fails' }],
    });
    expect(git.url).toBeUndefined();
    expect((git.files as unknown[])).toHaveLength(20);
    expect((git.files as unknown[])[0]).toEqual({ change: 'copied', path: 'src/file0.ts' });
    expect(tfvc).toEqual({ ...TFVC_READ, foundBy: ['comment', 'work item'] });
    expect(workItem).toEqual({
      id: '1150', kind: 'TFVC changeset', date: '2025-12-31T00:00:00.000Z', author: 'Jane Doe',
      comment: 'Refactor the session store', foundBy: ['work item'], fileCount: 0,
    });
    expect(calls(NAMED)[0][1]).toMatchObject({ path: { issueKey: 'WEB-1' }, query: { withsubtasks: 'false' } });
    expect(calls(ASSOCIATED)[0][1]).toMatchObject({ path: { issueKey: 'WEB-1' }, query: { withsubtasks: 'false' } });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('asks for sub-tasks\' check-ins when asked, and gives as many as asked, counting the rest', async () => {
    routeRequests({ [NAMED]: answer(TFVC, GIT), [ASSOCIATED]: answer(WORK_ITEM) });

    const { data } = await setup().callJson('tfs4jira_getIssueCheckins',
      { issueKey: 'WEB-1', includeSubtasks: true, limit: 1 });

    expect(data).toMatchObject({ total: 3, checkinsNotListed: 2, checkins: [{ id: GIT.id }] });
    expect(calls(NAMED)[0][1].query).toEqual({ withsubtasks: 'true' });
  });

  it('gives the check-ins its comments found when the work item route fails, and says so', async () => {
    routeRequests({ [NAMED]: answer(TFVC), [ASSOCIATED]: apiError(500, { key: 'SHARED-KEY' }) });

    const result = await setup().callJson('tfs4jira_getIssueCheckins', { issueKey: 'WEB-1' });

    expect(result.data).toMatchObject({
      total: 1,
      workItemCheckinsNotRead: 'TFS4JIRA couldn\'t reach the TFS4JIRA Synchronizer for the check-ins of WEB-1 (500).',
    });
    expect(JSON.stringify(result)).not.toMatch(PRIVATE_DATA);
  });

  it('asks the plugin nothing about an issue Jira doesn\'t show', async () => {
    routeRequests({ [NAMED]: answer(TFVC), [ASSOCIATED]: answer() });

    const { error } = await setup().callJson('tfs4jira_getIssueCheckins', { issueKey: 'WEB-9' });

    expect(error).toContain('Jira found no issue WEB-9, or you may not browse it.');
    expect(appCalls()).toHaveLength(0);
  });

  it('explains the plugin\'s refusals and failures without passing on its error body', async () => {
    const body = { key: 'SHARED-KEY', url: 'http://sync.example.com:8090/', data: 'WEB-1' };
    const cases: Array<[number, string]> = [
      [401, 'it shows check-ins only to people with the View Development Tools permission in the project.'],
      [403, 'TFS4JIRA refused this (403): its licence is not valid.'],
      [400, 'the TFS4JIRA Synchronizer may not be set up in Jira yet, or it refused the request.'],
      [502, 'TFS4JIRA couldn\'t reach the TFS4JIRA Synchronizer for the check-ins of WEB-1 (502).'],
      [404, 'Check that TFS4JIRA Azure DevOps integration is installed and enabled.'],
    ];
    for (const [status, message] of cases) {
      routeRequests({ [NAMED]: apiError(status, body), [ASSOCIATED]: apiError(status, body) });
      const result = await setup().callJson('tfs4jira_getIssueCheckins', { issueKey: 'WEB-1' });
      expect(result.error).toContain(message);
      expect(result.details).toBeUndefined();
      expect(JSON.stringify(result)).not.toMatch(PRIVATE_DATA);
    }
  });

  it('lists a project\'s check-ins only when they name an issue of it Jira shows, counting the rest', async () => {
    const hiddenOnly = { ...TFVC, id: 1300, comment: 'WEB-9 hardening' };
    const noIssue = { ...WORK_ITEM, id: 1301 };
    const otherProject = { ...TFVC, id: 1302, comment: 'OPS-3 clean the agent' };
    const both = { ...TFVC, id: 1303, date: 1767398400000, comment: 'WEB-2 and SEC-4 caching', checkinNotes: [] };
    routeRequests({ [PROJECT]: answer(TFVC, hiddenOnly, noIssue, otherProject, both) });

    const { data } = await setup().callJson('tfs4jira_listProjectCheckins', { projectKey: 'web' });

    expect(data).toMatchObject({ projectKey: 'WEB', total: 2, checkinsHidden: 3 });
    const checkins = (data as { checkins: Array<Record<string, unknown>> }).checkins;
    expect(checkins.map((checkin) => checkin.id)).toEqual(['1303', '1201']);
    expect(checkins[0]).toMatchObject({ issues: [{ key: 'WEB-2', summary: 'Checkout is slow' }], issuesNotFound: 1 });
    expect(checkins[1]).toEqual(TFVC_READ);
    expect(calls(PROJECT)[0][1]).toMatchObject({ path: { projectKey: 'WEB' } });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('asks the plugin nothing about a project the caller may not browse', async () => {
    routeRequests({ [PROJECT]: answer(TFVC) });

    const { error } = await setup().callJson('tfs4jira_listProjectCheckins', { projectKey: 'SEC' });

    expect(error).toContain('Project SEC was not found, or you may not browse it.');
    expect(appCalls()).toHaveLength(0);
    expect(calls(SEARCH)).toHaveLength(0);
  });

  it('reads the setup for administrators without the Synchronizer\'s address or key', async () => {
    routeRequests({
      [SETTINGS]: { ...SETTINGS_ANSWER, key: 'SHARED-KEY' },
      [PANEL_PROJECTS]: JSON.stringify([{ id: 10000, name: 'Website' }, { id: 10001, name: 'Security' }]),
    });

    const { data } = await setup().callJson('tfs4jira_getSynchronizerSetup');

    expect(data).toEqual({
      synchronizerSetUp: true, checkinsPanelTurnedOff: false,
      checkinsPanelProjects: [{ key: 'WEB', name: 'Website' }], checkinsPanelProjectsHidden: 1,
    });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);

    routeRequests({ [SETTINGS]: { url: '', key: '', disabled: true }, [PANEL_PROJECTS]: [] });
    expect((await setup().callJson('tfs4jira_getSynchronizerSetup')).data).toEqual({
      synchronizerSetUp: false, checkinsPanelTurnedOff: true, checkinsPanelProjects: [],
    });
  });

  it('explains the setup refused to anyone but a Jira administrator', async () => {
    routeRequests({ [SETTINGS]: apiError(401), [PANEL_PROJECTS]: apiError(401) });

    const { error } = await setup().callJson('tfs4jira_getSynchronizerSetup');

    expect(error).toContain('TFS4JIRA refused this (401): it shows its settings to Jira administrators only.');
  });

  it('sends the plugin only GET requests, only to the routes the tools read', async () => {
    routeRequests({
      [NAMED]: answer(TFVC), [ASSOCIATED]: answer(WORK_ITEM), [PROJECT]: answer(TFVC),
      [SETTINGS]: SETTINGS_ANSWER, [PANEL_PROJECTS]: [{ id: 10000, name: 'Website' }],
    });
    const recorder = setup();
    await recorder.callJson('tfs4jira_getIssueCheckins', { issueKey: 'WEB-1', includeSubtasks: true });
    await recorder.callJson('tfs4jira_listProjectCheckins', { projectKey: 'WEB' });
    await recorder.callJson('tfs4jira_getSynchronizerSetup');

    const routes = new Set(appCalls().map((call) => `${call[1].method} ${call[1].url}`));
    expect([...routes].sort()).toEqual([ASSOCIATED, NAMED, PANEL_PROJECTS, PROJECT, SETTINGS].sort());
    expect(appCalls().every((call) => call[1].method === 'GET' && call[1].body === undefined)).toBe(true);
    expect(mockedRequest.mock.calls.every((call) => !String(call[1].url).startsWith(`${BASE}/sync/v2`))).toBe(true);
  });
});

describe('TFS4JIRA authors and text', () => {
  it('names an author by name alone and replaces mail addresses everywhere else', () => {
    expect(authorOf('Ravi Patel <ravi.patel@example.com>')).toBe('Ravi Patel');
    expect(authorOf('<ravi.patel@example.com>')).toBe('<an email address>');
    expect(authorOf('ravi.patel@example.com')).toBe('an email address');
    expect(authorOf('CONTOSO\\jdoe')).toBe('CONTOSO\\jdoe');
    expect(text('Reviewed by Ravi Patel <ravi.patel@example.com>')).toBe('Reviewed by Ravi Patel <an email address>');
  });
});
