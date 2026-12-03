import { IssueService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callSmartChecklist, callSmartChecklistPanel } from './client.js';
import { defined, isoTime, progressOf, shapeItem, text } from './shape.js';

/*
 * An issue's checklists come from GET /checklist?issueKey on the API Smart Checklists' issue panel uses, which answers
 * every checklist (one a tab) where the public API answers only the first. Like opening the issue in Jira, it creates
 * an empty checklist for an issue that has none (ChecklistServiceImpl.getChecklistsForIssue). History is the public
 * GET /history?issueKey, newest first: each event's category, performer, time, and the items before and after it.
 * The history route checks no permission of its own, so the issue is looked up in Jira first, as the user.
 */

const DEFAULT_HISTORY = 50;

function shapeChecklist(value: unknown) {
  const checklist = asRecord(value);
  const items = asArray(checklist.items).map((item) => shapeItem(item));
  return defined({ id: checklist.id, tab: asRecord(checklist.tab).name, progress: progressOf(items), items });
}

/** An issue's checklists, one a tab, with each item and how far each checklist is done. */
export async function getChecklists(issueKey: string) {
  const answer = await callSmartChecklistPanel<unknown>(
    { method: 'GET', url: '/checklist', query: { issueKey } }, `Issue ${issueKey}`,
  );
  const checklists = asArray(answer).map(shapeChecklist).filter((checklist) => checklist.items?.length);
  return { issueKey, checklists };
}

function shapeSnapshot(value: unknown) {
  const item = asRecord(value);
  return defined({
    text: text(item.title) ?? text(item.text),
    status: item.status,
    checked: typeof item.checked === 'boolean' ? item.checked : undefined,
    mandatory: item.mandatory === true ? true : undefined,
  });
}

const snapshots = (value: unknown) => {
  const list = asArray(value).map(shapeSnapshot);
  return list.length ? list : undefined;
};

/** What changed in an issue's checklists, newest first: who, when, and the items before and after. */
export async function getHistory(issueKey: string, limit = DEFAULT_HISTORY) {
  await IssueService.getIssue1(issueKey, undefined, 'summary');
  const events = asArray(await callSmartChecklist<unknown>(
    { method: 'GET', url: '/history', query: { issueKey } }, `Issue ${issueKey}`,
  )).map(asRecord);
  return defined({
    issueKey,
    total: events.length,
    more: events.length > limit ? true : undefined,
    changes: events.slice(0, limit).map((event) => defined({
      at: isoTime(event.createdAt),
      by: event.performerName,
      kind: typeof event.category === 'string' ? event.category.toLowerCase().replace(/_/g, ' ') : undefined,
      before: snapshots(event.from),
      after: snapshots(event.to),
    })),
  });
}
