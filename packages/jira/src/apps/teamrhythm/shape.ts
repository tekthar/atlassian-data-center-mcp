import { htmlToPlainText } from '@atlassian-dc-mcp/common';
import { asArray, asRecord } from '../../tools/context.js';

/*
 * TeamRhythm answers Jackson-written beans whose public fields keep their Java names: a RetroBean has `columns`,
 * `items`, `groups` and `participants`; a RetroItemBean has `columnId`, `groupId`, `description`, `createdBy` (a Jira
 * user key), `anonymous`, `votes` ({ createdBy, value }), `comments`, `reactions` ({ createdBy, emoji }) and, on an
 * action item, `assignee`, `status` (Open or Complete) and `relatedIssueKey`. Dates are Java dates, written as epoch
 * milliseconds, except a comment's `createdAt` and a retro's `start` and `end`, which are strings. Every shape here
 * names the fields it keeps, and the author of an anonymous card or comment is never passed on.
 */

export const MAX_TEXT = 2000;

type JsonRecord = Record<string, unknown>;

export const defined = <T extends JsonRecord>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')) as Partial<T>;

/** Text, as plain text, cut at `max` characters. */
export function text(value: unknown, max = MAX_TEXT): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const plain = htmlToPlainText(value);
  if (!plain) return undefined;
  return plain.length > max ? `${plain.slice(0, max)}… (cut at ${max} characters)` : plain;
}

/** A date as epoch milliseconds becomes ISO; a string is passed on as it came. */
export function isoTime(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return new Date(value).toISOString();
  return typeof value === 'string' && value ? value : undefined;
}

export const scalarText = (value: unknown) =>
  (typeof value === 'string' || typeof value === 'number' ? String(value) : undefined);

export const idOf = (value: unknown) => {
  const id = Number(asRecord(value).id);
  return Number.isFinite(id) ? id : undefined;
};

const isAnonymous = (value: JsonRecord) => value.anonymous === true;

/** Who wrote a card or comment, unless it was written anonymously. */
export const authorOf = (value: JsonRecord) => (isAnonymous(value) ? undefined : scalarText(value.createdBy));

/** A card's votes added up; who voted is left out. */
export function voteTotal(votes: unknown): number | undefined {
  const total = asArray(votes).reduce<number>((sum, vote) => sum + (Number(asRecord(vote).value) || 0), 0);
  return total || undefined;
}

/** A card's reactions counted by emoji; who reacted is left out. */
export function reactionCounts(reactions: unknown) {
  const counts = new Map<string, number>();
  for (const reaction of asArray(reactions)) {
    const emoji = scalarText(asRecord(reaction).emoji);
    if (emoji) counts.set(emoji, (counts.get(emoji) ?? 0) + 1);
  }
  return counts.size ? [...counts].map(([emoji, count]) => ({ emoji, count })) : undefined;
}

export function describeComment(value: unknown) {
  const comment = asRecord(value);
  return defined({
    author: authorOf(comment),
    anonymous: isAnonymous(comment) || undefined,
    created: isoTime(comment.createdAt),
    text: text(comment.description),
  });
}

const listOrNothing = <T>(list: T[]) => (list.length ? list : undefined);

/** A retro card: its text, author unless anonymous, votes, reactions and comments, and, for an action item, its follow-up. */
export function describeItem(value: unknown, groupNames: Map<number, string>) {
  const item = asRecord(value);
  return defined({
    id: idOf(item),
    text: text(item.description),
    author: authorOf(item),
    anonymous: isAnonymous(item) || undefined,
    created: isoTime(item.createdAt),
    group: groupNames.get(Number(item.groupId)),
    votes: voteTotal(item.votes),
    reactions: reactionCounts(item.reactions),
    comments: listOrNothing(asArray(item.comments).map(describeComment)),
    linkedItemIds: listOrNothing(asArray(item.linkedRetroItems).map(Number).filter(Number.isFinite)),
    assigneeKey: scalarText(item.assignee),
    status: scalarText(item.status),
    issueKey: scalarText(item.relatedIssueKey),
  });
}
