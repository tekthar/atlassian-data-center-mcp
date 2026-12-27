import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { POWER_SCRIPTS_CATALOG } from '../../apps/powerscripts/catalog.js';
import { probePowerScripts } from '../../apps/powerscripts/client.js';
import {
  ANONYMOUS, apiError, calls, DEFINITION, HOME, ISSUE_TYPES, JOB_DEFINITION, JOB_LIST, JOBS, LISTENER_LIST, LISTENERS,
  LIVE_FIELD_LIST, LIVE_FIELDS, mockedRequest, PANEL_LIST, PANELS, PROBE, routeRequests, setup, STARTUP, TYPES,
} from './powerscripts-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const ALL_LISTS = {
  [LISTENERS]: LISTENER_LIST, [JOBS]: JOB_LIST, [PANELS]: PANEL_LIST, [LIVE_FIELDS]: LIVE_FIELD_LIST,
  [STARTUP]: { startupScript: `${HOME}/startup.sil`, shutdownScript: '' }, [ANONYMOUS]: false, [ISSUE_TYPES]: TYPES,
};

const ids = (items: { id: number }[]) => items.map((item) => item.id);

describe('Power Scripts tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(POWER_SCRIPTS_CATALOG.tools).sort());
    expect(Object.values(POWER_SCRIPTS_CATALOG.tools).every((tool) => tool.access === 'read')).toBe(true);
    expect(POWER_SCRIPTS_CATALOG.toolsets.powerscripts_config.default).toBe(false);
  });

  it('detects the app by asking for its one POST route with GET, which Jira answers 405 unrun', async () => {
    routeRequests({ [PROBE]: apiError(405) });
    await expect(probePowerScripts(1000)).resolves.toBeUndefined();

    for (const status of [404, 403]) {
      routeRequests({ [PROBE]: apiError(status) });
      await expect(probePowerScripts(1000)).rejects.toMatchObject({ status });
    }
  });

  it('sums up where the app runs scripts', async () => {
    routeRequests(ALL_LISTS);

    const { data } = await setup().callJson('powerscripts_getOverview', {});

    expect(data).toEqual({
      listeners: 2, enabledListeners: 1, scheduledJobs: 2, issuePanels: 2, liveFields: 3,
      startupScript: `${HOME}/startup.sil`, panelsShownToAnonymousUsers: false,
    });
  });

  it('lists the listeners with Jira\'s issue type names and people by display name only', async () => {
    routeRequests(ALL_LISTS);

    const { data } = await setup().callJson('powerscripts_listListeners', {});

    expect(data).toEqual({
      total: 2, startAt: 0,
      listeners: [
        {
          id: 3, script: `${HOME}/listeners/onCreate.sil`, events: ['Issue Created'], enabled: true,
          runs: 'synchronously', runAs: 'Jane Smith', projects: ['PROJ'], issueTypes: ['Bug', '10900'],
        },
        {
          id: 5, script: 'listeners/escalate.sil', events: ['Issue Updated', 'Issue Commented', '10100'],
          enabled: false, runs: 'asynchronously',
        },
      ],
    });
    expect(JSON.stringify(data)).not.toMatch(/jsmith|jane\.smith|avatar/);
  });

  it('filters the listeners by event and script, a page at a time, keeping ids Jira gives no name', async () => {
    routeRequests({ ...ALL_LISTS, [ISSUE_TYPES]: apiError(403) });
    const registrar = setup();

    const byEvent = await registrar.callJson('powerscripts_listListeners', { event: 'commented' });
    expect(ids(byEvent.data.listeners)).toEqual([5]);
    const byScript = await registrar.callJson('powerscripts_listListeners', { script: 'ONCREATE' });
    expect(byScript.data.listeners[0].issueTypes).toEqual(['10001', '10900']);
    const paged = await registrar.callJson('powerscripts_listListeners', { maxResults: 1 });
    expect(paged.data).toMatchObject({ total: 2, startAt: 0, nextStartAt: 1 });
    expect(calls(LISTENERS).every((call) => call[1].query === undefined)).toBe(true);
  });

  it('lists the scheduled jobs without the values of their arguments', async () => {
    routeRequests(ALL_LISTS);

    const { data } = await setup().callJson('powerscripts_listScheduledJobs', {});

    expect(data).toEqual({
      total: 2, startAt: 0,
      jobs: [
        {
          id: 7, script: `${HOME}/jobs/nightly.sil`, schedule: 'Daily at 2:00 am', nextRun: '2026-12-26 02:00:00',
          runAs: 'Jane Smith', argumentCount: 2,
        },
        { id: 8, script: `${HOME}/jobs/sync.sil`, schedule: 'Every 15 minutes', signedOut: true, argumentCount: 0 },
      ],
    });
    expect(JSON.stringify(data)).not.toContain('s3cr3t');
  });

  it('reads one job with its cron expression, and answers an id the app does not have as not found', async () => {
    routeRequests({ ...ALL_LISTS, [DEFINITION]: JOB_DEFINITION });

    const { data } = await setup().callJson('powerscripts_listScheduledJobs', { jobId: 7 });

    expect(data).toEqual({
      id: 7, script: `${HOME}/jobs/nightly.sil`, schedule: 'Daily at 2:00 am', nextRun: '2026-12-26 02:00:00',
      runAs: 'Jane Smith', argumentCount: 2, kind: 'cron', cronExpression: '0 0 2 * * ?',
    });
    expect(calls(DEFINITION)[0][1].path).toEqual({ id: 7 });
    expect(JSON.stringify(data)).not.toContain('s3cr3t');

    routeRequests({ ...ALL_LISTS, [DEFINITION]: [{ id: 8, stype: 'INTERVAL', schedule: '15m', repeatable: false }] });
    const once = await setup().callJson('powerscripts_listScheduledJobs', { jobId: 8 });
    expect(once.data).toMatchObject({ id: 8, kind: 'interval', interval: '15m', runsOnce: true });

    routeRequests({ ...ALL_LISTS, [DEFINITION]: [] });
    expect((await setup().callJson('powerscripts_listScheduledJobs', { jobId: 99 })).error)
      .toContain('Scheduled job 99 was not found');
  });

  it('lists the issue panels, by project, and whether they show to people not signed in', async () => {
    routeRequests({ ...ALL_LISTS, [ANONYMOUS]: true });

    const { data } = await setup().callJson('powerscripts_listIssuePanels', {});
    expect(data).toEqual({
      shownToAnonymousUsers: true, total: 2, startAt: 0,
      panels: [
        {
          id: 1, name: 'Customer health', project: 'PROJ', issueTypes: ['Bug'], script: `${HOME}/panels/health.sil`,
          side: 'right',
        },
        { id: 2, name: 'Runbook', project: 'OPS', issueTypes: ['10002'], script: 'panels/runbook.sil', side: 'left' },
      ],
    });

    const ops = await setup().callJson('powerscripts_listIssuePanels', { projectKey: 'ops' });
    expect(ids(ops.data.panels)).toEqual([2]);
  });

  it('lists the Live Fields, counting those that apply everywhere for every project', async () => {
    routeRequests(ALL_LISTS);

    const { data } = await setup().callJson('powerscripts_listLiveFields', {});
    expect(data.liveFields).toEqual([
      {
        id: 1, name: 'Hide budget', description: 'Hides the budget outside finance', script: `${HOME}/lf/budget.sil`,
        projects: ['PROJ'], projectCategories: ['Finance'], runsIn: ['Jira Core', 'Service Desk Customer Portal'],
      },
      { id: 2, name: 'Due date rules', script: 'lf/due.sil', everywhere: true },
      {
        id: 3, name: 'Ops only', script: 'lf/ops.sil', projects: ['OPS'], projectCategories: ['10001'],
        runsIn: ['Jira Core'],
      },
    ]);

    const proj = await setup().callJson('powerscripts_listLiveFields', { projectKey: 'PROJ' });
    expect(ids(proj.data.liveFields)).toEqual([1, 2]);
    const due = await setup().callJson('powerscripts_listLiveFields', { script: 'due.sil' });
    expect(ids(due.data.liveFields)).toEqual([2]);
  });

  it('explains the app\'s refusals and a missing app', async () => {
    routeRequests({ [LISTENERS]: apiError(403), [ISSUE_TYPES]: TYPES, [JOBS]: apiError(401), [PANELS]: apiError(404),
      [ANONYMOUS]: false });

    expect((await setup().callJson('powerscripts_listListeners', {})).error)
      .toContain('Power Scripts refused this (403): only Jira administrators may read its configuration');
    expect((await setup().callJson('powerscripts_listScheduledJobs', {})).error)
      .toContain('Power Scripts refused this (401)');
    expect((await setup().callJson('powerscripts_listIssuePanels', {})).error)
      .toContain('Power Scripts was not found (404)');
  });

  it('sends GET requests only, to the routes that read', async () => {
    routeRequests({ ...ALL_LISTS, [DEFINITION]: JOB_DEFINITION });
    const registrar = setup();
    for (const tool of ['powerscripts_getOverview', 'powerscripts_listListeners', 'powerscripts_listScheduledJobs',
      'powerscripts_listIssuePanels', 'powerscripts_listLiveFields']) {
      await registrar.callJson(tool, {});
    }
    await registrar.callJson('powerscripts_listScheduledJobs', { jobId: 7 });

    expect(mockedRequest.mock.calls.every((call) => call[1].method === 'GET')).toBe(true);
    expect(mockedRequest.mock.calls.some((call) => /\/(up|down|top|bottom)$/.test(call[1].url))).toBe(false);
  });
});
