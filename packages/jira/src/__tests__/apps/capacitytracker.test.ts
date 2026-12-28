import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { CAPACITY_TRACKER_CATALOG } from '../../apps/capacitytracker/catalog.js';
import { probeCapacityTracker } from '../../apps/capacitytracker/client.js';
import {
  CONSOLIDATED, FULL_TEMPLATE, LICENSE, MULTI_PROJECT, MULTI_PROJECT_REPORTS, REPORT, TEMPLATE, TEMPLATES,
  TEMPLATE_SUMMARIES, UUID, apiError, appCalls, calls, jiraRoutes, mockedRequest, routeRequests, setup,
} from './capacitytracker-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const PRIVATE_DATA = /JIRAUSER|jirauser|avatar|example\.com|Europe\/|Someone hidden|SEC-4|App copy|Secret|2027-01-04/;

describe('Capacity Tracker tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(CAPACITY_TRACKER_CATALOG.tools).sort());
    expect(Object.values(CAPACITY_TRACKER_CATALOG.tools).every((tool) => tool.access === 'read')).toBe(true);
    expect(CAPACITY_TRACKER_CATALOG.toolsets.capacitytracker_capacity.default).toBe(false);
    expect(CAPACITY_TRACKER_CATALOG.tools.capacitytracker_getBoardCapacity.anyOfPermissions).toBeUndefined();
    expect(CAPACITY_TRACKER_CATALOG.tools.capacitytracker_getTemplate.anyOfPermissions)
      .toEqual(['ADMINISTER', 'SYSTEM_ADMIN']);
  });

  it('detects the app by its licence status, which reads no board', async () => {
    routeRequests({ [LICENSE]: { valid: true } });
    await expect(probeCapacityTracker(1000)).resolves.toEqual({ valid: true });

    routeRequests({ [LICENSE]: apiError(404) });
    await expect(probeCapacityTracker(1000)).rejects.toMatchObject({ status: 404 });
  });

  it('reads a board\'s report once Jira shows the board, naming people and issues as Jira shows them', async () => {
    routeRequests({ ...jiraRoutes(), [CONSOLIDATED]: REPORT });

    const { data } = await setup().callJson('capacitytracker_getBoardCapacity', { boardId: 7 });

    const dates = { start: '2026-12-21', end: '2027-01-03' };
    expect(data).toEqual({
      boardId: '7', board: 'Team board', plannedIn: 'sprints', capacityIn: 'hours',
      teamWorkingDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY'], teamDaysOff: ['2027-01-01'],
      workPeriods: [
        { id: '101', name: 'Sprint 12', state: 'active', ...dates, template: 'Default team', peopleHidden: 1, people: [
          { person: 'Jane Doe', remainingCapacity: 9.5, remainingHoursAssigned: 4.25, remainingStoryPoints: 5,
            remainingWorkingDays: 1.5, issuesHidden: 1, issues: [{ issueKey: 'TEAM-1', summary: 'Sign in',
              status: 'In Progress', issueType: 'Story', remainingHours: 1.5, storyPoints: 3 }] },
          { unassigned: true, remainingHoursAssigned: 4.25, remainingStoryPoints: 5, issues: [{ issueKey: 'TEAM-2',
            summary: 'Password reset', status: 'In Progress', issueType: 'Story', remainingHours: 0.5,
            storyPoints: 1 }] },
        ] },
        { id: '102', name: 'Sprint 13', state: 'future', ...dates, people: [{ person: 'Ravi Patel',
          remainingCapacity: 9.5, remainingHoursAssigned: 4.25, remainingStoryPoints: 5, remainingWorkingDays: 1.5 }] },
      ],
      otherWorkPeriods: [{ id: '103', name: 'Sprint 14', state: 'future', ...dates }],
    });
    expect(mockedRequest.mock.calls[0][1].url).toBe('/agile/1.0/board/{boardId}');
    expect(calls(CONSOLIDATED)[0][1]).toMatchObject({ path: { boardId: 7 }, query: { activeOnly: false } });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('keeps to one sprint or version when asked, and says when the report has none by that id', async () => {
    routeRequests({ ...jiraRoutes(), [CONSOLIDATED]: REPORT });

    const { data } = await setup().callJson('capacitytracker_getBoardCapacity',
      { boardId: 7, workPeriodId: 102, activeOnly: true });
    expect(data).toMatchObject({ workPeriods: [{ id: '102', people: [{ person: 'Ravi Patel' }] }] });
    expect(data).not.toHaveProperty('otherWorkPeriods');
    expect(calls(CONSOLIDATED)[0][1].query).toEqual({ activeOnly: true });

    expect((await setup().callJson('capacitytracker_getBoardCapacity', { boardId: 7, workPeriodId: 103 })).error)
      .toContain('Capacity Tracker has no report for sprint or version 103 on board 7.');
  });

  it('asks the app nothing about a board Jira doesn\'t show the caller', async () => {
    routeRequests({ ...jiraRoutes(), [CONSOLIDATED]: REPORT });

    expect((await setup().callJson('capacitytracker_getBoardCapacity', { boardId: 9 })).error)
      .toContain('Board 9 was not found, or Jira doesn\'t show it to you.');
    expect(appCalls()).toHaveLength(0);
  });

  it('explains the app\'s refusal and a board it can\'t report on', async () => {
    routeRequests({ ...jiraRoutes(), [CONSOLIDATED]: apiError(401) });
    expect((await setup().callJson('capacitytracker_getBoardCapacity', { boardId: 7 })).error)
      .toContain('Capacity Tracker refused this (401)');

    routeRequests({ ...jiraRoutes(), [CONSOLIDATED]: apiError(500) });
    expect((await setup().callJson('capacitytracker_getBoardCapacity', { boardId: 7 })).error)
      .toContain('Capacity Tracker couldn\'t report on board 7 (500).');
  });

  it('lists multi-project reports with the boards Jira shows and the projects the caller may browse', async () => {
    routeRequests({ ...jiraRoutes(), [MULTI_PROJECT]: MULTI_PROJECT_REPORTS });

    const { data } = await setup().callJson('capacitytracker_listMultiProjectReports', {});

    expect(data).toEqual({
      total: 2, reportsHidden: 1,
      reports: [
        { id: '1', name: 'Q1 delivery', createdBy: 'Jane Doe', createdAt: '2026-12-01 10:00',
          lastUpdatedAt: '2026-12-02 11:00', boardsHidden: 1, boards: [
            { boardId: '7', board: 'Team board', projectKey: 'TEAM', plannedIn: 'sprints', workPeriods: 'active only' },
            { boardId: '8', board: 'Platform board', plannedIn: 'sprints', workPeriods: 'chosen',
              workPeriodIds: ['101', '102'] },
          ] },
        { id: '3', name: 'Empty draft', createdBy: 'Ravi Patel', boards: [] },
      ],
    });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
    expect(JSON.stringify(data)).not.toContain('App name');
  });

  it('filters multi-project reports by name', async () => {
    routeRequests({ ...jiraRoutes(), [MULTI_PROJECT]: MULTI_PROJECT_REPORTS });

    const { data } = await setup().callJson('capacitytracker_listMultiProjectReports', { name: 'draft' });

    expect(data).toEqual({
      total: 1, reports: [{ id: '3', name: 'Empty draft', createdBy: 'Ravi Patel', boards: [] }],
    });
  });

  it('reads templates for Jira administrators only, asking the app nothing for anyone else', async () => {
    routeRequests({ ...jiraRoutes(false), [TEMPLATES]: TEMPLATE_SUMMARIES, [TEMPLATE]: FULL_TEMPLATE });

    expect((await setup().callJson('capacitytracker_listTemplates', {})).error)
      .toContain('Capacity Tracker\'s templates are read for Jira administrators only');
    expect((await setup().callJson('capacitytracker_getTemplate', { templateId: UUID })).error)
      .toContain('Capacity Tracker\'s templates are read for Jira administrators only');
    expect(appCalls()).toHaveLength(0);
  });

  it('lists the templates for an administrator, naming people by display name', async () => {
    routeRequests({ ...jiraRoutes(true), [TEMPLATES]: TEMPLATE_SUMMARIES });

    const { data } = await setup().callJson('capacitytracker_listTemplates', { name: 'team' });

    expect(data).toEqual({ total: 1, templates: [{ id: UUID, name: 'Default team', createdBy: 'Jane Doe',
      createdAt: '2026-11-02 09:00', lastUpdatedAt: '2026-12-01 10:30' }] });
  });

  it('reads a listed template with its people by display name, leaving out their own days', async () => {
    routeRequests({ ...jiraRoutes(true), [TEMPLATES]: TEMPLATE_SUMMARIES, [TEMPLATE]: FULL_TEMPLATE });

    const { data } = await setup().callJson('capacitytracker_getTemplate', { templateId: UUID.toUpperCase() });

    expect(data).toEqual({
      id: UUID, name: 'Default team', createdBy: 'Jane Doe', createdAt: '2026-11-02 09:00',
      lastUpdatedAt: '2026-12-01 10:30', defaultCapacity: 6.5, roles: ['Developer', 'QA'], peopleHidden: 1,
      people: [{ person: 'Jane Doe', role: 'Developer', capacityPerDay: 6, workingDays: 'own days' }],
    });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('reads no template by an id the list doesn\'t give, and refuses an id that isn\'t a UUID', async () => {
    routeRequests({ ...jiraRoutes(true), [TEMPLATES]: TEMPLATE_SUMMARIES, [TEMPLATE]: FULL_TEMPLATE });

    expect((await setup().callJson('capacitytracker_getTemplate',
      { templateId: '11111111-2222-4333-8444-555555555555' })).error).toContain('Template 11111111');
    await expect(setup().callJson('capacitytracker_getTemplate', { templateId: '../api-key' }))
      .rejects.toThrow('A template id is a UUID');
    expect(calls(TEMPLATE)).toHaveLength(0);
  });

  it('sends the app only GET requests, and only to the routes it reads', async () => {
    routeRequests({ ...jiraRoutes(true), [CONSOLIDATED]: REPORT, [MULTI_PROJECT]: MULTI_PROJECT_REPORTS,
      [TEMPLATES]: TEMPLATE_SUMMARIES, [TEMPLATE]: FULL_TEMPLATE });
    const { callJson } = setup();

    await callJson('capacitytracker_getBoardCapacity', { boardId: 7 });
    await callJson('capacitytracker_listMultiProjectReports', {});
    await callJson('capacitytracker_listTemplates', {});
    await callJson('capacitytracker_getTemplate', { templateId: UUID });

    const sent = new Set(appCalls().map((call) => `${call[1].method} ${call[1].url}`));
    expect([...sent].sort()).toEqual([CONSOLIDATED, MULTI_PROJECT, TEMPLATES, TEMPLATE].sort());
  });
});
