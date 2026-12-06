import { mapWithConcurrency } from '../../tools/analytics-loaders.js';
import { actionItemsOf, describeRetroSummary, groupNamesOf, openRetro, retroSummaries } from './retro-operations.js';
import { describeItem, idOf } from './shape.js';

/*
 * TeamRhythm's own action list, GET /actionItems, saves each linked action item's status to match its Jira issue
 * (Complete once the issue is done, Open otherwise) before answering, so these tools read the action items from the
 * board's retros instead. A linked item's status can therefore lag its issue until someone opens TeamRhythm's list.
 */

type JsonRecord = Record<string, unknown>;
type StatusFilter = 'open' | 'complete' | 'all';

export const DEFAULT_RETROS_SCANNED = 10;
const PARALLEL_READS = 4;

const statusOf = (item: JsonRecord) => (String(item.status ?? 'Open').toLowerCase() === 'complete' ? 'complete' : 'open');

function actionItemsIn(retro: JsonRecord, status: StatusFilter) {
  const groupNames = groupNamesOf(retro);
  const { id, name } = describeRetroSummary(retro);
  return actionItemsOf(retro)
    .filter((item) => status === 'all' || statusOf(item) === status)
    .map((item) => ({ retro: { id, name }, ...describeItem(item, groupNames) }));
}

/** The action items raised in a board's newest retros, newest retro first. */
export async function getActionItems(boardId: number, status: StatusFilter = 'open', maxRetros = DEFAULT_RETROS_SCANNED) {
  const summaries = await retroSummaries(boardId, maxRetros);
  const retroIds = summaries.map(idOf).filter((id): id is number => id !== undefined);
  const retros = await mapWithConcurrency(retroIds, PARALLEL_READS, openRetro);
  const actionItems = retros.flatMap((retro) => actionItemsIn(retro, status));
  return {
    boardId,
    status,
    retrosSearched: retros.length,
    olderRetrosMayExist: summaries.length === maxRetros,
    total: actionItems.length,
    actionItems,
  };
}
