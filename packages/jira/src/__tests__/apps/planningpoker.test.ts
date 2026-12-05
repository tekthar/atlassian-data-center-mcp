import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { PLANNING_POKER_CATALOG } from '../../apps/planningpoker/catalog.js';
import { probePlanningPoker } from '../../apps/planningpoker/client.js';
import { registerPlanningPokerReadTools } from '../../apps/planningpoker/read-tools.js';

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

const BASE = '/agile.estimation.3.0_private/1.0';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

const sent = (url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.url === url);

function setup() {
  const recorder = createRecordingRegistrar();
  registerPlanningPokerReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const listed = (id: number, name: string, extra: Record<string, unknown> = {}) => ({
  id, name, state: 'active', admin: 'JIRAUSER10000', creator: 'JIRAUSER10000', jql: 'project = PROJ', private: false,
  created: Date.UTC(2026, 10, 20), updated: Date.UTC(2026, 10, 28), hasAdminPassword: true,
  shareGameUrl: `https://jira.example.com/secure/PlanningPoker.jspa?gameId=${id}`, ...extra,
});

const ROUND = {
  issue: { key: 'PROJ-1', issue_name: 'Log in with SSO', issue_link: 'https://jira.example.com/browse/PROJ-1' },
  players: [{ accountId: 'JIRAUSER10000', displayName: 'Anna Berg', estimate: '5' }, { accountId: 'JIRAUSER10001', displayName: 'Ben Ode', estimate: '8' },
    { accountId: 'JIRAUSER10002', displayName: 'Cara Diaz' }],
  estimate: '5', startedAt: 'Mon Nov 30 10:00:00 UTC 2026', finishedAt: 'Mon Nov 30 10:03:30 UTC 2026',
};

/** A game as Planning Poker's GameBean serializes it, the admin password included, to check it never comes back. */
const game = (currentRound: Record<string, unknown>) => ({
  ...listed(7, 'Sprint 42 refinement'), adminPassword: 's3cret', description: '<p>Estimate the <b>SSO</b> stories</p>', deckType: 'fibonacci',
  availableCards: '["1","2","3","5","8","?"]',
  players: JSON.stringify([{ accountId: 'JIRAUSER10000', displayName: 'Anna Berg', estimate: '3' }, { accountId: 'JIRAUSER10001', displayName: 'Ben Ode' }]),
  toEstimate: JSON.stringify([{ key: 'PROJ-3', issue_name: 'Reset password' }]),
  currentRound: JSON.stringify(currentRound),
  archiveRounds: JSON.stringify([ROUND, { ...ROUND, issue: { key: 'PROJ-2', issue_name: 'Profile page' }, estimate: '3' }]),
});

const LIST = { games: [listed(7, 'Sprint 42 refinement'), listed(9, 'Backlog grooming', { state: 'finished', updated: Date.UTC(2026, 10, 29) })], gamesCount: 1 };

describe('Planning Poker tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(PLANNING_POKER_CATALOG.tools).sort());
    expect(Object.values(PLANNING_POKER_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(PLANNING_POKER_CATALOG.toolsets.planningpoker_estimation.default).toBe(false);
  });

  it('detects the app with GET /game/last, which reads only', async () => {
    routeRequests({ [`GET ${BASE}/game/last`]: null });

    await probePlanningPoker(1000);

    expect(sent(`${BASE}/game/last`)).toHaveLength(1);
  });

  it('lists the games the user may see, filtered by state and name', async () => {
    routeRequests({ [`GET ${BASE}/game`]: LIST });

    const { data } = await setup().callJson('planningpoker_getGames', { state: 'active', name: 'sprint' });

    expect(data).toEqual({
      total: 1, activeGamesOnInstance: 1,
      games: [{
        id: 7, name: 'Sprint 42 refinement', state: 'active', jql: 'project = PROJ', adminKey: 'JIRAUSER10000', creatorKey: 'JIRAUSER10000',
        created: '2026-11-20T00:00:00.000Z', updated: '2026-11-28T00:00:00.000Z', url: 'https://jira.example.com/secure/PlanningPoker.jspa?gameId=7',
      }],
    });
    expect(sent(`${BASE}/game`)[0].query).toEqual({});
  });

  it('sends the update days together, and refuses one without the other', async () => {
    routeRequests({ [`GET ${BASE}/game`]: LIST });

    await setup().callJson('planningpoker_getGames', { updatedFrom: '2026-11-01', updatedTo: '2026-11-30' });
    const half = await setup().callJson('planningpoker_getGames', { updatedFrom: '2026-11-01' });

    expect(sent(`${BASE}/game`)[0].query).toEqual({ fromDate: '2026-11-01', toDate: '2026-11-30' });
    expect(half.success).toBe(false);
    expect(JSON.stringify(half)).toContain('updatedFrom and updatedTo together');
  });

  it('opens a game without its admin password, and hides current votes until the cards are shown', async () => {
    routeRequests({ [`GET ${BASE}/game`]: LIST, [`GET ${BASE}/game/{gameId}`]: game({ state: 'partial', issue: { key: 'PROJ-4', issue_name: 'Audit log' } }) });

    const { data } = await setup().callJson('planningpoker_getGame', { gameId: 7 });

    expect(JSON.stringify(data)).not.toContain('s3cret');
    expect(data).toMatchObject({
      id: 7, description: 'Estimate the SSO stories', deck: 'fibonacci', cards: ['1', '2', '3', '5', '8', '?'],
      players: [{ name: 'Anna Berg' }, { name: 'Ben Ode' }], toEstimate: [{ key: 'PROJ-3', summary: 'Reset password' }], finishedRounds: 2,
      currentRound: { issue: { key: 'PROJ-4', summary: 'Audit log' }, state: 'partial', votesShown: false, voted: [{ name: 'Anna Berg' }], waitingFor: ['Ben Ode'] },
    });
    expect(JSON.stringify(data.currentRound)).not.toContain('"3"');
  });

  it('shows the current votes once the cards are shown', async () => {
    routeRequests({ [`GET ${BASE}/game`]: LIST, [`GET ${BASE}/game/{gameId}`]: game({ state: 'discussion', issue: { key: 'PROJ-4' } }) });

    const { data } = await setup().callJson('planningpoker_getGame', { gameId: 7 });

    expect(data.currentRound).toEqual({ issue: { key: 'PROJ-4' }, state: 'discussion', votesShown: true, voted: [{ name: 'Anna Berg', estimate: '3' }] });
  });

  it('refuses a game Planning Poker does not list for the user, without reading it', async () => {
    routeRequests({ [`GET ${BASE}/game`]: LIST, [`GET ${BASE}/game/{gameId}`]: game({}) });

    const result = await setup().callJson('planningpoker_getGame', { gameId: 99 });

    expect(result.success).toBe(false);
    expect(JSON.stringify(result)).toContain("doesn't show it to you");
    expect(sent(`${BASE}/game/{gameId}`)).toHaveLength(0);
  });

  it('reads finished rounds with every vote, the accepted estimate and the duration', async () => {
    routeRequests({ [`GET ${BASE}/game`]: LIST, [`GET ${BASE}/game/{gameId}`]: game({}) });

    const { data } = await setup().callJson('planningpoker_getRounds', { gameId: 7, issueKey: 'proj-1' });

    expect(data).toEqual({
      gameId: 7, game: 'Sprint 42 refinement', total: 1,
      rounds: [{
        issue: { key: 'PROJ-1', summary: 'Log in with SSO', link: 'https://jira.example.com/browse/PROJ-1' }, acceptedEstimate: '5',
        votes: [{ name: 'Anna Berg', estimate: '5' }, { name: 'Ben Ode', estimate: '8' }], didNotVote: ['Cara Diaz'],
        startedAt: 'Mon Nov 30 10:00:00 UTC 2026', finishedAt: 'Mon Nov 30 10:03:30 UTC 2026', durationSeconds: 210,
      }],
    });
  });

  it('finds an issue across the most recently updated games', async () => {
    routeRequests({
      [`GET ${BASE}/game`]: LIST,
      [`GET ${BASE}/game/{gameId}`]: (options: RequestOptions) => (options.path?.gameId === 7 ? game({ issue: { key: 'PROJ-3' }, state: 'new' }) : { ...listed(9, 'Backlog grooming'), archiveRounds: '[]' }),
    });

    const { data } = await setup().callJson('planningpoker_findIssueEstimates', { issueKey: 'PROJ-3', maxGames: 1 });

    expect(sent(`${BASE}/game/{gameId}`).map((options) => options.path?.gameId)).toEqual([9]);
    expect(data).toEqual({ issueKey: 'PROJ-3', gamesSearched: 1, gamesNotSearched: 1, games: [] });

    mockedRequest.mockClear();
    const all = await setup().callJson('planningpoker_findIssueEstimates', { issueKey: 'PROJ-3' });
    expect(all.data.games).toEqual([{ gameId: 7, game: 'Sprint 42 refinement', state: 'active', stillToEstimate: true, inCurrentRound: true, rounds: [] }]);
  });

  it('explains a 404', async () => {
    routeRequests({ [`GET ${BASE}/game`]: Object.assign(new Error('404'), { status: 404 }) });

    const result = await setup().callJson('planningpoker_getGames', {});

    expect(JSON.stringify(result)).toContain('Planning Poker is installed');
  });
});
