import type { ChartChoice } from './schemas.js';

/*
 * WBS Gantt-Chart names a chart by its filter parameter (FilterFactory.createFilter): PROJ_<project key> for a
 * project, a saved filter's id, BOARD_<id> for a WBS Gantt board, and -1 for the signed-in user's own issues.
 */

export const defined = (entries: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== undefined && value !== null && value !== ''));

const choicesMade = (choice: ChartChoice) =>
  [choice.projectKey, choice.filterId, choice.boardId, choice.myIssues ? true : undefined].filter((value) => value !== undefined);

/** Says what's wrong with the chart choice, or nothing when exactly one chart is named. */
export function chartChoiceProblem(choice: ChartChoice): string | undefined {
  const count = choicesMade(choice).length;
  if (count === 1) return undefined;
  return count === 0
    ? 'Name the chart: projectKey, filterId, boardId or myIssues: true.'
    : 'Name one chart only: projectKey, filterId, boardId or myIssues: true.';
}

/** WBS Gantt-Chart's filter parameter for the chart. */
export function chartFilter(choice: ChartChoice): string {
  if (choice.projectKey) return `PROJ_${choice.projectKey.toUpperCase()}`;
  if (choice.filterId) return String(choice.filterId);
  if (choice.boardId) return `BOARD_${choice.boardId}`;
  return '-1';
}

/** The chart as the answer names it. */
export function describeChart(choice: ChartChoice) {
  if (choice.projectKey) return { projectKey: choice.projectKey.toUpperCase() };
  if (choice.filterId) return { filterId: choice.filterId };
  if (choice.boardId) return { boardId: choice.boardId };
  return { myIssues: true };
}
