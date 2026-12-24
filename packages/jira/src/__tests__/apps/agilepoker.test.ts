import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { AGILE_POKER_CATALOG } from '../../apps/agilepoker/catalog.js';
import { probeAgilePoker } from '../../apps/agilepoker/client.js';
import {
  ASYNC, BOARD, BOARD_SETTINGS, JIRA_ROUTES, REFERENCES, REFINEMENT, ROUNDS, SEARCH, SESSION, SESSIONS, SETTINGS,
  apiError, calls, mockedRequest, routeRequests, setup,
} from './agilepoker-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const PRIVATE_DATA = /JIRAUSER|jirauser|avatar|example\.com|online|Someone hidden/;

describe('Agile Poker tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(AGILE_POKER_CATALOG.tools).sort());
    expect(Object.values(AGILE_POKER_CATALOG.tools).every((tool) => tool.access === 'read')).toBe(true);
    expect(AGILE_POKER_CATALOG.toolsets.agilepoker_sessions.default).toBe(false);
  });

  it('detects the app by its global settings, which read no session', async () => {
    routeRequests({ [SETTINGS]: { transport: 'long-polling' } });
    await expect(probeAgilePoker(1000)).resolves.toEqual({ transport: 'long-polling' });

    routeRequests({ [SETTINGS]: apiError(404) });
    await expect(probeAgilePoker(1000)).rejects.toMatchObject({ status: 404 });
  });

  it('lists a board\'s sessions once Jira shows the board, naming scrum masters by display name', async () => {
    const elsewhere = { ...ASYNC, sessionId: 40, boardId: 9, name: 'Another board' };
    routeRequests({ ...JIRA_ROUTES, [SESSIONS]: [REFINEMENT, ASYNC, elsewhere] });

    const { data } = await setup().callJson('agilepoker_listSessions', { boardId: 7 });

    expect(data).toEqual({
      boardId: '7', board: 'Team board', total: 2,
      sessions: [
        { sessionId: '31', name: 'Sprint 12 refinement', boardId: '7', kind: 'scoped', visibility: 'public',
          state: 'open', scrumMasters: ['Jane Doe'], participants: 4 },
        { sessionId: '32', name: 'Backlog sizing', boardId: '7', kind: 'asynchronous', visibility: 'private',
          state: 'closed', scrumMasters: ['Ravi Patel'], participants: 1 },
      ],
    });
    expect(calls(SESSIONS)[0][1].path).toEqual({ boardId: 7 });
    expect(mockedRequest.mock.calls[0][1].url).toBe('/agile/1.0/board/{boardId}');
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('filters sessions by state, a page at a time', async () => {
    routeRequests({ ...JIRA_ROUTES, [SESSIONS]: [REFINEMENT, ASYNC, { ...REFINEMENT, sessionId: 33 }] });

    const { data } = await setup().callJson('agilepoker_listSessions', { boardId: 7, state: 'open', limit: 1 });

    expect(data).toMatchObject({ total: 2, sessionsNotListed: 1, sessions: [{ sessionId: '31' }] });
  });

  it('asks the app nothing about a board Jira doesn\'t show the caller', async () => {
    routeRequests(JIRA_ROUTES);

    expect((await setup().callJson('agilepoker_listSessions', { boardId: 9 })).error)
      .toContain('Board 9 was not found, or Jira doesn\'t show it to you.');
    expect((await setup().callJson('agilepoker_getBoardSettings', { boardId: 9 })).error)
      .toContain('Board 9 was not found, or Jira doesn\'t show it to you.');
    expect(calls(SESSIONS)).toHaveLength(0);
    expect(calls(BOARD_SETTINGS)).toHaveLength(0);
  });

  it('reads a session with its participants by display name and the reference issues Jira shows', async () => {
    routeRequests({
      ...JIRA_ROUTES, [SESSION]: REFINEMENT, [REFERENCES]: ['TEAM-2', 'TEAM-1) OR (project = SEC', 'SEC-4'],
    });

    const { data } = await setup().callJson('agilepoker_getSession', { sessionId: 31 });

    expect(data).toEqual({
      sessionId: '31', name: 'Sprint 12 refinement', boardId: '7', kind: 'scoped', visibility: 'public',
      state: 'open', scrumMasters: ['Jane Doe'],
      participants: [{ name: 'Jane Doe' }, { name: 'Ravi Patel' }, { name: 'Mia Chen', observer: true }],
      participantsNotShown: 1, estimationField: 'customfield_10002', resultSuggestion: 'consensus',
      allowCustomValues: true, displayAverage: false,
      referenceIssues: [{ position: 1, issueKey: 'TEAM-2', summary: 'Password reset' }], referenceIssuesHidden: 1,
    });
    expect(calls(SEARCH)[0][1].body).toMatchObject({ jql: 'key in (TEAM-2, SEC-4)' });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
    expect(JSON.stringify(data)).not.toMatch(/SEC-4|timers/);
  });

  it('refuses a session the app or Jira doesn\'t show, in the same words, before reading more of it', async () => {
    routeRequests({
      ...JIRA_ROUTES,
      [SESSION]: (options: { path?: { sessionId?: number } }) => {
        if (options.path?.sessionId === 34) throw apiError(403);
        if (options.path?.sessionId === 33) return { ...REFINEMENT, sessionId: 33, boardId: 9 };
        throw apiError(404);
      },
    });
    const refusal = (id: number) => `Session ${id} was not found, or Agile Poker or Jira doesn't show it to you.`;

    for (const sessionId of [33, 34, 35]) {
      expect((await setup().callJson('agilepoker_getSession', { sessionId })).error).toContain(refusal(sessionId));
      expect((await setup().callJson('agilepoker_getRounds', { sessionId })).error).toContain(refusal(sessionId));
    }
    expect(calls(REFERENCES)).toHaveLength(0);
    expect(calls(ROUNDS)).toHaveLength(0);
    expect(calls(BOARD).map((call) => call[1].path)).toEqual([{ boardId: 9 }, { boardId: 9 }]);
  });

  it('reads a board\'s deck and settings', async () => {
    routeRequests({
      ...JIRA_ROUTES,
      [BOARD_SETTINGS]: {
        autoShowVotes: true, sizingTechnique: 'custom', fieldsIds: ['customfield_10002', ''],
        voteValues: [{ value: '1', name: '1' }, { value: '3', name: '3' }, { value: '?', name: 'Not sure' }],
      },
    });

    expect((await setup().callJson('agilepoker_getBoardSettings', { boardId: 7 })).data).toEqual({
      boardId: '7', board: 'Team board', sizingTechnique: 'custom', autoShowEstimates: true,
      deck: [{ value: '1' }, { value: '3' }, { value: '?', name: 'Not sure' }], estimationFields: ['customfield_10002'],
    });
  });

  it('refuses ids and keys that aren\'t ones before asking anyone', async () => {
    routeRequests(JIRA_ROUTES);

    await expect(setup().callJson('agilepoker_getRounds', { sessionId: 31, issueKey: 'TEAM-1) OR (project = SEC' }))
      .rejects.toThrow(/A Jira issue key such as PROJ-12/);
    await expect(setup().callJson('agilepoker_getSession', { sessionId: '31/../32' })).rejects.toThrow();
    await expect(setup().callJson('agilepoker_listSessions', { boardId: -7 })).rejects.toThrow();
    expect(mockedRequest).not.toHaveBeenCalled();
  });
});
