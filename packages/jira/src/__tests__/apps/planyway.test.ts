import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { PLANYWAY_CATALOG } from '../../apps/planyway/catalog.js';
import { probePlanyway } from '../../apps/planyway/client.js';
import {
  APPROVALS, INCOMING_APPROVALS, ISSUE_PROPERTY, MY_APPROVALS, PRIVATE_DATA, PROBE, PROJECT_PROPERTY, SEARCH,
  apiError, appCalls, calls, mockedRequest, packedMilestones, resolved, routeRequests, setup,
} from './planyway-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const READS_SENT_AS_POST = [SEARCH, MY_APPROVALS, INCOMING_APPROVALS];

describe('Planyway tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  afterEach(() => {
    expect(mockedRequest.mock.calls.every((call) => call[1].method === 'GET'
      || READS_SENT_AS_POST.includes(`${call[1].method} ${call[1].url}`))).toBe(true);
  });

  it('registers every catalogued tool, all reading, for anyone the app answers', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(PLANYWAY_CATALOG.tools).sort());
    const tools = Object.values(PLANYWAY_CATALOG.tools);
    expect(tools.every((tool) => tool.access === 'read' && tool.anyOfPermissions === undefined)).toBe(true);
    expect(PLANYWAY_CATALOG.toolsets.planyway_plans.default).toBe(false);
  });

  it('probes with a read that changes nothing, and passes on the 404 that says the app is missing', async () => {
    routeRequests({ [PROBE]: [{ id: 10400, name: 'My open issues' }] });
    await expect(probePlanyway(1000)).resolves.toEqual([{ id: 10400, name: 'My open issues' }]);
    routeRequests({ [PROBE]: apiError(404) });
    await expect(probePlanyway(1000)).rejects.toMatchObject({ status: 404 });
    expect(calls(PROBE)).toHaveLength(2);
  });

  it('lists a project\'s planned issues found with Jira\'s search, by the project id and the days given', async () => {
    routeRequests({});

    const result = await setup().callJson('planyway_listPlannedIssues', { projectKey: 'web', from: '2027-01-01' });

    expect(result.data).toEqual({
      projectKey: 'WEB', total: 2, startAt: 0,
      issues: [
        { key: 'WEB-1', summary: 'Login fails',
          planned: { start: '2027-01-04', end: '2027-01-15', days: 10, allDay: true } },
        { key: 'WEB-2', summary: 'Checkout is slow',
          planned: { start: '2027-02-01T09:00:00.000Z', end: '2027-03-31', rolledUpStart: '2027-01-04' } },
      ],
    });
    expect(calls(SEARCH)[0][1].body).toMatchObject({
      jql: 'project = 10000 AND issue.property[planywayDates].end >= "2027-01-01" ORDER BY key ASC',
      startAt: 0, maxResults: 25, fields: ['summary'],
    });
    expect(calls(ISSUE_PROPERTY).map((call) => call[1].path.propertyKey)).toEqual(['planywayDates', 'planywayDates']);
    expect(appCalls()).toHaveLength(0);
  });

  it('asks for issues with any planned dates when no days are given, and checks the days before asking', async () => {
    routeRequests({});
    const recorder = setup();

    await recorder.callJson('planyway_listPlannedIssues', { projectKey: 'WEB', maxResults: 5 });
    expect(calls(SEARCH)[0][1].body.jql)
      .toBe('project = 10000 AND issue.property[planywayDates].start is not EMPTY ORDER BY key ASC');

    const backwards = await recorder.callJson('planyway_listPlannedIssues',
      { projectKey: 'WEB', from: '2027-02-01', to: '2027-01-01' });
    expect(backwards.error).toBeDefined();
    expect(calls(SEARCH)).toHaveLength(1);
  });

  it('refuses a project the caller may not browse without searching it', async () => {
    routeRequests({});

    const result = await setup().callJson('planyway_listPlannedIssues', { projectKey: 'SEC' });

    expect(result.error).toBeDefined();
    expect(JSON.stringify(result)).toContain('Project SEC was not found, or you may not browse it.');
    expect(calls(SEARCH)).toHaveLength(0);
  });

  it('reads an issue\'s plan, naming people by display name and counting one Jira doesn\'t show', async () => {
    routeRequests({});

    const result = await setup().callJson('planyway_getIssuePlan', { issueKey: 'web-1' });

    expect(result.data).toEqual({
      issueKey: 'WEB-1', summary: 'Login fails',
      planned: { start: '2027-01-04', end: '2027-01-15', days: 10, allDay: true },
      parts: [
        { startDate: '2027-01-04', endDate: '2027-01-08', completed: true, plannedMinutes: 960,
          plannedTimeMode: 'total', plannedFor: 'Ana Lima' },
        { startDate: '2027-01-11', plannedMinutes: 480, plannedForHidden: true },
      ],
    });
    expect(JSON.stringify(result)).not.toMatch(PRIVATE_DATA);
  });

  it('reads an epic\'s milestones, with mail addresses replaced', async () => {
    routeRequests({});

    const result = await setup().callJson('planyway_getIssuePlan', { issueKey: 'WEB-2' });

    expect((result.data as Record<string, unknown>).epicMilestones)
      .toEqual([{ name: 'Beta for an email address', date: '2027-02-15', completed: false }]);
    expect(JSON.stringify(result)).not.toMatch(PRIVATE_DATA);
  });

  it('refuses an issue the caller may not browse without reading its properties', async () => {
    routeRequests({});

    const result = await setup().callJson('planyway_getIssuePlan', { issueKey: 'SEC-9' });

    expect(result.error).toBeDefined();
    expect(calls(ISSUE_PROPERTY)).toHaveLength(0);
  });

  it('unpacks a project\'s milestones as Planyway stores them, in date order', async () => {
    const stored = [
      { id: 'b', title: 'Launch', end: '2027-04-01', isAllDay: true, isCompleted: false },
      { id: 'a', title: 'Code freeze for ana.lima@example.com', end: '2027-03-15T17:00:00.000Z', isAllDay: false,
        isCompleted: true },
    ];
    routeRequests({ [PROJECT_PROPERTY]: { key: 'pwMilestone', value: packedMilestones(stored) } });

    const result = await setup().callJson('planyway_listProjectMilestones', { projectKey: 'WEB' });

    expect(result.data).toEqual({
      projectKey: 'WEB', total: 2,
      milestones: [
        { name: 'Code freeze for an email address', date: '2027-03-15T17:00:00.000Z', allDay: false, completed: true },
        { name: 'Launch', date: '2027-04-01', allDay: true, completed: false },
      ],
    });
    expect(calls(PROJECT_PROPERTY)[0][1].path).toEqual({ propertyKey: 'pwMilestone', projectIdOrKey: '10000' });
  });

  it('answers no milestones when the project has none, and a plain message when they are corrupt', async () => {
    routeRequests({ [PROJECT_PROPERTY]: apiError(404) });
    const recorder = setup();
    expect((await recorder.callJson('planyway_listProjectMilestones', { projectKey: 'WEB' })).data)
      .toEqual({ projectKey: 'WEB', total: 0, milestones: [] });

    routeRequests({ [PROJECT_PROPERTY]: { key: 'pwMilestone', value: { v1: 'bm90IGRlZmxhdGVk' } } });
    const corrupt = await recorder.callJson('planyway_listProjectMilestones', { projectKey: 'WEB' });
    expect(corrupt.error).toBeDefined();
    expect(JSON.stringify(corrupt)).toContain('aren\'t stored as expected');
  });

  it('refuses the milestones of a project the caller may not browse without reading them', async () => {
    routeRequests({ [PROJECT_PROPERTY]: { key: 'pwMilestone', value: packedMilestones([]) } });

    const result = await setup().callJson('planyway_listProjectMilestones', { projectKey: 'SEC' });

    expect(result.error).toBeDefined();
    expect(calls(PROJECT_PROPERTY)).toHaveLength(0);
  });
});

