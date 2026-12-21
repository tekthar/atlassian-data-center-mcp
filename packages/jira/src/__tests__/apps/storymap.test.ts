import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { STORY_MAP_CATALOG } from '../../apps/storymap/catalog.js';
import { probeStoryMap } from '../../apps/storymap/client.js';
import { registerStoryMapReadTools } from '../../apps/storymap/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
  body?: Record<string, unknown>;
}

const BASE = '/plugins/servlet/smb';
const APP = `GET ${BASE}/app`;
const GOALS = `GET ${BASE}/goal`;
const PERSONAS = `GET ${BASE}/persona`;
const MILESTONES = `GET ${BASE}/milestone`;
const NOTES = `GET ${BASE}/comment`;
const goalRoute = (id: string) => `GET ${BASE}/goal/${id}`;
const MY_PERMISSIONS = 'GET /api/2/mypermissions';
const PROJECT = 'GET /api/2/project/{projectIdOrKey}';
const USER = 'GET /api/2/user';
const STATUSES = 'GET /api/2/status';
const SEARCH = 'POST /api/2/search';
const APP_ROUTES = [GOALS, PERSONAS, MILESTONES, NOTES, goalRoute('12'), goalRoute('14')];

const calls = (route: string) =>
  mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);
const apiError = (status: number) => Object.assign(new Error(String(status)), { status });
const throwing = (status: number): never => { throw apiError(status); };

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

/*
 * The caller may browse SHOP (10000). They administer ADM (10001) without Browse projects, and Jira answers 404 for
 * SEC. Jira shows them Anna but not the person behind JIRAUSER9, and only the first of the two linked issues.
 */
const PROJECTS: Record<string, { id: string; key: string }> = {
  SHOP: { id: '10000', key: 'SHOP' }, ADM: { id: '10001', key: 'ADM' },
};
const permissions = (options: RequestOptions) => {
  const project = Object.values(PROJECTS)
    .find((entry) => entry.key === options.query?.projectKey || entry.id === options.query?.projectId);
  if (!project) throw apiError(404);
  return { permissions: { BROWSE_PROJECTS: { havePermission: project.key === 'SHOP' } } };
};
const projects = (options: RequestOptions) => PROJECTS[String(options.path?.projectIdOrKey)] ?? throwing(404);
const users = (options: RequestOptions) => {
  if (options.query?.key !== 'JIRAUSER1') throw apiError(404);
  return { key: 'JIRAUSER1', displayName: 'Anna Lee', emailAddress: 'anna@example.com' };
};
const issue = (id: string, key: string, fields: Record<string, unknown>) => ({ id, key, fields });
const search = (options: RequestOptions) => {
  const jql = String(options.body?.jql);
  if (jql.startsWith('id in')) return { issues: [issue('20001', 'SHOP-1', { summary: 'Checkout epic' })] };
  return {
    total: 3,
    issues: [
      issue('20001', 'SHOP-1', { summary: 'Checkout epic', issuetype: { name: 'Epic' }, status: { name: 'Doing' } }),
      issue('20005', 'SHOP-5', { summary: 'Pay by card', issuetype: { name: 'Story' }, status: { name: 'To Do' } }),
    ],
  };
};

const GOAL_12 = {
  id: '12', projectId: '10000', rank: '0|i0001:', created: Date.UTC(2026, 11, 1), modified: Date.UTC(2026, 11, 2),
  creatorId: 'JIRAUSER1', leadId: 'JIRAUSER1', relatedMemberIds: ['JIRAUSER1', 'JIRAUSER9'], statusId: '3',
  issueId: '20001', personas: [{ id: '5', creatorId: 'JIRAUSER1' }],
  fields: {
    color: '#ff0000', summary: 'Pay quickly', description: '<p>Let <b>shoppers</b> pay</p>', labels: ['mvp'],
    startDate: '2026-12-01', endDate: '2026-12-31', lead: { key: 'JIRAUSER1', emailAddress: 'anna@example.com' },
  },
};
const GOAL_13 = { id: '13', projectId: '10000', statusId: '9', issueId: '20002', fields: { summary: 'Track orders' } };
const ELSEWHERE = { id: '14', projectId: '10001', fields: { summary: 'Admin secret' } };

