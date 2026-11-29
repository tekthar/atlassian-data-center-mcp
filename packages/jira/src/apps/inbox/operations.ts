import { htmlToPlainText } from '@atlassian-dc-mcp/common';
import { IssueService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callInbox } from './client.js';

/*
 * Inbox answers messages as the cards its menu draws (InboxMenuUIService): header and text are HTML, `opened` is the
 * message's read flag, and paging is 25 cards from page 0. GET /message/list/{page} builds the cards first and then
 * marks every message read when the user's "on open" setting is MARK_AS_READ, Inbox's default, so its cards still
 * show what was unread. GET /message/inactive/{issueId} reads one issue's cards and changes nothing.
 */

const text = (value: unknown) => (typeof value === 'string' && value ? htmlToPlainText(value) || undefined : undefined);

export const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null)) as Partial<T>;

export async function issueIdOf(issueKey: string): Promise<string> {
  return String(asRecord(await IssueService.getIssue1(issueKey, undefined, 'summary')).id);
}

export function shapeCard(value: unknown) {
  const card = asRecord(value);
  const issue = asRecord(card.issue);
  const actor = asRecord(card.actor);
  return defined({
    id: card.id,
    type: card.type,
    read: card.opened,
    starred: card.starred || undefined,
    reminder: card.reminder || undefined,
    approvalPending: card.approvalPending || undefined,
    issueKey: issue.key,
    issueStatus: issue.statusName,
    from: actor.displayName ?? actor.userName,
    when: card.timeAgo,
    header: text(card.header),
    text: text(card.text),
  });
}

const cardsOf = (value: unknown) => asArray(value).map(shapeCard);

/** The signed-in user's unread message count. */
export async function getUnreadCount() {
  const answer = asRecord(await callInbox({ method: 'GET', url: '/message/count/unread' }, 'The unread count'));
  return { unread: Number(answer.count ?? 0) };
}

/** Opens the inbox at a page, as its menu does, which can mark every message read. */
export async function openInbox(page: number) {
  const menu = asRecord(await callInbox({ method: 'GET', url: '/message/list/{page}', path: { page } }, `Inbox page ${page}`));
  const cards = cardsOf(menu.cards);
  return defined({
    page,
    pageSize: menu.pageSize,
    messages: cards,
    unreadBeforeOpening: cards.filter((card) => card.read === false).length,
    markedAllRead: asRecord(menu.base).menuAction === 'MARK_AS_READ',
    starred: cardsOf(menu.starredCards),
    reminders: cardsOf(menu.reminderCards),
    approvals: cardsOf(menu.approvalsCards),
  });
}

/** The signed-in user's messages about one issue, read or not, without changing them. */
export async function getIssueMessages(issueKey: string) {
  const issueId = await issueIdOf(issueKey);
  const answer = asRecord(await callInbox({ method: 'GET', url: '/message/inactive/{issueId}', path: { issueId } }, `Issue ${issueKey}`));
  return { issueKey, messages: cardsOf(answer.cards) };
}