describe('Planyway timesheet approval tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('lists approvals submitted to the caller by display name, without ids or usernames', async () => {
    routeRequests({ [INCOMING_APPROVALS]: resolved(APPROVALS) });

    const result = await setup().callJson('planyway_listTimesheetApprovalsToReview',
      { from: '2027-01-01', to: '2027-01-31' });

    expect(result.data).toEqual({
      from: '2027-01-01', to: '2027-01-31', total: 2,
      approvals: [
        { periodStart: '2027-01-04', periodEnd: '2027-01-10', status: 'approved', approvedSeconds: 144000,
          comment: 'Fine, ask an email address', submittedBy: 'Ana Lima', approver: 'Ben Koch',
          submitted: '2027-01-11T08:00:00.000Z', updated: '2027-01-12T10:30:00.000Z' },
        { periodStart: '2027-01-04', periodEnd: '2027-01-10', status: 'submitted', submittedByHidden: true,
          approver: 'Ben Koch',
          submitted: '2027-01-11T09:00:00.000Z', updated: '2027-01-11T09:00:00.000Z' },
      ],
    });
    expect(calls(INCOMING_APPROVALS)[0][1].body).toEqual({ from: '2027-01-01', to: '2027-01-31' });
    expect(JSON.stringify(result)).not.toMatch(PRIVATE_DATA);
    expect(calls('GET /api/2/user').every((call) => call[1].query.key === undefined)).toBe(true);
  });

  it('lists the caller\'s own approvals with no period, and refuses half a period without asking', async () => {
    routeRequests({ [MY_APPROVALS]: resolved([APPROVALS[0]]) });
    const recorder = setup();

    const mine = await recorder.callJson('planyway_listMyTimesheetApprovals', {});
    expect((mine.data as Record<string, unknown>).total).toBe(1);
    expect(calls(MY_APPROVALS)[0][1].body).toEqual({});

    const half = await recorder.callJson('planyway_listMyTimesheetApprovals', { from: '2027-01-01' });
    expect(half.error).toBeDefined();
    expect(calls(MY_APPROVALS)).toHaveLength(1);
  });

  it('turns the app\'s failures into plain messages, never its own message', async () => {
    const recorder = setup();
    routeRequests({ [MY_APPROVALS]: { status: 400, body: { success: false, message: 'SECRET-TRACE', code: 'X' } } });
    const refused = await recorder.callJson('planyway_listMyTimesheetApprovals', {});
    expect(refused.error).toBeDefined();
    expect(JSON.stringify(refused)).toContain('Planyway couldn\'t give your timesheet approvals (400).');

    routeRequests({ [MY_APPROVALS]: apiError(500, { message: 'SECRET-TRACE' }) });
    const failed = await recorder.callJson('planyway_listMyTimesheetApprovals', {});
    expect(JSON.stringify(failed)).not.toMatch(PRIVATE_DATA);

    routeRequests({ [MY_APPROVALS]: apiError(404) });
    const missing = await recorder.callJson('planyway_listMyTimesheetApprovals', {});
    expect(JSON.stringify(missing)).toContain('Check that Planyway is installed and enabled.');
  });
});
