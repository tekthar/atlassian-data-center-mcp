import { BoardService } from '../jira-client/index.js';
import { asRecord } from '../tools/context.js';

/*
 * Some apps keep data for a Jira Software board and answer about any board id without asking whether the caller may
 * see the board. Jira Software's board API answers as the caller: 404 for a board they may not see, which is a board
 * whose filter isn't shared with them.
 */

/** A board Jira Software shows the caller. */
export interface BoardView { id: string; name?: string }

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

/** The board, when Jira Software shows it to the caller; nothing for one it doesn't show them or that isn't there. */
export async function viewableBoard(boardId: number | string): Promise<BoardView | undefined> {
  const id = Number(boardId);
  if (!Number.isSafeInteger(id) || id <= 0) return undefined;
  try {
    const board = asRecord(await BoardService.getBoard(id));
    return { id: String(board.id ?? id), name: text(board.name) };
  } catch (error) {
    if ([400, 404].includes(asRecord(error).status as number)) return undefined;
    throw error;
  }
}
