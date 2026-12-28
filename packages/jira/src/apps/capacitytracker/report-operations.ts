import { asArray, asRecord } from '../../tools/context.js';
import { viewableBoard, type BoardView } from '../board-access.js';
import { mayBrowse } from '../browse-access.js';
import { displayNames, type People } from '../people.js';
import { callCapacityTracker } from './client.js';
import { PLANNED_BY, authorRefs, authorsOf, defined, idOf, named, text } from './shape.js';

/*
 * GET /multi-project lists the multi-project reports saved, each with the boards it covers: the board's id, name and
 * project key, and whether it takes all of the board's sprints or versions, the active ones or a chosen few. The app
 * checks its own permission to manage multi-project reports only when an administrator turns its permission checks
 * on, and never whether the caller may see a board. The tools name a board only when Jira Software shows it to the
 * caller, by the name Jira gives it, and its project only when they may browse it; a report none of whose boards they
 * may see is counted, not listed.
 */
type Json = Record<string, unknown>;

const WORK_PERIODS = new Map([['All', 'all'], ['ActiveOnly', 'active only'], ['CustomSelection', 'chosen']]);
const PROJECT_KEY = /^[A-Z][A-Z0-9_]{0,254}$/;

const projectKeyOf = (value: unknown) => {
  const key = text(value, 255)?.toUpperCase();
  return key && PROJECT_KEY.test(key) ? key : undefined;
};

const distinct = (values: (string | undefined)[]) =>
  [...new Set(values.filter((value): value is string => value !== undefined))];

async function boardsShown(boards: Json[]): Promise<ReadonlyMap<string, BoardView>> {
  const ids = distinct(boards.map((board) => idOf(board.boardId)));
  const views = await Promise.all(ids.map(async (id) => [id, await viewableBoard(id)] as const));
  return new Map(views.filter((entry): entry is readonly [string, BoardView] => entry[1] !== undefined));
}

async function projectsBrowsable(boards: Json[]): Promise<ReadonlySet<string>> {
  const keys = distinct(boards.map((board) => projectKeyOf(board.projectKey)));
  const browsable = await Promise.all(keys.map(async (key) => ((await mayBrowse({ key })) ? key : undefined)));
  return new Set(distinct(browsable));
}

interface Visible { boards: ReadonlyMap<string, BoardView>; projects: ReadonlySet<string>; people: People }

function boardOf(setting: Json, board: BoardView, projects: ReadonlySet<string>) {
  const key = projectKeyOf(setting.projectKey);
  const workPeriods = named(WORK_PERIODS, setting.boardSettingsType);
  const ids = asArray(setting.workPeriodIds).map(idOf).filter((id) => id !== undefined);
  return defined({
    boardId: board.id, board: board.name, projectKey: key && projects.has(key) ? key : undefined,
    plannedIn: named(PLANNED_BY, setting.boardType), workPeriods,
    workPeriodIds: workPeriods === 'chosen' && ids.length > 0 ? ids : undefined,
  });
}

/** A report with the boards the caller may see; nothing when it covers boards and they may see none. */
function reportOf(report: Json, visible: Visible) {
  const settings = asArray(report.settings).map(asRecord);
  const boards = settings.flatMap((setting) => {
    const board = visible.boards.get(idOf(setting.boardId) ?? '');
    return board ? [boardOf(setting, board, visible.projects)] : [];
  });
  if (settings.length > 0 && boards.length === 0) return undefined;
  return defined({
    id: text(report.reportId, 60), name: text(report.name), ...authorsOf(report, visible.people),
    boards, boardsHidden: settings.length - boards.length || undefined,
  });
}

export const nameMatches = (value: Json, name?: string) =>
  !name || (text(value.name, 1000)?.toLowerCase().includes(name.toLowerCase()) ?? false);

/** The multi-project reports saved, each with the boards Jira Software shows the caller. */
export async function listMultiProjectReports({ name }: { name?: string }) {
  const answer = await callCapacityTracker('/multi-project', {}, 'Capacity Tracker\'s multi-project reports');
  const reports = asArray(answer).map(asRecord).filter((report) => nameMatches(report, name));
  const settings = reports.flatMap((report) => asArray(report.settings).map(asRecord));
  const [boards, projects, people] = await Promise.all([
    boardsShown(settings), projectsBrowsable(settings), displayNames(reports.flatMap(authorRefs)),
  ]);
  const listed = reports.map((report) => reportOf(report, { boards, projects, people }))
    .filter((report) => report !== undefined);
  return defined({ total: listed.length, reports: listed, reportsHidden: reports.length - listed.length || undefined });
}
