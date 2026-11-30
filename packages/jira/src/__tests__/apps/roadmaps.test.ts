import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { ROADMAPS_CATALOG } from '../../apps/roadmaps/catalog.js';
import { registerRoadmapsReadTools } from '../../apps/roadmaps/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
}

const TEAMS = '/teams-api/1.0';
const PLANS = '/jpo-api/1.0';
const PLAN_SETUP = '/jpo/1.0';

type Route = unknown | ((options: RequestOptions) => unknown);

function routeRequests(routes: Record<string, Route>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    const answer = typeof route === 'function' ? route(options) : route;
    if (answer instanceof Error) throw answer;
    return answer;
  });
}

const sentTo = (url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.url === url);
const apiError = (status: number) => Object.assign(new Error(`Status ${status}`), { status });

/** Answers a paged list from `items`, as the app pages it: from page 1, `size` at a time. */
const paged = (items: unknown[]) => ({ query }: RequestOptions) => {
  const size = Number(query?.size ?? 100);
  const page = Number(query?.page ?? 1);
  return items.slice((page - 1) * size, page * size);
};

/** Answers the items whose id is among the `ids` asked for. */
const byIds = (items: { id: number }[]) => ({ query }: RequestOptions) =>
  items.filter((item) => (query?.ids as number[]).includes(item.id));

