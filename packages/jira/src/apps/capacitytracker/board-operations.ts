import { asArray, asRecord } from '../../tools/context.js';
import { viewableBoard } from '../board-access.js';
import { issueKeysShown, type Shown } from '../issue-access.js';
import { displayNames, type People } from '../people.js';
import { callCapacityTracker, isServerError } from './client.js';
import {
  MODES, PLANNED_BY, UNASSIGNED, defined, idOf, itemKeys, named, rowOf, rowRef, text, texts, workPeriodOf,
} from './shape.js';

/*
 * GET /time-tracker/board/{boardId}/consolidated?activeOnly= reports on each of a board's active and future sprints
 * or versions, and only reads. It checks that the caller holds the app's own permission in the board's projects only
 * when an administrator turns its permission checks on, so the tools first ask Jira Software whether the caller may
 * see the board. The app searches for the issues as the caller, and the tools name an issue only when Jira's search
 * finds it for them too. GET .../work-period/{id}/report, the one-sprint report, can save the board's settings, so the
 * tools never call it and filter the consolidated report instead.
 */
type Json = Record<string, unknown>;

export interface BoardCapacityArgs { boardId: number; activeOnly?: boolean; workPeriodId?: number }

async function consolidatedReport(boardId: number, activeOnly: boolean): Promise<Json> {
  try {
    return asRecord(await callCapacityTracker('/time-tracker/board/{boardId}/consolidated',
      { path: { boardId }, query: { activeOnly } }, `Capacity Tracker's report for board ${boardId}`));
  } catch (error) {
    if (!isServerError(error)) throw error;
    throw new Error(`Capacity Tracker couldn't report on board ${boardId} (500). It reports on boards that plan in `
      + 'sprints, or in versions for Kanban boards, with an active or future one.');
  }
}

const periodId = (value: unknown) => idOf(asRecord(asRecord(value).workPeriod).id);

function chosenPeriods(report: Json, boardId: number, workPeriodId?: number): Json[] {
  const periods = asArray(report.workPeriodReports).map(asRecord);
  if (workPeriodId === undefined) return periods;
  const chosen = periods.filter((period) => periodId(period) === String(workPeriodId));
  if (chosen.length > 0) return chosen;
  throw new Error(`Capacity Tracker has no report for sprint or version ${workPeriodId} on board ${boardId}. Leave `
    + 'workPeriodId out to see the board\'s active and future sprints or versions.');
}

/** A sprint's or version's report: the people Jira shows the caller, and how many it doesn't. */
function periodOf(period: Json, people: People, shown: Shown) {
  const rows = asArray(period.remainingEstimates);
  const kept = rows.map((row) => rowOf(row, people, shown)).filter((row) => row !== undefined);
  return defined({
    ...workPeriodOf(period.workPeriod), template: text(asRecord(period.template).name),
    people: kept, peopleHidden: rows.length - kept.length || undefined,
  });
}

const otherPeriods = (report: Json, reported: Json[]) => {
  const ids = new Set(reported.map(periodId));
  const others = asArray(report.availableWorkPeriods).filter((period) => !ids.has(idOf(asRecord(period).id)));
  return others.length > 0 ? others.map(workPeriodOf) : undefined;
};

/** The board's capacity report, once Jira Software shows the caller the board. */
export async function getBoardCapacity({ boardId, activeOnly = false, workPeriodId }: BoardCapacityArgs) {
  const board = await viewableBoard(boardId);
  if (!board) throw new Error(`Board ${boardId} was not found, or Jira doesn't show it to you.`);
  const report = await consolidatedReport(boardId, activeOnly);
  const periods = chosenPeriods(report, boardId, workPeriodId);
  const rows = periods.flatMap((period) => asArray(period.remainingEstimates));
  const refs = rows.map(rowRef).filter((ref): ref is string => ref !== undefined && ref !== UNASSIGNED);
  const [people, shown] = await Promise.all([displayNames(refs), issueKeysShown(rows.flatMap(itemKeys))]);
  const team = asRecord(report.teamGeneralSettings);
  return defined({
    boardId: board.id, board: board.name, plannedIn: named(PLANNED_BY, report.boardType),
    capacityIn: named(MODES, report.capacityMode), teamWorkingDays: texts(team.workingDays, 20),
    teamDaysOff: texts(team.daysOff, 40), workPeriods: periods.map((period) => periodOf(period, people, shown)),
    otherWorkPeriods: workPeriodId === undefined ? otherPeriods(report, periods) : undefined,
  });
}
