import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { TEAMRHYTHM_CATALOG } from '../../apps/teamrhythm/catalog.js';
import { probeTeamRhythm } from '../../apps/teamrhythm/client.js';
import { registerTeamRhythmReadTools } from '../../apps/teamrhythm/read-tools.js';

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

const BASE = '/eausm/1.0';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

const sent = (url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.url === url);
const sentUrls = () => mockedRequest.mock.calls.map((call) => (call[1] as RequestOptions).url);
const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

function setup() {
  const recorder = createRecordingRegistrar();
  registerTeamRhythmReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const summary = (id: number, name: string, extra: Record<string, unknown> = {}) => ({
  id, name, boardId: 12, sprintId: 40 + id, templateId: 'start-stop-continue', status: 'OPEN', createdAt: Date.UTC(2026, 10, 20 + id),
  moodSurveyEnabled: false, incompleteActionsHidden: false, ...extra,
});

const COLUMNS = [
  { id: 1, position: 0, name: 'Went well', description: '<p>What <b>helped</b></p>', isActionColumn: false },
  { id: 2, position: 1, name: 'To improve', isActionColumn: false, isHidden: true },
  { id: 3, position: 2, name: 'Actions', isActionColumn: true },
];

const card = (id: number, columnId: number, extra: Record<string, unknown> = {}) => ({
  id, retroId: 5, columnId, createdBy: 'JIRAUSER10000', createdAt: Date.UTC(2026, 10, 25, 10), description: `Card ${id}`,
  anonymous: false, votes: [], comments: [], reactions: [], linkedRetroItems: [], ...extra,
});

/** A retro as TeamRhythm's RetroBean serializes it, with an anonymous card and comment whose authors must not come back. */
const retro = (extra: Record<string, unknown> = {}) => ({
  ...summary(5, 'Sprint 45 retro', { moodSurveyEnabled: true, start: '2026-11-25', end: '2026-11-26' }),
  columns: COLUMNS,
  actionColumn: { name: 'Actions', isHidden: false },
  participants: [{ userId: 'JIRAUSER10000' }, { userId: 'JIRAUSER10001' }],
  groups: [{ id: 9, retroId: 5, columnId: 1, name: 'Pairing', createdBy: 'JIRAUSER10000' }],
  items: [
    card(100, 1, {
      description: '<p>Pairing on <i>reviews</i></p>', groupId: 9,
      votes: [{ createdBy: 'JIRAUSER10001', value: 2 }, { createdBy: 'JIRAUSER10002', value: 1 }],
      reactions: [{ id: 1, createdBy: 'JIRAUSER10001', emoji: '🎉' }, { id: 2, createdBy: 'JIRAUSER10002', emoji: '🎉' }, { id: 3, createdBy: 'JIRAUSER10002', emoji: '👍' }],
      comments: [
        { id: 7, createdBy: 'JIRAUSER10001', createdAt: '2026-11-25T10:05:00Z', description: 'Agreed', anonymous: false },
        { id: 8, createdBy: 'JIRAUSER10099', createdAt: '2026-11-25T10:06:00Z', description: 'Quietly agreed', anonymous: true },
      ],
    }),
    card(101, 2, { createdBy: 'JIRAUSER10042', anonymous: true, description: 'Standups run long', linkedRetroItems: [102] }),
    card(102, 3, { description: 'Timebox standups', assignee: 'JIRAUSER10001', status: 'Open', relatedIssueKey: 'PROJ-7' }),
    card(103, 3, { description: 'Book the review room', status: 'Complete' }),
  ],
  ...extra,
});

const MOODS = [{ moodValue: 4, userId: 'JIRAUSER10000' }, { moodValue: 2, userId: 'JIRAUSER10001' }, { moodValue: 4, userId: 'JIRAUSER10002' }];

describe('TeamRhythm tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(TEAMRHYTHM_CATALOG.tools).sort());
    expect(Object.values(TEAMRHYTHM_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(TEAMRHYTHM_CATALOG.toolsets.teamrhythm_retros.default).toBe(false);
  });

  it('detects the app with GET /user/properties, which reads only', async () => {
    routeRequests({ [`GET ${BASE}/user/properties`]: [] });

    await probeTeamRhythm(1000);

    expect(sent(`${BASE}/user/properties`)).toHaveLength(1);
  });

  it("lists a board's retros, 25 by default", async () => {
    routeRequests({ [`GET ${BASE}/retro`]: [summary(6, 'Sprint 46 retro', { archivedBy: 'JIRAUSER10000', status: 'CLOSED' }), summary(5, 'Sprint 45 retro')] });

    const { data } = await setup().callJson('teamrhythm_getRetros', { boardId: 12 });

    expect(sent(`${BASE}/retro`)[0].query).toEqual({ boardId: 12, maxResults: 25 });
    expect(data).toEqual({
      boardId: 12, total: 2,
      retros: [
        { id: 6, name: 'Sprint 46 retro', status: 'CLOSED', sprintId: 46, template: 'start-stop-continue', created: '2026-11-26T00:00:00.000Z', archivedByKey: 'JIRAUSER10000' },
        { id: 5, name: 'Sprint 45 retro', status: 'OPEN', sprintId: 45, template: 'start-stop-continue', created: '2026-11-25T00:00:00.000Z' },
      ],
    });
  });

  it('opens a retro with its cards, keeping anonymous authors and who voted or reacted out', async () => {
    routeRequests({ [`GET ${BASE}/retro/{retroId}`]: retro(), [`GET ${BASE}/retro/{retroId}/moods`]: MOODS });

    const { data } = await setup().callJson('teamrhythm_getRetro', { retroId: 5 });

    expect(JSON.stringify(data)).not.toMatch(/JIRAUSER10042|JIRAUSER10099|JIRAUSER10002/);
    expect(data).toMatchObject({
      id: 5, name: 'Sprint 45 retro', status: 'OPEN', boardId: 12, start: '2026-11-25', end: '2026-11-26', moodSurvey: true,
      participantKeys: ['JIRAUSER10000', 'JIRAUSER10001'], groups: ['Pairing'],
      mood: { responses: 3, average: 3.33, byValue: { 2: 1, 4: 2 } },
    });
    expect(data.columns).toEqual([
      {
        name: 'Went well', description: 'What helped',
        cards: [{
          id: 100, text: 'Pairing on reviews', author: 'JIRAUSER10000', created: '2026-11-25T10:00:00.000Z', group: 'Pairing', votes: 3,
          reactions: [{ emoji: '🎉', count: 2 }, { emoji: '👍', count: 1 }],
          comments: [{ author: 'JIRAUSER10001', created: '2026-11-25T10:05:00Z', text: 'Agreed' }, { anonymous: true, created: '2026-11-25T10:06:00Z', text: 'Quietly agreed' }],
        }],
      },
      { name: 'To improve', hidden: true, cards: [{ id: 101, text: 'Standups run long', anonymous: true, created: '2026-11-25T10:00:00.000Z', linkedItemIds: [102] }] },
    ]);
    expect(data.actionItems).toEqual([
      { id: 102, text: 'Timebox standups', author: 'JIRAUSER10000', created: '2026-11-25T10:00:00.000Z', assigneeKey: 'JIRAUSER10001', status: 'Open', issueKey: 'PROJ-7' },
      { id: 103, text: 'Book the review room', author: 'JIRAUSER10000', created: '2026-11-25T10:00:00.000Z', status: 'Complete' },
    ]);
  });

  it('leaves the mood out when TeamRhythm refuses it, and does not ask when the retro has no survey', async () => {
    routeRequests({ [`GET ${BASE}/retro/{retroId}`]: retro(), [`GET ${BASE}/retro/{retroId}/moods`]: apiError(403) });
    const refused = await setup().callJson('teamrhythm_getRetro', { retroId: 5 });
    expect(refused.success).not.toBe(false);
    expect(refused.data.mood).toBeUndefined();

    mockedRequest.mockClear();
    routeRequests({ [`GET ${BASE}/retro/{retroId}`]: retro({ moodSurveyEnabled: false }) });
    const { data } = await setup().callJson('teamrhythm_getRetro', { retroId: 5 });
    expect(data.mood).toBeUndefined();
    expect(sent(`${BASE}/retro/{retroId}/moods`)).toHaveLength(0);
  });

  it("reads action items from the board's retros, never from TeamRhythm's action list, which writes", async () => {
    const older = retro({ id: 4, name: 'Sprint 44 retro', items: [card(90, 3, { description: 'Fix the build', status: 'Open', assignee: 'JIRAUSER10000' })] });
    routeRequests({
      [`GET ${BASE}/retro`]: [summary(5, 'Sprint 45 retro'), summary(4, 'Sprint 44 retro')],
      [`GET ${BASE}/retro/{retroId}`]: (options: RequestOptions) => (options.path?.retroId === 5 ? retro() : older),
    });

    const { data } = await setup().callJson('teamrhythm_getActionItems', { boardId: 12, maxRetros: 2 });

    expect(sent(`${BASE}/retro`)[0].query).toEqual({ boardId: 12, maxResults: 2 });
    expect(sentUrls().some((url) => url.includes('actionItems') || url.includes('sprint'))).toBe(false);
    expect(data).toMatchObject({ boardId: 12, status: 'open', retrosSearched: 2, olderRetrosMayExist: true, total: 2 });
    expect(data.actionItems.map((item: { id: number; retro: { name: string } }) => [item.id, item.retro.name])).toEqual([[102, 'Sprint 45 retro'], [90, 'Sprint 44 retro']]);

    const done = await setup().callJson('teamrhythm_getActionItems', { boardId: 12, status: 'complete' });
    expect(done.data).toMatchObject({ retrosSearched: 2, olderRetrosMayExist: false, total: 1, actionItems: [{ id: 103, status: 'Complete' }] });
  });

  it('lists the retro templates a board can use, a page at a time', async () => {
    routeRequests({
      [`GET ${BASE}/retro/board/{boardId}/templates`]: {
        results: [{
          id: 3, boardId: 12, name: 'Sailboat', savedBy: 'JIRAUSER10000', scope: 'board', createdAt: '2026-10-01T09:00:00Z', contentSchemaVersion: 1,
          content: { columns: [{ name: 'Wind', position: 0 }, { name: 'Anchors', position: 1 }], actionColumn: { name: 'Next steps' }, moodSurveyEnabled: true },
        }],
        meta: { total: 3, totalPages: 3, size: 1, page: 2, hasNext: true },
      },
    });

    const { data } = await setup().callJson('teamrhythm_getRetroTemplates', { boardId: 12, page: 2, pageSize: 1 });

    expect(sent(`${BASE}/retro/board/{boardId}/templates`)[0]).toMatchObject({ path: { boardId: 12 }, query: { page: 2, pageSize: 1 } });
    expect(data).toEqual({
      boardId: 12, total: 3, page: 2, totalPages: 3, hasNext: true,
      templates: [{ id: 3, name: 'Sailboat', scope: 'board', savedByKey: 'JIRAUSER10000', created: '2026-10-01T09:00:00Z', columns: ['Wind', 'Anchors'], actionColumn: 'Next steps', moodSurvey: true }],
    });
  });

  it("reads a story map's saved views and setup, and says when no setup is saved", async () => {
    const views = {
      boardId: 12,
      results: [{ id: 2, boardId: 12, name: 'Release 3 only', isOwner: true, owner: 'JIRAUSER10000', createdAt: Date.UTC(2026, 9, 1), filters: [{ field: 'fixVersion', level: 'story', value: ['10100', 10101] }] }],
    };
    const settings = {
      boardId: 12, createdAt: Date.UTC(2026, 8, 1), extraIssueCardFields: ['priority', 'assignee'],
      thirdLevel: { issueTypeId: '10003', linkTypeId: '10000', linkDirection: 'outward', projectId: '10200', lastUpdatedByUserId: 'JIRAUSER10000' },
    };
    routeRequests({ [`GET ${BASE}/views/board/{boardId}`]: views, [`GET ${BASE}/settings/board/{boardId}`]: settings });

    const { data } = await setup().callJson('teamrhythm_getStoryMap', { boardId: 12 });

    expect(data).toEqual({
      boardId: 12,
      views: [{ id: 2, name: 'Release 3 only', ownerKey: 'JIRAUSER10000', yours: true, created: '2026-10-01T00:00:00.000Z', filters: [{ field: 'fixVersion', level: 'story', values: ['10100', '10101'] }] }],
      settings: { thirdLevel: { issueTypeId: '10003', linkTypeId: '10000', linkDirection: 'outward', projectId: '10200' }, extraCardFields: ['priority', 'assignee'], created: '2026-09-01T00:00:00.000Z' },
    });

    routeRequests({ [`GET ${BASE}/views/board/{boardId}`]: { boardId: 12, results: [] }, [`GET ${BASE}/settings/board/{boardId}`]: apiError(404) });
    const unsaved = await setup().callJson('teamrhythm_getStoryMap', { boardId: 12 });
    expect(unsaved.data).toEqual({ boardId: 12, views: [], settings: "None saved: the story map uses TeamRhythm's defaults." });
  });

  it('explains a 404 and a refusal', async () => {
    routeRequests({ [`GET ${BASE}/retro/{retroId}`]: apiError(404), [`GET ${BASE}/retro`]: apiError(403) });

    const missing = await setup().callJson('teamrhythm_getRetro', { retroId: 99 });
    const refused = await setup().callJson('teamrhythm_getRetros', { boardId: 12 });

    expect(JSON.stringify(missing)).toContain('TeamRhythm is installed');
    expect(JSON.stringify(refused)).toContain('may view the board');
  });
});
