import { asArray, asRecord } from '../../tools/context.js';
import { callPlanningPoker } from './client.js';
import { defined, describeIssue, describePlayer, hasVoted, isoTime, parsed, parsedList, text } from './shape.js';

/*
 * GET /game answers { games, gamesCount }: the games the user may see, newest first, and how many games are active
 * on the instance. With fromDate and toDate (yyyy-mm-dd) it keeps the games updated between them. GET /game/{id}
 * answers one game in full. A current round's `state` is `new`, `partial` once someone has voted, and `discussion`
 * once the cards are shown; Planning Poker hides the votes until then, and so do these tools.
 */

type JsonRecord = Record<string, unknown>;

const REVEALED_STATES = new Set(['discussion', 'finished']);

export interface GameFilters {
  updatedFrom?: string;
  updatedTo?: string;
  state?: 'active' | 'finished';
  name?: string;
  limit?: number;
}

export const gameIdOf = (game: JsonRecord) => Number(game.id ?? game.ID);

/** The games Planning Poker shows the signed-in user, with how many games are active on the instance. */
export async function visibleGames(updatedFrom?: string, updatedTo?: string) {
  const dates = updatedFrom && updatedTo ? { fromDate: updatedFrom, toDate: updatedTo } : {};
  const answer = asRecord(await callPlanningPoker({ method: 'GET', url: '/game', query: dates }, 'The game list'));
  return { games: asArray(answer.games).map(asRecord), activeGames: answer.gamesCount };
}

function describeListGame(game: JsonRecord) {
  return defined({
    id: gameIdOf(game),
    name: text(game.name, 200),
    state: game.state,
    private: game.private === true || game.isPrivate === true ? true : undefined,
    jql: game.jql,
    adminKey: game.admin,
    creatorKey: game.creator,
    created: isoTime(game.created),
    updated: isoTime(game.updated),
    url: game.shareGameUrl,
  });
}

/** The visible games, filtered by state and name, most recently created first. */
export async function getGames({ updatedFrom, updatedTo, state, name, limit = 25 }: GameFilters) {
  if (Boolean(updatedFrom) !== Boolean(updatedTo)) throw new Error('Give updatedFrom and updatedTo together.');
  const { games, activeGames } = await visibleGames(updatedFrom, updatedTo);
  const needle = name?.toLowerCase();
  const kept = games
    .filter((game) => !state || game.state === state)
    .filter((game) => !needle || String(game.name ?? '').toLowerCase().includes(needle));
  return defined({ total: kept.length, activeGamesOnInstance: activeGames, games: kept.slice(0, limit).map(describeListGame) });
}

/** One game, after checking Planning Poker shows it to the signed-in user, as GET /game/{id} doesn't. */
export async function openGame(gameId: number): Promise<JsonRecord> {
  const { games } = await visibleGames();
  if (!games.some((game) => gameIdOf(game) === gameId)) {
    throw new Error(`Game ${gameId} was not found, or Planning Poker doesn't show it to you. Find games with planningpoker_getGames.`);
  }
  return asRecord(await callPlanningPoker({ method: 'GET', url: '/game/{gameId}', path: { gameId } }, `Game ${gameId}`));
}

function describeCurrentRound(game: JsonRecord) {
  const round = asRecord(parsed(game.currentRound));
  const state = typeof round.state === 'string' ? round.state : undefined;
  const revealed = state !== undefined && REVEALED_STATES.has(state);
  const voters = asArray(round.players).length ? asArray(round.players) : parsedList(game.players);
  const issue = describeIssue(round.issue);
  if (!issue.key && !state) return undefined;
  return defined({
    issue: issue.key ? issue : undefined,
    state,
    votesShown: revealed,
    voted: voters.filter(hasVoted).map((player) => describePlayer(player, revealed)),
    waitingFor: revealed ? undefined : voters.filter((player) => !hasVoted(player)).map((player) => describePlayer(player, false).name),
  });
}

/** One game: its issues still to estimate, its players and the current round, without votes not yet shown. */
export async function getGame(gameId: number) {
  const game = await openGame(gameId);
  return defined({
    ...describeListGame(game),
    description: text(game.description),
    deck: game.deckType,
    cards: parsedList(game.availableCards).map(String),
    players: parsedList(game.players).map((player) => describePlayer(player, false)),
    toEstimate: parsedList(game.toEstimate).map(describeIssue),
    currentRound: describeCurrentRound(game),
    finishedRounds: parsedList(game.archiveRounds).length,
    firstRoundAt: isoTime(game.firstRoundAt),
    lastRoundAt: isoTime(game.lastRoundAt),
  });
}
