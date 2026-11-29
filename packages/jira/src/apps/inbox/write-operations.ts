import { asRecord } from '../../tools/context.js';
import { callInbox } from './client.js';
import { defined, issueIdOf } from './operations.js';

/*
 * Read marks and reminders as InboxController and ReminderRestController take them. Marking one message, read or
 * unread, also switches the user's "on open" setting to stay unread when it was mark as read, as the menu does.
 * POST /reminder/{issueId} takes `in` (Inbox's time expression) or `dateTime` (epoch milliseconds), and `text`.
 * GET /reminder/{issueId} answers the user's pending reminder on the issue, or an empty 200 when there is none.
 */

export interface ReadMarks {
  messageIds?: number[];
  all?: boolean;
  read: boolean;
}

/** Marks messages read or unread, or every message read. */
export async function markRead({ messageIds = [], all, read }: ReadMarks) {
  if (all) {
    await callInbox({ method: 'POST', url: '/message/markallread' }, 'The inbox');
    return { markedAllRead: true };
  }
  for (const id of messageIds) {
    await callInbox({ method: 'POST', url: '/message/{id}/read', path: { id }, query: { flag: read } }, `Message ${id}`);
  }
  return { messageIds, read, stayUnreadOnOpen: true };
}

export interface NewReminder {
  issueKey: string;
  in?: string;
  at?: string;
  text?: string;
}

/** Sets the signed-in user's reminder on an issue, which Inbox delivers as a message when it is due. */
export async function setReminder({ issueKey, in: delay, at, text }: NewReminder) {
  const issueId = await issueIdOf(issueKey);
  const when = delay ? { in: delay.replace(/\s/g, '') } : { dateTime: Date.parse(at ?? '') };
  await callInbox({ method: 'POST', url: '/reminder/{issueId}', path: { issueId }, query: { ...when, text: text ?? '' } }, `Issue ${issueKey}`);
  return defined({ issueKey, in: when.in, at, text, set: true });
}

/** The signed-in user's pending reminder on an issue, if any. */
export async function getReminder(issueKey: string) {
  const issueId = await issueIdOf(issueKey);
  const reminder = asRecord(await callInbox({ method: 'GET', url: '/reminder/{issueId}', path: { issueId } }, `Issue ${issueKey}`));
  if (reminder.triggerDate === undefined && reminder.text === undefined) return { issueKey, reminder: null };
  const due = typeof reminder.triggerDate === 'number' ? new Date(reminder.triggerDate).toISOString() : reminder.triggerDate;
  return { issueKey, reminder: defined({ due, text: reminder.text || undefined }) };
}

/** Deletes the signed-in user's reminders on an issue. */
export async function deleteReminder(issueKey: string) {
  const issueId = await issueIdOf(issueKey);
  await callInbox({ method: 'DELETE', url: '/reminder/{issueId}', path: { issueId } }, `Issue ${issueKey}`);
  return { issueKey, deleted: true };
}
