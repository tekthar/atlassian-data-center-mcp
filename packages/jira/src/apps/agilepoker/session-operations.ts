import { asArray, asRecord } from '../../tools/context.js';
import { viewableBoard, type BoardView } from '../board-access.js';
import { issueKeyOf, issueKeysShown } from '../issue-access.js';
import { displayNames } from '../people.js';
import { callAgilePoker } from './client.js';
import { DEFAULT_SESSIONS } from './schemas.js';
import { defined, idOf, scrumMasterRefs, sessionPeople, shapeParticipant, shapeSession, text } from './shape.js';

/*
 * The tools ask Jira Software whether the caller may see a board before asking the app about the board's sessions or
 * settings. The app's list keeps the public sessions and the private ones the caller runs or takes part in; GET
 * /session/id/{id} refuses the others with a 403, even to a Jira administrator. The tools open a session only once
 * Jira Software shows the caller its board too, and name a reference issue only when Jira's search finds it for them.
 */

type Json = Record<string, unknown>;

const hiddenSession = (sessionId: number) => `Session ${sessionId} was not found, or Agile Poker or Jira doesn't show `
  + 'it to you. Find sessions with agilepoker_listSessions.';

async function boardOrRefuse(boardId: number): Promise<BoardView> {
  const board = await viewableBoard(boardId);
  if (!board) throw new Error(`Board ${boardId} was not found, or Jira doesn't show it to you.`);
  return board;
}

export interface ListSessionsArgs { boardId: number; state?: 'open' | 'closed'; limit?: number }

/** The board's sessions the app shows the caller, once Jira Software shows them the board. */
export async function listSessions({ boardId, state, limit = DEFAULT_SESSIONS }: ListSessionsArgs) {
  const board = await boardOrRefuse(boardId);
  const answer = await callAgilePoker('/session/board/{boardId}', { boardId }, `The sessions of board ${boardId}`);
  const kept = asArray(answer).map(asRecord)
    .filter((session) => (idOf(session.boardId) ?? board.id) === board.id)
    .filter((session) => !state || text(session.state)?.toLowerCase() === state);
  const page = kept.slice(0, limit);
  const people = await displayNames(page.flatMap(scrumMasterRefs));
  return defined({
    boardId: board.id, board: board.name, total: kept.length,
    sessions: page.map((session) => shapeSession(session, people)),
    sessionsNotListed: kept.length - page.length || undefined,
  });
}

/** A session the app shows the caller, on a board Jira Software shows them; both refusals read the same. */
export async function openSession(sessionId: number): Promise<Json> {
  const hidden = hiddenSession(sessionId);
  const answer = await callAgilePoker('/session/id/{sessionId}', { sessionId }, `Session ${sessionId}`, hidden);
  const session = asRecord(answer);
  if (!(await viewableBoard(idOf(session.boardId) ?? 0))) throw new Error(hidden);
  return session;
}

/** The session's three reference issues, by their position, named only when Jira's search finds them. */
async function referenceIssues(sessionId: number) {
  const answer = await callAgilePoker('/triangulation/referenceIssues/{sessionId}', { sessionId },
    `The reference issues of session ${sessionId}`, hiddenSession(sessionId));
  const slots = asArray(answer).map((key, index) => ({ position: index + 1, key: issueKeyOf(key) }))
    .filter((slot): slot is { position: number; key: string } => slot.key !== undefined);
  const shown = await issueKeysShown(slots.map((slot) => slot.key));
  const listed = slots.flatMap(({ position, key }) => {
    const issue = shown.get(key);
    return issue ? [defined({ position, issueKey: issue.key, summary: issue.summary })] : [];
  });
  return {
    referenceIssues: listed.length ? listed : undefined,
    referenceIssuesHidden: slots.length - listed.length || undefined,
  };
}

const flag = (value: unknown) => (typeof value === 'boolean' ? value : undefined);

/** One session: its participants by display name, how it votes, and its reference issues. */
export async function getSession({ sessionId }: { sessionId: number }) {
  const session = await openSession(sessionId);
  const [people, references] = await Promise.all([displayNames(sessionPeople(session)), referenceIssues(sessionId)]);
  const participants = asArray(session.participants).map((participant) => shapeParticipant(participant, people));
  const shown = participants.filter((participant) => participant !== undefined);
  return defined({
    ...shapeSession(session, people),
    participants: shown,
    participantsNotShown: participants.length - shown.length || undefined,
    estimationField: text(session.estimationFieldId, 100),
    resultSuggestion: text(session.resultSuggestion, 50),
    allowCustomValues: flag(session.allowCustomValues),
    displayAverage: flag(session.displayAverage),
    ...references,
  });
}

/** The board's estimation settings: its deck, sizing technique and the fields estimates go to. */
export async function getBoardSettings({ boardId }: { boardId: number }) {
  const board = await boardOrRefuse(boardId);
  const settings = asRecord(await callAgilePoker('/board/{boardId}/settings', { boardId },
    `The Agile Poker settings of board ${boardId}`));
  const deck = asArray(settings.voteValues).map(asRecord).flatMap((card) => {
    const value = text(card.value, 50);
    const name = text(card.name, 100);
    return value ? [defined({ value, name: name !== value ? name : undefined })] : [];
  });
  const fields = asArray(settings.fieldsIds).map((field) => text(field, 100)).filter((field) => field !== undefined);
  return defined({
    boardId: board.id, board: board.name, sizingTechnique: text(settings.sizingTechnique, 50),
    autoShowEstimates: flag(settings.autoShowVotes), deck, estimationFields: fields,
  });
}