const personaModule = (id: string, type: string, value: unknown) => ({ id, type, value: JSON.stringify(value) });
const PERSONA_LIST = [
  {
    id: '5', name: 'Busy buyer', projectId: '10000', templateType: 'BASIC', avatarUrl: '/persona-avatar/5.png',
    creatorId: 'JIRAUSER1', updaterId: 'JIRAUSER1', cropInfo: '{"zoom":1}', settings: '{}', bookmark: true,
    properties: [{ id: '1', name: 'Goals', description: '<p>Checkout <b>fast</b></p>', isNew: false }],
    modules: [
      personaModule('m1', 'PARAGRAPH', { title: 'Bio', text: '<p>Shops on <i>mobile</i></p>', gridData: { x: 0 } }),
      personaModule('m2', 'TAG', { title: 'persona.componentModules.hastag', tags: ['mobile', { name: 'busy' }] }),
      personaModule('m3', 'AVATAR', { avatarUrl: '/persona-avatar/5.png', name: 'Busy buyer' }),
      personaModule('m4', 'TEXT', { text: '' }),
    ],
  },
  { id: '6', name: 'Everyone', projectId: '0', properties: [], modules: [] },
  { id: '7', name: 'Portfolio persona', projectId: '-1', portfolioBoardId: '3' },
];
const MILESTONE_LIST = [
  { id: '1', name: 'Beta', color: '#00ff00', startDate: '2026-12-01', endDate: '2026-12-31', creatorId: 'JIRAUSER1' },
];
const note = (id: string, accountId: string, name: string, comment: string, parentId: string, createdAt: string) =>
  ({ id, boardId: 10000, accountId, name, comment, parentId, createdAt });
const NOTE_LIST = [
  note('1', 'JIRAUSER1', 'Anna Lee', '<p>Check <b>pricing</b></p>', 'null', '2026-12-01 10:00'),
  note('2', 'JIRAUSER9', 'Hidden Person', 'Agreed', '1', '2026-12-02 09:00'),
];

const ROUTES = {
  [MY_PERMISSIONS]: permissions, [PROJECT]: projects, [USER]: users, [SEARCH]: search,
  [STATUSES]: [{ id: '3', name: 'In Progress' }], [GOALS]: [GOAL_12, GOAL_13, ELSEWHERE],
  [goalRoute('12')]: GOAL_12, [goalRoute('14')]: ELSEWHERE,
  [goalRoute('15')]: apiError(403), [goalRoute('99')]: apiError(404),
  [PERSONAS]: PERSONA_LIST, [MILESTONES]: MILESTONE_LIST, [NOTES]: NOTE_LIST,
};

function setup() {
  const recorder = createRecordingRegistrar();
  const context = { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 };
  registerStoryMapReadTools(recorder.registrar, context);
  return recorder;
}

