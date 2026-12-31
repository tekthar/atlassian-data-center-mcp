import { IssueService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { viewableBoard } from '../board-access.js';
import { browsableIssue, issuesShown } from '../issue-access.js';
import { boardFilterId, boardThemes, shownBoard } from './board-data.js';
import { callEasyAgileRoadmaps } from './client.js';
import { DEFAULT_ISSUES, MAX_BOARDS } from './schemas.js';
import { barOf, barsIn, boardIdOf, defined, nonEmpty, positive, type Json, type Theme } from './shape.js';

/*
 * The app's issue search runs the JQL it is given as the signed-in user and reads the issues' properties, so it finds
 * only issues the caller may see; the tools also name an issue only when Jira's own search finds it for them. A board's
 * scheduled issues are those of its filter whose `EA-schedules` property the app indexed, which it writes for an issue
 * scheduled on any board. An issue's bars on other boards are given only for boards Jira Software shows the caller.
 */
const SCHEDULES = 'ear-schedules';

/** A page of the issues of a board's filter that have bars, each with its `ear-schedules` property. */
function scheduledIssues(boardId: string, filterId: string, startAt: number, maxResults: number) {
  return callEasyAgileRoadmaps<Json>('/issues/properties', {
    query: {
      jql: `filter = ${filterId} AND issue.property[EA-schedules].tags is not empty`, properties: SCHEDULES,
      startAt, maxResults,
    },
  }, `the scheduled issues of board ${boardId}`);
}

export async function listScheduledIssues(args: { boardId: number; startAt?: number; maxResults?: number }) {
  const board = await shownBoard(args.boardId);
  const [filterId, themes] = await Promise.all([boardFilterId(board.id), boardThemes(board.id)]);
  const startAt = args.startAt ?? 0;
  const answer = await scheduledIssues(board.id, filterId, startAt, args.maxResults ?? DEFAULT_ISSUES);
  const rows = asArray(answer.issues).map(asRecord);
  const shown = await issuesShown(rows.map((row) => row.id));
  const issues = rows.flatMap((row) => {
    const view = shown.get(String(row.id));
    const bars = barsIn(asRecord(row.properties)[SCHEDULES]).filter((bar) => boardIdOf(bar) === board.id);
    return view && bars.length > 0 ? [{ ...view, bars: bars.map((bar) => barOf(bar, themes)) }] : [];
  });
  const onBoard = rows.filter((row) => shown.has(String(row.id))).length;
  return defined({
    boardId: board.id, board: board.name, total: typeof answer.total === 'number' ? answer.total : undefined, startAt,
    issues, issuesHidden: positive(rows.length - onBoard), issuesOnOtherBoardsOnly: positive(onBoard - issues.length),
  });
}

/** An issue's `ear-schedules` property as Jira gives it to the caller; nothing when the issue has none. */
async function issueBars(issueKey: string): Promise<Json[]> {
  try {
    return barsIn(asRecord(await IssueService.getProperty3(SCHEDULES, issueKey)).value);
  } catch (error) {
    if (asRecord(error).status === 404) return [];
    throw error;
  }
}

/** The boards among `ids` that Jira Software shows the caller, with their themes. */
async function boardsShown(ids: string[]): Promise<Map<string, { name?: string; themes: Theme[] }>> {
  const boards = await Promise.all(ids.map(async (id) => {
    const board = await viewableBoard(id);
    return board ? [id, { name: board.name, themes: await boardThemes(board.id) }] as const : undefined;
  }));
  return new Map(boards.filter((entry) => entry !== undefined));
}

export async function getIssueSchedule(args: { issueKey: string }) {
  const issue = await browsableIssue(args.issueKey);
  const bars = await issueBars(issue.key);
  const ids = [...new Set(bars.map(boardIdOf).filter((id): id is string => id !== undefined))];
  const asked = ids.slice(0, MAX_BOARDS);
  const boards = await boardsShown(asked);
  const shownBars = bars.flatMap((bar) => {
    const id = boardIdOf(bar);
    const board = id === undefined ? undefined : boards.get(id);
    return board ? [{ boardId: id, board: board.name, ...barOf(bar, board.themes) }] : [];
  });
  return defined({
    issueKey: issue.key, summary: issue.summary, bars: nonEmpty(shownBars),
    boardsHidden: positive(asked.length - boards.size), boardsNotRead: positive(ids.length - asked.length),
  });
}