function setup() {
  const recorder = createRecordingRegistrar();
  registerRoadmapsReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const DAY = 86_400_000;
const PAST = Date.UTC(2025, 0, 6);
const FUTURE = Date.now() + 365 * DAY;

const PEOPLE = [
  { id: 7, title: 'Anna Berg', jiraUser: { jiraUserId: 'JIRAUSER10000', jiraUsername: 'anna', title: 'Anna Berg', email: 'anna@example.com', avatarUrl: 'https://jira/a' } },
  { id: 8, jiraUser: { jiraUserId: 'JIRAUSER10001', jiraUsername: 'bo', title: 'Bo Lin' } },
  { id: 9, title: 'Contractor (no Jira user)' },
];

const RESOURCES = [
  { id: 70, teamId: 3, weeklyHours: 40, joinDate: PAST, person: { id: 7 }, availability: [{ title: 'Part time in March', start: Date.UTC(2026, 2, 1), end: Date.UTC(2026, 2, 31), weeklyHours: 20 }] },
  { id: 80, teamId: 3, weeklyHours: 32, person: { id: 8 }, availability: [] },
  { id: 90, teamId: 3, weeklyHours: 40, leaveDate: PAST, person: { id: 9 } },
  { id: 71, teamId: 4, weeklyHours: 8, person: { id: 7 } },
];

const TEAM_LIST = [
  { id: 3, title: 'Checkout', shareable: true, avatarUrl: 'https://jira/t3' },
  { id: 4, title: 'Platform', shareable: true },
  { id: 5, title: 'Checkout Ops', shareable: false },
];

describe('Advanced Roadmaps tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in toolsets that are off by default', () => {
    expect(Object.keys(ROADMAPS_CATALOG.tools)).toHaveLength(6);
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(ROADMAPS_CATALOG.tools).sort());
    expect(Object.values(ROADMAPS_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(Object.keys(ROADMAPS_CATALOG.toolsets).sort()).toEqual(['roadmaps_plans', 'roadmaps_teams']);
    expect(Object.values(ROADMAPS_CATALOG.toolsets).every((toolset) => !toolset.default)).toBe(true);
  });

  it('lists a page of teams, pages counted from 1, and says when there may be more', async () => {
    routeRequests({ [`GET ${TEAMS}/team`]: paged(TEAM_LIST) });

    const result = await setup().callJson('roadmaps_getTeams', { page: 1, limit: 2 });

    expect(sentTo(`${TEAMS}/team`)[0].query).toEqual({ page: 1, size: 2 });
    expect(result.data).toEqual({ teams: [{ id: 3, title: 'Checkout', shared: true }, { id: 4, title: 'Platform', shared: true }], page: 1, nextPage: 2 });
  });

  it('finds teams by name through the whole list, as the API filters nothing', async () => {
    const many = Array.from({ length: 100 }, (_, index) => ({ id: 100 + index, title: `Team ${index}` }));
    routeRequests({ [`GET ${TEAMS}/team`]: paged([...many, ...TEAM_LIST]) });

    const result = await setup().callJson('roadmaps_getTeams', { query: 'checkout' });

    expect(sentTo(`${TEAMS}/team`).map((options) => options.query)).toEqual([{ page: 1, size: 100 }, { page: 2, size: 100 }]);
    expect(result.data).toEqual({ teams: [{ id: 3, title: 'Checkout', shared: true }, { id: 5, title: 'Checkout Ops', shared: false }], matches: 2 });
  });

  it('gets a team with its members, their hours and availability, and the current members\' weekly hours', async () => {
    routeRequests({
      [`GET ${TEAMS}/team/{id}`]: TEAM_LIST[0],
      [`GET ${TEAMS}/resource`]: paged(RESOURCES),
      [`GET ${TEAMS}/person/simple`]: byIds(PEOPLE),
    });

    const result = await setup().callJson('roadmaps_getTeam', { teamId: 3 });

    expect(sentTo(`${TEAMS}/team/{id}`)[0].path).toEqual({ id: 3 });
    expect(sentTo(`${TEAMS}/person/simple`)[0].query).toEqual({ ids: [7, 8, 9] });
    expect(result.data).toEqual({
      id: 3, title: 'Checkout', shared: true, currentWeeklyHours: 72,
      members: [
        {
          personId: 7, name: 'Anna Berg', username: 'anna', userKey: 'JIRAUSER10000', weeklyHours: 40, joined: '2025-01-06T00:00:00.000Z',
          availability: [{ title: 'Part time in March', from: '2026-03-01T00:00:00.000Z', to: '2026-03-31T00:00:00.000Z', weeklyHours: 20 }],
        },
        { personId: 8, name: 'Bo Lin', username: 'bo', userKey: 'JIRAUSER10001', weeklyHours: 32 },
        { personId: 9, name: 'Contractor (no Jira user)', weeklyHours: 40, left: '2025-01-06T00:00:00.000Z' },
      ],
    });
  });

  it('leaves out members who join later from the current weekly hours', async () => {
    routeRequests({
      [`GET ${TEAMS}/team/{id}`]: TEAM_LIST[1],
      [`GET ${TEAMS}/resource`]: paged([{ id: 1, teamId: 4, weeklyHours: 40, joinDate: FUTURE, person: { id: 8 } }, RESOURCES[3]]),
      [`GET ${TEAMS}/person/simple`]: byIds(PEOPLE),
    });

    const result = await setup().callJson('roadmaps_getTeam', { teamId: 4 });

    expect(result.data.currentWeeklyHours).toBe(8);
    expect(result.data.members).toHaveLength(2);
  });

  it('explains a refusal by the permission the teams API needs', async () => {
    routeRequests({ [`GET ${TEAMS}/team/{id}`]: apiError(403) });

    const result = await setup().callJson('roadmaps_getTeam', { teamId: 3 });

    expect(result.error).toContain('Advanced Roadmaps refused this (403)');
    expect(result.error).toContain('shared team management');
  });

  it('gets your absences and teams by default, finding you by your user key or username', async () => {
    routeRequests({
      'GET /api/2/myself': { key: 'JIRAUSER10000', name: 'anna' },
      [`GET ${TEAMS}/person/simple`]: paged(PEOPLE),
      [`GET ${TEAMS}/person/{id}`]: {
        ...PEOPLE[0], startDate: PAST, abilities: [{ skillId: 1, personId: 7 }],
        absences: [{ id: 12, title: 'Holiday', start: Date.UTC(2026, 11, 21), end: Date.UTC(2026, 11, 31) }],
      },
      [`GET ${TEAMS}/resource`]: paged(RESOURCES),
      [`GET ${TEAMS}/team`]: byIds(TEAM_LIST),
    });

    const result = await setup().callJson('roadmaps_getPerson', {});

    expect(sentTo(`${TEAMS}/person/{id}`)[0].path).toEqual({ id: 7 });
    expect(sentTo(`${TEAMS}/team`)[0].query).toEqual({ ids: [3, 4] });
    expect(result.data).toEqual({
      personId: 7, name: 'Anna Berg', username: 'anna', userKey: 'JIRAUSER10000', availableFrom: '2025-01-06T00:00:00.000Z',
      absences: [{ title: 'Holiday', from: '2026-12-21T00:00:00.000Z', to: '2026-12-31T00:00:00.000Z' }],
      teams: [
        {
          teamId: 3, team: 'Checkout', weeklyHours: 40, joined: '2025-01-06T00:00:00.000Z',
          availability: [{ title: 'Part time in March', from: '2026-03-01T00:00:00.000Z', to: '2026-03-31T00:00:00.000Z', weeklyHours: 20 }],
        },
        { teamId: 4, team: 'Platform', weeklyHours: 8 },
      ],
    });
  });

  it('finds a person by Jira username in any case, and says when they are in no team', async () => {
    routeRequests({ [`GET ${TEAMS}/person/simple`]: paged(PEOPLE), 'GET /api/2/user': apiError(404) });

    const result = await setup().callJson('roadmaps_getPerson', { user: 'Carla' });

    expect(result.error).toContain('"Carla" is not a member of any Advanced Roadmaps team');
    expect(mockedRequest.mock.calls.some((call) => call[1].url === '/api/2/myself')).toBe(false);
  });

  it('finds a person by username when the people list names their Jira user by user key only', async () => {
    const byKeyOnly = [{ id: 7, title: 'Anna Berg', jiraUser: { jiraUserId: 'JIRAUSER10000' } }];
    routeRequests({
      [`GET ${TEAMS}/person/simple`]: paged(byKeyOnly),
      'GET /api/2/user': { name: 'anna', key: 'JIRAUSER10000' },
      [`GET ${TEAMS}/person/{id}`]: { id: 7, title: 'Anna Berg', absences: [] },
      [`GET ${TEAMS}/resource`]: paged([]),
    });

    const result = await setup().callJson('roadmaps_getPerson', { user: 'anna' });

    expect(result.data).toMatchObject({ personId: 7 });
  });

  it('reads a person by id without searching, and refuses both an id and a user', async () => {
    routeRequests({
      [`GET ${TEAMS}/person/{id}`]: { ...PEOPLE[1], absences: [] },
      [`GET ${TEAMS}/resource`]: paged([]),
    });

    const result = await setup().callJson('roadmaps_getPerson', { personId: 8 });
    const refused = await setup().callJson('roadmaps_getPerson', { personId: 8, user: 'bo' });

    expect(result.data).toEqual({ personId: 8, name: 'Bo Lin', username: 'bo', userKey: 'JIRAUSER10001', absences: [], teams: [] });
    expect(sentTo(`${TEAMS}/person/simple`)).toHaveLength(0);
    expect(refused.error).toBe('Give personId or user, not both.');
  });

  it('lists plans with their estimation unit', async () => {
    routeRequests({
      [`GET ${PLANS}/plan`]: paged([
        { id: 1, title: 'FY27 roadmap', planningUnit: 0, timeZone: 'Europe/Oslo', programId: 2, hoursPerDay: 8, nonWorkingDays: [] },
        { id: 2, title: 'Platform', planningUnit: 2 },
      ]),
    });

    const result = await setup().callJson('roadmaps_getPlans', {});

    expect(sentTo(`${PLANS}/plan`)[0].query).toEqual({ page: 1, size: 50 });
    expect(result.data).toEqual({
      plans: [
        { id: 1, title: 'FY27 roadmap', estimateUnit: 'story points', timeZone: 'Europe/Oslo', programId: 2 },
        { id: 2, title: 'Platform', estimateUnit: 'hours' },
      ],
      page: 1,
    });
  });

  it('reads the plans list\'s 500 for a page past the last, or for no plans, as an empty page', async () => {
    const pastTheEnd = Object.assign(new Error('Status 500'), { status: 500, body: {
      error: 'unexpected-error', errorMessages: [],
      exception: { type: 'com.atlassian.rm.common.publicapi.exception.APIErrorCode$Exception', message: 'Error trying to find Plans', stackTrace: [{ className: 'x' }], cause: { type: 'java.lang.IllegalArgumentException' } },
    } });
    routeRequests({ [`GET ${PLANS}/plan`]: pastTheEnd });
    const tools = setup();

    const page = await tools.callJson('roadmaps_getPlans', { page: 2 });
    const search = await tools.callJson('roadmaps_getPlans', { query: 'roadmap' });

    expect(page.data).toEqual({ plans: [], page: 2 });
    expect(search.data).toEqual({ plans: [], matches: 0 });
  });

  it('passes on Roadmaps\' error with its message, not its whole stack trace', async () => {
    routeRequests({ [`GET ${PLANS}/plan/{id}`]: Object.assign(new Error('Status 500'), { status: 500, body: {
      error: 'unexpected-error', exception: { type: 'java.lang.IllegalStateException', message: 'Plan is broken', stackTrace: Array(500).fill({ className: 'x' }) },
    } }) });

    const result = await setup().callJson('roadmaps_getPlan', { planId: 1 });

    expect(result.details).toEqual({ error: 'unexpected-error', message: 'Plan is broken', type: 'java.lang.IllegalStateException' });
  });

  it('gets what is in a plan: its sources, team count, releases left out, and working and non-working days', async () => {
    routeRequests({
      [`GET ${PLANS}/plan/{id}`]: {
        id: 1, title: 'FY27 roadmap', planningUnit: 1, timeZone: 'Europe/Oslo', planTeams: [3, 4], excludedVersions: [10100],
        weekdayConfiguration: [1, 6, 2, 4, 3, 5], hoursPerDay: 8, defaultTeamWeeklyCapacity: 200, globalDefaultVelocity: 30,
        nonWorkingDays: [{ id: 5, planId: 1, title: 'Christmas', start: Date.UTC(2026, 11, 24), end: Date.UTC(2026, 11, 26) }],
        heuristicThreshold: 3, portfolioPlanVersion: 9,
      },
      [`GET ${PLAN_SETUP}/plans/{id}`]: {
        id: 1, issueSources: [
          { id: 11, type: 'Board', value: '42', title: 'Checkout board', sprintIds: [1, 2] },
          { id: 12, type: 'Project', value: '10000', title: 'Platform' },
        ],
      },
    });

    const result = await setup().callJson('roadmaps_getPlan', { planId: 1 });

    expect(result.data).toEqual({
      id: 1, title: 'FY27 roadmap', estimateUnit: 'days', timeZone: 'Europe/Oslo',
      sources: [{ type: 'board', id: '42', name: 'Checkout board' }, { type: 'project', id: '10000', name: 'Platform' }],
      teamCount: 2,
      excludedReleaseIds: [10100],
      workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Sunday'],
      nonWorkingDays: [{ title: 'Christmas', from: '2026-12-24T00:00:00.000Z', to: '2026-12-26T00:00:00.000Z' }],
      hoursPerDay: 8, defaultTeamWeeklyCapacity: 200, defaultVelocity: 30,
    });
  });

  it('names a plan\'s board, project and filter from Jira when the plan gives only their ids', async () => {
    routeRequests({
      [`GET ${PLANS}/plan/{id}`]: { id: 1, title: 'FY27 roadmap' },
      [`GET ${PLAN_SETUP}/plans/{id}`]: { id: 1, issueSources: [
        { id: 11, type: 'Board', value: '1' }, { id: 12, type: 'Project', value: '10000' }, { id: 13, type: 'Filter', value: '10100' }, { id: 14, type: 'Board', value: '9' },
      ] },
      'GET /agile/1.0/board/{id}': ({ path }: RequestOptions) => (path?.id === '1' ? { id: 1, name: 'QA board' } : apiError(404)),
      'GET /api/2/project/{projectIdOrKey}': { id: '10000', key: 'QA' },
      'GET /api/2/filter/{id}': { id: '10100', name: 'QA backlog' },
    });

    const result = await setup().callJson('roadmaps_getPlan', { planId: 1 });

    expect(result.data.sources).toEqual([
      { type: 'board', id: '1', name: 'QA board' }, { type: 'project', id: '10000', name: 'QA' }, { type: 'filter', id: '10100', name: 'QA backlog' }, { type: 'board', id: '9' },
    ]);
  });

  it('still gets a plan when its sources can\'t be read, says why, and never takes its team links for team ids', async () => {
    routeRequests({
      [`GET ${PLANS}/plan/{id}`]: { id: 1, title: 'FY27 roadmap', planTeams: [3] },
      [`GET ${PLAN_SETUP}/plans/{id}`]: apiError(404),
    });

    const result = await setup().callJson('roadmaps_getPlan', { planId: 1 });

    expect(result.data).toMatchObject({ id: 1, teamCount: 1 });
    expect(result.data.sourcesUnavailable).toContain('Plan 1 was not found (404)');
    expect(sentTo(`${TEAMS}/team`)).toHaveLength(0);
  });

  it('explains a missing plan', async () => {
    routeRequests({ [`GET ${PLANS}/plan/{id}`]: apiError(404) });

    const result = await setup().callJson('roadmaps_getPlan', { planId: 99 });

    expect(result.error).toContain('Plan 99 was not found (404)');
  });

  it('gets the issue hierarchy from the top, naming the levels above epics and their issue types', async () => {
    routeRequests({
      [`GET ${PLANS}/hierarchy`]: [
        { id: 0, title: 'Sub-task', issueTypeIds: ['10003'] },
        { id: 1, title: 'Story', issueTypeIds: ['10001', '10002'] },
        { id: 2, title: 'Epic', issueTypeIds: ['10000'] },
        { id: 3, title: 'Initiative', issueTypeIds: ['10100'] },
      ],
      'GET /api/2/issuetype': [
        { id: '10000', name: 'Epic' }, { id: '10001', name: 'Story' }, { id: '10002', name: 'Task' }, { id: '10003', name: 'Sub-task' },
        { id: '10100', name: 'Initiative' },
      ],
    });

    const result = await setup().callJson('roadmaps_getHierarchy', {});

    expect(result.data.levels).toEqual([
      { level: 3, title: 'Initiative', kind: 'above epic', issueTypes: [{ id: '10100', name: 'Initiative' }] },
      { level: 2, title: 'Epic', kind: 'epic', issueTypes: [{ id: '10000', name: 'Epic' }] },
      { level: 1, title: 'Story', kind: 'story', issueTypes: [{ id: '10001', name: 'Story' }, { id: '10002', name: 'Task' }] },
      { level: 0, title: 'Sub-task', kind: 'sub-task', issueTypes: [{ id: '10003', name: 'Sub-task' }] },
    ]);
  });

  it('gives the hierarchy\'s issue type ids alone when Jira won\'t name them', async () => {
    routeRequests({
      [`GET ${PLANS}/hierarchy`]: [{ id: 2, title: 'Epic', issueTypeIds: ['10000'] }],
      'GET /api/2/issuetype': apiError(500),
    });

    const result = await setup().callJson('roadmaps_getHierarchy', {});

    expect(result.data.levels).toEqual([{ level: 2, title: 'Epic', kind: 'epic', issueTypes: [{ id: '10000' }] }]);
  });
});