describe('Agile User Story Map tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(STORY_MAP_CATALOG.tools).sort());
    expect(Object.values(STORY_MAP_CATALOG.tools).every((tool) => tool.access === 'read')).toBe(true);
    expect(STORY_MAP_CATALOG.toolsets.storymap_maps.default).toBe(false);
  });

  it('detects the app by its version servlet, on the site rather than under /rest', async () => {
    routeRequests({ [APP]: { appVersion: '8.0.19-j12' } });
    await expect(probeStoryMap(1000)).resolves.toEqual({ appVersion: '8.0.19-j12' });
    expect(mockedRequest.mock.calls[0][0].BASE).toBe('https://jira.example.com');

    routeRequests({ [APP]: apiError(404) });
    await expect(probeStoryMap(1000)).rejects.toMatchObject({ status: 404 });
  });

  it('lists a browsable project\'s goals, people by display name and only the linked issues Jira shows', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('storymap_listGoals', { projectKey: 'shop' });

    expect(data).toEqual({
      project: 'SHOP', total: 2, startAt: 0, linkedIssuesHidden: 1,
      goals: [
        {
          goalId: '12', summary: 'Pay quickly', description: 'Let shoppers pay', status: 'In Progress', labels: ['mvp'],
          startDate: '2026-12-01', endDate: '2026-12-31', lead: 'Anna Lee', relatedMembers: ['Anna Lee'],
          personaIds: ['5'],
          linkedIssue: { key: 'SHOP-1', summary: 'Checkout epic' },
          created: '2026-12-01T00:00:00.000Z', updated: '2026-12-02T00:00:00.000Z',
        },
        { goalId: '13', summary: 'Track orders' },
      ],
    });
    expect(calls(MY_PERMISSIONS)[0][1].query).toMatchObject({ projectKey: 'SHOP' });
    expect(calls(GOALS)[0][1].query).toEqual({ projectId: '10000' });
    expect(calls(SEARCH)[0][1].body).toMatchObject({ jql: 'id in (20001, 20002)' });
    expect(JSON.stringify(data)).not.toMatch(/JIRAUSER|anna@|Admin secret|#ff0000|rank/);
  });

  it('keeps the goals to those whose summary matches, a page at a time', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('storymap_listGoals', { projectKey: 'SHOP', search: 'a', maxResults: 1 });

    expect(data).toMatchObject({ total: 2, nextStartAt: 1 });
    expect(data.goals.map((goal: { goalId: string }) => goal.goalId)).toEqual(['12']);
  });

  it('asks the app nothing about a project the caller may not browse, even one they administer', async () => {
    routeRequests(ROUTES);

    const tools = ['storymap_listGoals', 'storymap_listPersonas', 'storymap_listMilestones', 'storymap_listNotes'];
    for (const tool of tools) {
      for (const projectKey of ['ADM', 'SEC']) {
        expect((await setup().callJson(tool, { projectKey })).error)
          .toContain(`Project ${projectKey} was not found, or you may not browse it.`);
      }
    }
    expect(APP_ROUTES.flatMap(calls)).toHaveLength(0);
  });

  it('lists a goal\'s issues with Jira\'s search, once Jira lets the caller browse the goal\'s project', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('storymap_listGoalIssues', { goalId: '12', maxResults: 2 });

    expect(data).toEqual({
      goalId: '12', summary: 'Pay quickly', total: 3, startAt: 0, nextStartAt: 2,
      issues: [
        { issueKey: 'SHOP-1', summary: 'Checkout epic', type: 'Epic', status: 'Doing' },
        { issueKey: 'SHOP-5', summary: 'Pay by card', type: 'Story', status: 'To Do' },
      ],
    });
    expect(calls(MY_PERMISSIONS)[0][1].query).toMatchObject({ projectId: '10000' });
    expect(calls(SEARCH)[0][1].body).toMatchObject({
      jql: 'issue.property[goalId].value = "12" ORDER BY key ASC', startAt: 0, maxResults: 2,
    });
  });

  it('answers a goal the caller may not see as one that isn\'t there, searching for none of its issues', async () => {
    routeRequests(ROUTES);

    for (const goalId of ['14', '15', '99']) {
      expect((await setup().callJson('storymap_listGoalIssues', { goalId })).error)
        .toContain(`Goal ${goalId} was not found, or you may not browse its project.`);
    }
    expect(calls(SEARCH)).toHaveLength(0);
  });

  it('accepts only a goal id as storymap_listGoals gives it', async () => {
    routeRequests(ROUTES);

    for (const goalId of ['12/../14', 'abc', '-1', '1 OR 1=1']) {
      await expect(setup().call('storymap_listGoalIssues', { goalId })).rejects.toThrow();
    }
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('lists a project\'s personas and the shared ones, with their text but no images or authors', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('storymap_listPersonas', { projectKey: 'SHOP' });

    expect(data).toEqual({
      project: 'SHOP', total: 2, personasLeftOut: 1,
      personas: [
        {
          personaId: '5', name: 'Busy buyer', template: 'BASIC',
          properties: [{ name: 'Goals', description: 'Checkout fast' }],
          modules: [
            { type: 'paragraph', title: 'Bio', text: 'Shops on mobile' }, { type: 'tag', tags: ['mobile', 'busy'] },
          ],
        },
        { personaId: '6', name: 'Everyone', shared: true },
      ],
    });
    expect(calls(PERSONAS)[0][1].query).toEqual({ projectId: '10000' });
    expect(JSON.stringify(data)).not.toMatch(/avatar|JIRAUSER|zoom|Portfolio persona/);
  });

  it('lists a project\'s milestones', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('storymap_listMilestones', { projectKey: 'SHOP' });

    expect(data).toEqual({
      project: 'SHOP', total: 1,
      milestones: [{ milestoneId: '1', name: 'Beta', startDate: '2026-12-01', endDate: '2026-12-31' }],
    });
    expect(calls(MILESTONES)[0][1].query).toEqual({ boardId: '10000' });
  });

  it('lists a project\'s notes as plain text, naming only the authors Jira shows the caller', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('storymap_listNotes', { projectKey: 'SHOP' });

    expect(data).toEqual({
      project: 'SHOP', total: 2,
      notes: [
        { noteId: '1', text: 'Check pricing', author: 'Anna Lee', created: '2026-12-01 10:00' },
        { noteId: '2', replyTo: '1', text: 'Agreed', created: '2026-12-02 09:00' },
      ],
    });
    expect(calls(NOTES)[0][1].query).toEqual({ boardId: '10000' });
    expect(JSON.stringify(data)).not.toMatch(/JIRAUSER|Hidden Person/);
  });

  it('explains a 404, which the app also answers for a project it is off for', async () => {
    routeRequests({ ...ROUTES, [GOALS]: apiError(404) });

    expect((await setup().callJson('storymap_listGoals', { projectKey: 'SHOP' })).error)
      .toContain('it is on for the project');
  });
});
