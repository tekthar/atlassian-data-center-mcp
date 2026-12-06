import { asArray, asRecord } from '../../tools/context.js';
import { callTeamRhythm, startTeamRhythmRequest } from './client.js';
import { defined, describeItem, idOf, isoTime, scalarText, text } from './shape.js';

/*
 * GET /retro?boardId=&maxResults= answers a board's retros newest first, as summaries without their cards. GET
 * /retro/{id} answers one in full once the user may view its board; TeamRhythm keeps the cards and groups back from
 * someone it doesn't count as taking part, who then sees only the action items. The action items are the cards in
 * the column flagged `isActionColumn`. GET /retro/{id}/moods answers the mood survey, { moodValue, userId } each.
 */

type JsonRecord = Record<string, unknown>;

export const DEFAULT_RETROS = 25;

/** A board's retros, newest first, as TeamRhythm's summaries. */
export async function retroSummaries(boardId: number, maxResults: number): Promise<JsonRecord[]> {
  const answer = await callTeamRhythm({ method: 'GET', url: '/retro', query: { boardId, maxResults } }, `Board ${boardId}`);
  return asArray(answer).map(asRecord);
}

export function describeRetroSummary(retro: JsonRecord) {
  return defined({
    id: idOf(retro),
    name: text(retro.name, 300),
    status: scalarText(retro.status),
    sprintId: retro.sprintId,
    template: scalarText(retro.templateId),
    created: isoTime(retro.createdAt),
    start: isoTime(retro.start),
    end: isoTime(retro.end),
    archivedByKey: scalarText(retro.archivedBy),
    moodSurvey: retro.moodSurveyEnabled === true ? true : undefined,
  });
}

export async function getRetros(boardId: number, maxResults = DEFAULT_RETROS) {
  const retros = await retroSummaries(boardId, maxResults);
  return { boardId, total: retros.length, retros: retros.map(describeRetroSummary) };
}

export const openRetro = async (retroId: number): Promise<JsonRecord> =>
  asRecord(await callTeamRhythm({ method: 'GET', url: '/retro/{retroId}', path: { retroId } }, `Retro ${retroId}`));

const isActionColumn = (column: JsonRecord) => column.isActionColumn === true || column.actionColumn === true;

/** The ids of a retro's action columns. */
export const actionColumnIds = (retro: JsonRecord) =>
  new Set(asArray(retro.columns).map(asRecord).filter(isActionColumn).map(idOf));

export const groupNamesOf = (retro: JsonRecord) =>
  new Map(asArray(retro.groups).map(asRecord).map((group) => [Number(group.id), text(group.name, 200) ?? `Group ${group.id}`]));

/** The cards in a retro's action columns. */
export function actionItemsOf(retro: JsonRecord): JsonRecord[] {
  const actionColumns = actionColumnIds(retro);
  return asArray(retro.items).map(asRecord).filter((item) => actionColumns.has(Number(item.columnId)));
}

function describeColumns(retro: JsonRecord) {
  const groupNames = groupNamesOf(retro);
  const items = asArray(retro.items).map(asRecord);
  return asArray(retro.columns).map(asRecord).filter((column) => !isActionColumn(column)).map((column) => defined({
    name: text(column.name, 200),
    description: text(column.description, 500),
    hidden: column.isHidden === true ? true : undefined,
    cards: items.filter((item) => Number(item.columnId) === idOf(column)).map((item) => describeItem(item, groupNames)),
  }));
}

/** The mood survey added up, or nothing when TeamRhythm doesn't show it to the user. */
async function moodOf(retroId: number) {
  let answer: unknown;
  try {
    answer = await startTeamRhythmRequest({ method: 'GET', url: '/retro/{retroId}/moods', path: { retroId } });
  } catch (error) {
    const status = asRecord(error).status;
    if (status === 401 || status === 403) return undefined;
    throw error;
  }
  const values = asArray(answer).map((mood) => Number(asRecord(mood).moodValue)).filter(Number.isFinite);
  if (!values.length) return { responses: 0 };
  const byValue: Record<string, number> = {};
  for (const value of values) byValue[value] = (byValue[value] ?? 0) + 1;
  const average = Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 100) / 100;
  return { responses: values.length, average, byValue };
}

/** One retro: its columns and cards, action items, groups, participants and mood. */
export async function getRetro(retroId: number) {
  const retro = await openRetro(retroId);
  const groupNames = groupNamesOf(retro);
  return defined({
    ...describeRetroSummary(retro),
    boardId: retro.boardId,
    participantKeys: asArray(retro.participants).map((participant) => scalarText(asRecord(participant).userId)).filter(Boolean),
    columns: describeColumns(retro),
    actionItems: actionItemsOf(retro).map((item) => describeItem(item, groupNames)),
    groups: [...groupNames.values()],
    mood: retro.moodSurveyEnabled === true ? await moodOf(retroId) : undefined,
  });
}
