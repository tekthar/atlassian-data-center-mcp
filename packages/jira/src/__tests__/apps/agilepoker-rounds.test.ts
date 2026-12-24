import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import {
  ISSUE, JIRA_ROUTES, REFINEMENT, ROUNDS, SEARCH, SESSION, calls, mockedRequest, routeRequests, setup,
} from './agilepoker-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

/*
 * Session 31 has two rounds. Round 501 has ended: three people voted on TEAM-1, whose estimate was saved, and Jane
 * voted on SEC-4, which Jira doesn't show the caller. Round 502 is still open; the caller runs the session, so the
 * app gives them Jane's vote and comment on TEAM-2 already, which the tools hold back until the round ends.
 */
const vote = (userKey: string, selectedVote: string, voteComment = '', canSeeIssue = true) => ({
  userName: null, userKey, hasVoted: selectedVote !== '', canSeeIssue, selectedVote, voteComment, issueId: null,
});
const ENDED = {
  id: 501, startTimestamp: Date.UTC(2026, 11, 1, 9), endTimestamp: Date.UTC(2026, 11, 1, 10),
  issuesWithEstimationSaved: [20001],
  issueVotes: {
    20001: { JIRAUSER10: vote('JIRAUSER10', '5', 'Like the login page'), JIRAUSER11: vote('JIRAUSER11', '8'),
      JIRAUSER99: vote('JIRAUSER99', '3') },
    40004: { JIRAUSER10: vote('JIRAUSER10', '13', 'Secret project') },
  },
};
const OPEN = {
  id: 502, startTimestamp: Date.UTC(2026, 11, 8, 9), endTimestamp: null, issuesWithEstimationSaved: [],
  issueVotes: {
    20002: { JIRAUSER10: vote('JIRAUSER10', '3', 'Not shown yet'), JIRAUSER11: vote('JIRAUSER11', '', '', false) },
    30007: {},
  },
};
const ROUTES = { ...JIRA_ROUTES, [SESSION]: REFINEMENT, [ROUNDS]: [OPEN, ENDED] };

describe('Agile Poker rounds', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('gives votes and comments once a round has ended, and before then only how many voted', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('agilepoker_getRounds', { sessionId: 31 });

    expect(data).toEqual({
      sessionId: '31', name: 'Sprint 12 refinement', total: 2,
      rounds: [
        {
          roundId: '501', startedAt: '2026-12-01T09:00:00.000Z', endedAt: '2026-12-01T10:00:00.000Z', votesShown: true,
          issues: [{
            issueKey: 'TEAM-1', summary: 'Sign in', estimateSaved: true, votesCast: 3,
            votes: [{ name: 'Jane Doe', vote: '5', comment: 'Like the login page' }, { name: 'Ravi Patel', vote: '8' },
              { vote: '3' }],
          }],
          issuesHidden: 1,
        },
        {
          roundId: '502', startedAt: '2026-12-08T09:00:00.000Z', votesShown: false,
          issues: [
            { issueKey: 'TEAM-2', summary: 'Password reset', votesCast: 1, couldNotSeeIssue: 1 },
            { issueKey: 'LIB-7', summary: 'Shared auth rule', votesCast: 0 },
          ],
        },
      ],
    });
    expect(calls(SEARCH)[0][1].body).toMatchObject({ jql: 'id in (20001, 40004, 20002, 30007)' });
    expect(JSON.stringify(data)).not.toMatch(/SEC-4|40004|Secret|Not shown yet|JIRAUSER|"13"/);
  });

  it('reads only the rounds that estimated an issue, once Jira shows the caller that issue', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('agilepoker_getRounds', { sessionId: 31, issueKey: 'team-2' });

    expect(data).toEqual({
      sessionId: '31', name: 'Sprint 12 refinement', total: 1,
      rounds: [{
        roundId: '502', startedAt: '2026-12-08T09:00:00.000Z', votesShown: false,
        issues: [{ issueKey: 'TEAM-2', summary: 'Password reset', votesCast: 1, couldNotSeeIssue: 1 }],
      }],
    });
    expect(calls(ISSUE)[0][1].path).toMatchObject({ issueIdOrKey: 'team-2' });
  });

  it('asks the app for no rounds about an issue Jira doesn\'t show the caller', async () => {
    routeRequests(ROUTES);

    expect((await setup().callJson('agilepoker_getRounds', { sessionId: 31, issueKey: 'SEC-4' })).error)
      .toContain('Jira found no issue SEC-4, or you may not browse it.');
    expect(calls(ROUNDS)).toHaveLength(0);
  });

  it('reads the most recent rounds, counting the older ones', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('agilepoker_getRounds', { sessionId: 31, limit: 1 });

    expect(data).toMatchObject({ total: 2, roundsNotRead: 1, rounds: [{ roundId: '502' }] });
  });

  it('never calls the reads that write: the live state of a session or its latest round', async () => {
    routeRequests(ROUTES);

    await setup().callJson('agilepoker_getRounds', { sessionId: 31 });

    const urls = mockedRequest.mock.calls.map((call) => String(call[1].url));
    expect(urls.some((url) => url.includes('pokerState') || url.includes('/session/async/'))).toBe(false);
    const appCalls = mockedRequest.mock.calls.filter((call) => String(call[1].url).startsWith('/pokerng/'));
    expect(appCalls.map((call) => call[1].method)).toEqual(['GET', 'GET']);
    expect(mockedRequest.mock.calls.filter((call) => call[1].method !== 'GET').map((call) => call[1].url))
      .toEqual(['/api/2/search']);
  });
});
