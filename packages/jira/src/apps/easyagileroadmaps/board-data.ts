import { BoardService } from '../../jira-client/index.js';
import { asRecord } from '../../tools/context.js';
import { viewableBoard, type BoardView } from '../board-access.js';
import { idOf, markersIn, themesIn, type Json, type Theme } from './shape.js';

/*
 * The app keeps a board's roadmap in the board's own properties, so the tools read them with Jira Software's board API,
 * as the caller: it answers 404 for a board they may not see and for a property the board doesn't have. Every tool
 * about a board asks Jira for the board first, and a board the caller may not see reads as one that isn't there.
 */
const THEMES = 'EA-themes';
const OLDER_THEMES = 'ear-themes';
const MARKERS = 'ear-markers';

/** The board, when Jira Software shows it to the caller; any other is answered as not found. */
export async function shownBoard(boardId: number): Promise<BoardView> {
  const board = await viewableBoard(boardId);
  if (!board) throw new Error(`Jira Software found no board ${boardId}, or you may not see it.`);
  return board;
}

/** A board property's value; nothing when the board doesn't have it. */
async function boardProperty(boardId: string, key: string): Promise<unknown> {
  try {
    return asRecord(await BoardService.getProperty(key, boardId)).value;
  } catch (error) {
    if (asRecord(error).status === 404) return undefined;
    throw error;
  }
}

/** A board's roadmap themes, from its current property or, when it has none, the one older roadmaps kept. */
export async function boardThemes(boardId: string): Promise<Theme[]> {
  const current = await boardProperty(boardId, THEMES);
  return themesIn(current === undefined ? await boardProperty(boardId, OLDER_THEMES) : current);
}

/** A board's roadmap markers, from their own property or, when it has none, the themes property older roadmaps kept. */
export async function boardMarkers(boardId: string): Promise<Json[]> {
  const current = await boardProperty(boardId, MARKERS);
  return markersIn(current === undefined ? asRecord(await boardProperty(boardId, OLDER_THEMES)).markers : current);
}

/** The id of the filter a board shows, as Jira Software gives it to the caller. */
export async function boardFilterId(boardId: string): Promise<string> {
  const id = idOf(asRecord(asRecord(await BoardService.getConfiguration(Number(boardId))).filter).id);
  if (!id) throw new Error(`Jira Software gave no filter for board ${boardId}.`);
  return id;
}
