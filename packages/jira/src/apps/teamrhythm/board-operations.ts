import { asArray, asRecord } from '../../tools/context.js';
import { callTeamRhythm, callTeamRhythmIfSaved } from './client.js';
import { defined, idOf, isoTime, scalarText, text } from './shape.js';

/*
 * GET /retro/board/{id}/templates?page=&pageSize= answers the retro templates saved for the board or for the whole
 * site, newest first, as { results, meta: { total, totalPages, size, page, hasNext } }; TeamRhythm takes pages 1 to
 * 100 and up to 200 templates a page. GET
 * /views/board/{id} answers { boardId, results } with every saved story map view on the board and its filters, each
 * { field, level, value }. GET /settings/board/{id} answers the story map's setup, or 404 when none is saved.
 */

type JsonRecord = Record<string, unknown>;

const DEFAULT_TEMPLATES_PAGE = 50;

const names = (list: unknown) => asArray(list).map((entry) => text(asRecord(entry).name, 200)).filter(Boolean);

function describeTemplate(template: JsonRecord) {
  const content = asRecord(template.content);
  return defined({
    id: idOf(template),
    name: text(template.name, 300),
    scope: scalarText(template.scope),
    savedByKey: scalarText(template.savedBy),
    created: isoTime(template.createdAt),
    columns: names(content.columns),
    actionColumn: text(asRecord(content.actionColumn).name, 200),
    moodSurvey: content.moodSurveyEnabled === true ? true : undefined,
  });
}

export async function getRetroTemplates(boardId: number, page = 1, pageSize = DEFAULT_TEMPLATES_PAGE) {
  const answer = asRecord(await callTeamRhythm(
    { method: 'GET', url: '/retro/board/{boardId}/templates', path: { boardId }, query: { page, pageSize } },
    `Board ${boardId}`,
  ));
  const meta = asRecord(answer.meta);
  return defined({
    boardId,
    total: meta.total,
    page: meta.page ?? page,
    totalPages: meta.totalPages,
    hasNext: meta.hasNext === true,
    templates: asArray(answer.results).map(asRecord).map(describeTemplate),
  });
}

const filterValue = (value: unknown) => {
  const entry = asRecord(value);
  return scalarText(value) ?? scalarText(entry.id) ?? scalarText(entry.name);
};

function describeView(view: JsonRecord) {
  return defined({
    id: idOf(view),
    name: text(view.name, 300),
    ownerKey: scalarText(view.owner),
    yours: view.isOwner === true ? true : undefined,
    created: isoTime(view.createdAt),
    filters: asArray(view.filters).map(asRecord).map((filter) => defined({
      field: scalarText(filter.field),
      level: scalarText(filter.level),
      values: asArray(filter.value).map(filterValue).filter(Boolean),
    })),
  });
}

function describeSettings(settings: JsonRecord | undefined) {
  if (!settings) return undefined;
  const thirdLevel = asRecord(settings.thirdLevel);
  return defined({
    thirdLevel: Object.keys(thirdLevel).length ? defined({
      issueTypeId: scalarText(thirdLevel.issueTypeId),
      linkTypeId: scalarText(thirdLevel.linkTypeId),
      linkDirection: scalarText(thirdLevel.linkDirection),
      projectId: scalarText(thirdLevel.projectId),
    }) : undefined,
    extraCardFields: asArray(settings.extraIssueCardFields).map(scalarText).filter(Boolean),
    created: isoTime(settings.createdAt),
  });
}

/** How a board's story map is set up: its saved views and, when saved, its third level and card fields. */
export async function getStoryMap(boardId: number) {
  const views = asRecord(await callTeamRhythm({ method: 'GET', url: '/views/board/{boardId}', path: { boardId } }, `Board ${boardId}`));
  const settings = await callTeamRhythmIfSaved<JsonRecord>({ method: 'GET', url: '/settings/board/{boardId}', path: { boardId } });
  return defined({
    boardId,
    views: asArray(views.results).map(asRecord).map(describeView),
    settings: describeSettings(settings) ?? 'None saved: the story map uses TeamRhythm\'s defaults.',
  });
}
