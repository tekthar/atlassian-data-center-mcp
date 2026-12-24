import { asArray, asRecord } from '../../tools/context.js';
import { browsableIssue, issueIdOf, issuesShown, type IssueView, type Shown } from '../issue-access.js';
import { displayNames, type People } from '../people.js';
import { callAgilePoker } from './client.js';
import { DEFAULT_ROUNDS } from './schemas.js';
import { defined, idOf, isoTime, personRef, text } from './shape.js';
import { openSession } from './session-operations.js';

/*
 * GET /session/scoped/{id}/rounds answers every round of a session, of any kind, as `{id, startTimestamp,
 * endTimestamp, issuesWithEstimationSaved, issueVotes}`, where issueVotes maps each issue id in the round to its
 * votes by user key: whether the person voted, whether they could see the issue, their vote and comment. The app
 * gives a vote's value to everyone once the round has ended, and before then only to the session's scrum masters
 * and to the person who cast it. The tools give votes and comments only once the round has ended, and before then
 * only how many have voted. A round can hold issues of several projects, so an issue is named only when Jira's
 * search finds it for the caller, and the others are counted.
 */

type Json = Record<string, unknown>;

const votesOf = (round: Json, issueId: string) => Object.entries(asRecord(asRecord(round.issueVotes)[issueId]))
  .map(([userKey, vote]) => ({ ref: personRef(vote) ?? userKey, vote: asRecord(vote) }));

/** Every issue id a round names: those with votes and those whose estimate was saved. */
const issueIdsOf = (round: Json) => [...new Set([...Object.keys(asRecord(round.issueVotes)),
  ...asArray(round.issuesWithEstimationSaved)].map(issueIdOf).filter((id): id is string => id !== undefined))];

const ended = (round: Json) => isoTime(round.endTimestamp) !== undefined;

function shapeIssue(round: Json, issueId: string, issue: IssueView, people: People) {
  const votes = votesOf(round, issueId);
  const cast = votes.filter(({ vote }) => vote.hasVoted === true);
  const saved = asArray(round.issuesWithEstimationSaved).map(issueIdOf).includes(issueId);
  return defined({
    issueKey: issue.key,
    summary: issue.summary,
    estimateSaved: saved || undefined,
    votesCast: cast.length,
    votes: ended(round) ? cast.map(({ ref, vote }) => defined({
      name: people.get(ref), vote: text(vote.selectedVote, 50), comment: text(vote.voteComment, 500),
    })) : undefined,
    couldNotSeeIssue: votes.filter(({ vote }) => vote.canSeeIssue === false).length || undefined,
  });
}

function shapeRound(round: Json, shown: Shown, people: People, onlyIssueId?: string) {
  const ids = issueIdsOf(round).filter((id) => !onlyIssueId || id === onlyIssueId);
  const visible = ids.filter((id) => shown.has(id));
  return defined({
    roundId: idOf(round.id),
    startedAt: isoTime(round.startTimestamp),
    endedAt: isoTime(round.endTimestamp),
    votesShown: ended(round),
    issues: visible.map((id) => shapeIssue(round, id, shown.get(id) as IssueView, people)),
    issuesHidden: ids.length - visible.length || undefined,
  });
}

/** The people who voted in the rounds that have ended, the only ones whose votes are shown. */
const votersOf = (rounds: Json[]) => rounds.filter(ended)
  .flatMap((round) => issueIdsOf(round).flatMap((id) => votesOf(round, id).map(({ ref }) => ref)));

export interface GetRoundsArgs { sessionId: number; issueKey?: string; limit?: number }

/** A session's most recent rounds, oldest first, optionally only those that estimated one issue. */
export async function getRounds({ sessionId, issueKey, limit = DEFAULT_ROUNDS }: GetRoundsArgs) {
  const session = await openSession(sessionId);
  const only = issueKey ? await browsableIssue(issueKey) : undefined;
  const answer = await callAgilePoker('/session/scoped/{sessionId}/rounds', { sessionId },
    `The rounds of session ${sessionId}`);
  const rounds = asArray(answer).map(asRecord)
    .filter((round) => !only || issueIdsOf(round).includes(only.id))
    .sort((a, b) => Number(idOf(a.id) ?? 0) - Number(idOf(b.id) ?? 0));
  const recent = rounds.slice(-limit);
  const [shown, people] = await Promise.all([issuesShown(recent.flatMap(issueIdsOf)), displayNames(votersOf(recent))]);
  return defined({
    sessionId: idOf(session.sessionId) ?? String(sessionId),
    name: text(session.name, 300),
    total: rounds.length,
    rounds: recent.map((round) => shapeRound(round, shown, people, only?.id)),
    roundsNotRead: rounds.length - recent.length || undefined,
  });
}
