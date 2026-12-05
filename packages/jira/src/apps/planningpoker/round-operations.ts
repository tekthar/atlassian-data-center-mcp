import { asRecord } from '../../tools/context.js';
import { callPlanningPoker } from './client.js';
import { gameIdOf, openGame, visibleGames } from './game-operations.js';
import { defined, describeIssue, describePlayer, hasVoted, issueKeyOf, parsed, parsedList, text } from './shape.js';

/*
 * A game's finished rounds are its `archiveRounds`: each the issue estimated, every player's vote, the `estimate` the
 * team accepted, and when the round started and finished. These are the rounds Planning Poker's own export reads.
 */

type JsonRecord = Record<string, unknown>;

const secondsBetween = (from: unknown, to: unknown) => {
  const start = typeof from === 'string' ? Date.parse(from) : Number.NaN;
  const end = typeof to === 'string' ? Date.parse(to) : Number.NaN;
  return Number.isFinite(start) && Number.isFinite(end) && end >= start ? Math.round((end - start) / 1000) : undefined;
};

function describeRound(value: unknown) {
  const round = asRecord(value);
  const players = parsedList(round.players);
  return defined({
    issue: describeIssue(round.issue),
    acceptedEstimate: typeof round.estimate === 'string' || typeof round.estimate === 'number' ? String(round.estimate) : undefined,
    votes: players.filter(hasVoted).map((player) => describePlayer(player, true)),
    didNotVote: players.filter((player) => !hasVoted(player)).map((player) => describePlayer(player, false).name),
    startedAt: round.startedAt,
    finishedAt: round.finishedAt,
    durationSeconds: secondsBetween(round.startedAt, round.finishedAt),
  });
}

const roundsFor = (game: JsonRecord, issueKey?: string) =>
  parsedList(game.archiveRounds).filter((round) => !issueKey || issueKeyOf(asRecord(round).issue) === issueKey.toUpperCase());

/** A game's finished rounds, optionally only one issue's, oldest first as Planning Poker keeps them. */
export async function getRounds(gameId: number, issueKey?: string) {
  const game = await openGame(gameId);
  const rounds = roundsFor(game, issueKey);
  return defined({ gameId, game: text(game.name, 200), total: rounds.length, rounds: rounds.map(describeRound) });
}

function issueInGame(game: JsonRecord, issueKey: string) {
  const key = issueKey.toUpperCase();
  const queued = parsedList(game.toEstimate).some((issue) => issueKeyOf(issue) === key);
  const current = issueKeyOf(asRecord(parsed(game.currentRound)).issue) === key;
  const rounds = roundsFor(game, key);
  if (!queued && !current && !rounds.length) return undefined;
  return defined({
    gameId: gameIdOf(game),
    game: text(game.name, 200),
    state: game.state,
    stillToEstimate: queued || undefined,
    inCurrentRound: current || undefined,
    rounds: rounds.map(describeRound),
  });
}

/** How an issue was estimated across the games Planning Poker shows the user, most recently updated first. */
export async function findIssueEstimates(issueKey: string, maxGames = 10) {
  const { games } = await visibleGames();
  const recent = [...games].sort((a, b) => Number(b.updated ?? 0) - Number(a.updated ?? 0)).slice(0, maxGames);
  const found = [];
  for (const listed of recent) {
    const gameId = gameIdOf(listed);
    const game = asRecord(await callPlanningPoker({ method: 'GET', url: '/game/{gameId}', path: { gameId } }, `Game ${gameId}`));
    const match = issueInGame(game, issueKey);
    if (match) found.push(match);
  }
  return defined({
    issueKey: issueKey.toUpperCase(),
    gamesSearched: recent.length,
    gamesNotSearched: games.length > recent.length ? games.length - recent.length : undefined,
    games: found,
  });
}
