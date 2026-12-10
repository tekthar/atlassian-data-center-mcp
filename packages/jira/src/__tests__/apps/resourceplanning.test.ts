import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { RESOURCE_PLANNING_CATALOG } from '../../apps/resourceplanning/catalog.js';
import { probeResourcePlanning } from '../../apps/resourceplanning/client.js';
import { registerResourcePlanningReadTools } from '../../apps/resourceplanning/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
  body?: unknown;
}

const BASE = '/tbps/1.0';
const PROJECT = 'GET /api/2/project/{projectIdOrKey}';
const PROJECTS = 'GET /api/2/project';
const ISSUE = 'GET /api/2/issue/{issueIdOrKey}';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

const sent = (method: string, url: string) =>
  mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.method === method && options.url === url);
const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

function setup() {
  const recorder = createRecordingRegistrar();
  registerResourcePlanningReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

/** A planned task as the app writes it, with the colour and row position the tools leave out. */
const task = (id: number, extra: Record<string, unknown> = {}) => ({
  id, issueKey: 'OPS-1', issueId: 20000, assignee: 'anna', startDate: '2026-12-14', endDate: '2026-12-18', hour: 4, y: 2,
  projectKey: 'OPS', projectId: 10000, color: '#ff0000', dontExistInTB: false, recurringPattern: null, resourceType: 'USER', type: 'TASK', isReset: false,
  ...extra,
});

const TEAM = {
  id: '5f0c1d9e-1c1b-4c55-9a3e-6a1f7d2b0c11', name: 'Platform', owner: 'anna', members: ['anna', 'piotr'],
  holidayCalendarId: 1, dailyCapacityId: 2, capacity: 80, createdAt: 'Dec 1, 2026, 9:00:00 AM', updatedAt: 'Dec 2, 2026, 9:00:00 AM',
};

describe('Resource Planning tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(RESOURCE_PLANNING_CATALOG.tools).sort());
    expect(Object.values(RESOURCE_PLANNING_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(RESOURCE_PLANNING_CATALOG.toolsets.resourceplanning_planning.default).toBe(false);
  });

  it('detects the app with GET /site/dateformat, which reads only', async () => {
    routeRequests({ [`GET ${BASE}/site/dateformat`]: { key: 'jira.date.picker.java.format', value: 'd/MMM/yy' } });

    await probeResourcePlanning(1000);

    expect(sent('GET', `${BASE}/site/dateformat`)).toHaveLength(1);
  });

  it('lists teams, your own on request, and reads one by its id', async () => {
    routeRequests({ [`GET ${BASE}/teams`]: { values: [TEAM], total: 3, limit: 1, offset: 0, hasMore: true }, [`GET ${BASE}/teams/{teamId}`]: TEAM });

    const { data } = await setup().callJson('resourceplanning_getTeams', { mine: true, maxResults: 1, search: 'Plat' });
    const one = await setup().callJson('resourceplanning_getTeams', { teamId: TEAM.id });

    expect(sent('GET', `${BASE}/teams`)[0].query).toEqual({ offset: 0, limit: 1, search: 'Plat', filter: 'my' });
    expect(data).toEqual({
      total: 3, startAt: 0, moreAvailable: true,
      teams: [{ id: TEAM.id, name: 'Platform', owner: 'anna', members: ['anna', 'piotr'], capacity: 80, holidayCalendarId: 1, capacityProfileId: 2, created: TEAM.createdAt, updated: TEAM.updatedAt }],
    });
    expect(sent('GET', `${BASE}/teams/{teamId}`)[0].path).toEqual({ teamId: TEAM.id });
    expect(one.data).toMatchObject({ id: TEAM.id, name: 'Platform' });
  });

  it("searches a project's planned work by its id, soonest first, without colours or row positions", async () => {
    const recurring = task(8, { startDate: '2026-12-07', endDate: '2026-12-07', recurringPattern: { id: 3, recurrenceType: 'WEEKLY', recurrenceStartDate: '2026-12-07', recurrenceEndDate: '2027-03-01', occurrenceCount: null } });
    routeRequests({ [PROJECT]: { id: '10000', key: 'OPS' }, [`POST ${BASE}/tasks/search`]: { tasks: [task(7), recurring] } });

    const { data } = await setup().callJson('resourceplanning_getPlannedWork', { projectKeys: ['OPS'], from: '2026-12-01', to: '2026-12-31', withinOnly: true });

    expect(sent('POST', `${BASE}/tasks/search`)[0].body).toEqual({ projectIds: [10000], memberIds: [], issueIds: [], startDate: '2026-12-01', endDate: '2026-12-31', restrict: true });
    expect(data).toEqual({
      total: 2,
      tasks: [
        { id: 8, issueKey: 'OPS-1', projectKey: 'OPS', assignee: 'anna', resourceType: 'USER', type: 'TASK', start: '2026-12-07', end: '2026-12-07', hours: 4, recurrence: { type: 'WEEKLY', starts: '2026-12-07', ends: '2027-03-01' } },
        { id: 7, issueKey: 'OPS-1', projectKey: 'OPS', assignee: 'anna', resourceType: 'USER', type: 'TASK', start: '2026-12-14', end: '2026-12-18', hours: 4 },
      ],
    });
  });

  it("keeps a person's planned work to the projects Jira lets you browse, and cuts it at maxResults", async () => {
    const hidden = task(9, { projectKey: 'HR', projectId: 10500, issueKey: 'HR-4' });
    routeRequests({ [`POST ${BASE}/tasks/search`]: { tasks: [task(7), hidden, task(10, { startDate: '2026-12-20' })] }, [PROJECTS]: [{ id: '10000', key: 'OPS' }] });

    const { data } = await setup().callJson('resourceplanning_getPlannedWork', { assignees: ['anna'], maxResults: 1 });

    expect(sent('POST', `${BASE}/tasks/search`)[0].body).toEqual({ projectIds: [], memberIds: ['anna'], issueIds: [], restrict: false });
    expect(data).toMatchObject({ total: 2, moreAvailable: true, tasks: [{ id: 7 }] });
    expect(JSON.stringify(data)).not.toContain('HR-4');
  });

  it('looks issues up in Jira and asks for a project, person or issue, and both days', async () => {
    routeRequests({ [ISSUE]: { id: '20000', key: 'OPS-1' }, [`POST ${BASE}/tasks/search`]: { tasks: [task(7)] } });

    await setup().callJson('resourceplanning_getPlannedWork', { issueKeys: ['OPS-1'] });
    const nothing = await setup().callJson('resourceplanning_getPlannedWork', {});
    const half = await setup().callJson('resourceplanning_getPlannedWork', { projectKeys: ['OPS'], from: '2026-12-01' });

    expect(sent('POST', `${BASE}/tasks/search`)[0].body).toMatchObject({ issueIds: [20000] });
    expect(sent('GET', '/api/2/project')).toHaveLength(0);
    expect(JSON.stringify(nothing)).toContain('Name at least one project, assignee or issue');
    expect(JSON.stringify(half)).toContain('Give both from and to');
  });

  it("reads an issue's tasks and its latest plan changes", async () => {
    const change = {
      issueId: 20000, actor: 'piotr', action: 'UPDATE_TASK', createdAt: '2026-12-02T10:00:00.000Z', updatedAt: '2026-12-02T10:00:00.000Z',
      logMeta: { tasks: null, date: '2026-12-14', recurringPattern: null, old: null, newDetails: null, task: task(7, { hour: 6 }) },
    };
    routeRequests({ [ISSUE]: { id: '20000', key: 'OPS-1' }, [`GET ${BASE}/tasks/issues`]: [task(7)], [`GET ${BASE}/plan-history`]: { total: 4, limit: 1, offset: 0, values: [change], hasMore: true } });

    const { data } = await setup().callJson('resourceplanning_getIssuePlan', { issueKey: 'OPS-1', maxHistory: 1 });

    expect(sent('GET', `${BASE}/tasks/issues`)[0].query).toEqual({ issueKey: 'OPS-1' });
    expect(sent('GET', `${BASE}/plan-history`)[0].query).toEqual({ issueId: 20000, limit: 1, offset: 0 });
    expect(data).toMatchObject({
      issueKey: 'OPS-1', tasks: [{ id: 7, hours: 4 }], historyTotal: 4,
      history: [{ action: 'UPDATE_TASK', by: 'piotr', at: '2026-12-02T10:00:00.000Z', day: '2026-12-14', task: { id: 7, hours: 6 } }],
    });
  });

  it("reads a task's notes as text", async () => {
    routeRequests({ [`GET ${BASE}/tasks/{taskId}/notes`]: [{ id: 1, taskId: 7, note: '<p>Waiting on <b>design</b></p>', creator: 'anna', isEdited: true, createdAt: '2026-12-01', updatedAt: '2026-12-02' }] });

    const { data } = await setup().callJson('resourceplanning_getTaskNotes', { taskId: 7 });

    expect(data).toEqual({ taskId: 7, total: 1, notes: [{ id: 1, note: 'Waiting on design', by: 'anna', created: '2026-12-01', updated: '2026-12-02', edited: true }] });
  });

  it('reads time off by day with leave type names, and caps the range', async () => {
    routeRequests({
      [`GET ${BASE}/timeoffs`]: [
        { timeoffId: '12', leaveType: '2', assignee: 'piotr', hour: 8, date: '2026-12-24', notes: 'Family', matrix: null, y: 1 },
        { timeoffId: '11', leaveType: '9', assignee: 'piotr', hour: 4, date: '2026-12-23', notes: null, matrix: null, y: 1 },
      ],
      [`GET ${BASE}/leaveTypes`]: [{ id: 2, key: '2', label: 'Sick leave', payPercent: 100, isDefault: true, color: '#00f' }],
    });

    const { data } = await setup().callJson('resourceplanning_getTimeOff', { from: '2026-12-01', to: '2026-12-31', username: 'piotr' });
    const long = await setup().callJson('resourceplanning_getTimeOff', { from: '2026-01-01', to: '2027-06-01' });

    expect(sent('GET', `${BASE}/timeoffs`)[0].query).toEqual({ startDate: '2026-12-01', endDate: '2026-12-31', accountId: 'piotr' });
    expect(data).toEqual({
      from: '2026-12-01', to: '2026-12-31', person: 'piotr', total: 2,
      timeOff: [{ id: '11', person: 'piotr', day: '2026-12-23', hours: 4, leaveType: '9' }, { id: '12', person: 'piotr', day: '2026-12-24', hours: 8, leaveType: 'Sick leave' }],
    });
    expect(JSON.stringify(long)).toContain('at most 366 days');
  });

  it('lists holiday calendars and capacity profiles with whom they apply to', async () => {
    routeRequests({
      [`GET ${BASE}/calendars`]: [{ id: 1, name: 'Poland', description: null, isDefault: true, members: ['piotr'], teams: [TEAM.id], holidays: [{ id: 'h1', date: '2026-12-24', name: 'Christmas Eve', repeat: true, morning: false, afternoon: true }, { id: 'h2', date: '2026-12-25', name: 'Christmas', repeat: true, morning: true, afternoon: true }] }],
      [`GET ${BASE}/capacities`]: [{ id: 2, name: 'Part time', description: 'Four days', isDefault: false, dailyCapacity: [0, 8, 8, 8, 8, 0, 0], members: [], teams: [{ id: TEAM.id }] }],
    });

    const calendars = await setup().callJson('resourceplanning_getHolidayCalendars', {});
    const profiles = await setup().callJson('resourceplanning_getCapacityProfiles', {});

    expect(calendars.data).toEqual({
      total: 1,
      calendars: [{ id: 1, name: 'Poland', isDefault: true, members: ['piotr'], teams: [TEAM.id], holidayCount: 2, holidays: [{ day: '2026-12-24', name: 'Christmas Eve', everyYear: true, halfDay: 'afternoon' }, { day: '2026-12-25', name: 'Christmas', everyYear: true }] }],
    });
    expect(profiles.data).toEqual({ total: 1, profiles: [{ id: 2, name: 'Part time', description: 'Four days', teams: [TEAM.id], hoursByWeekday: [0, 8, 8, 8, 8, 0, 0] }] });
  });

  it('explains a missing team and a refused issue', async () => {
    routeRequests({ [`GET ${BASE}/teams/{teamId}`]: apiError(404), [ISSUE]: { id: '20000' }, [`GET ${BASE}/tasks/issues`]: apiError(403), [`GET ${BASE}/plan-history`]: apiError(403) });

    const missing = await setup().callJson('resourceplanning_getTeams', { teamId: 'nope' });
    const refused = await setup().callJson('resourceplanning_getIssuePlan', { issueKey: 'OPS-1' });

    expect(JSON.stringify(missing)).toContain('Team nope was not found');
    expect(JSON.stringify(refused)).toContain('permission to browse its project');
  });
});
