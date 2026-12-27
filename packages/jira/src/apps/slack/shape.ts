import { asRecord } from '../../tools/context.js';

/*
 * The app answers a mention as its IssueMentionViewItem: the message (workspace and channel ids, text, the author's
 * Slack id and its timestamp), the channel as Slack's conversations.info gave it to the caller's own Slack account,
 * with the workspace's name, and the author as Slack's user profile. The tools keep the workspace and channel names,
 * whether the channel is private or a direct message, the author's Slack display name, the time and the text, and
 * leave out every Slack and Jira id, user names, avatars and profile pictures.
 *
 * Slack writes message text in its own markup: <url|label> for links, <#C1|name> for channels, <@U1> for people and
 * <!here> for group mentions, with &, < and > escaped. The tools turn it into plain text and give a link to an email
 * address or a phone number without it.
 */
type Json = Record<string, unknown>;

const MAX_TEXT = 4000;

export const defined = <T extends Json>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as Partial<T>;

export function text(value: unknown, max = 500): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
}

const flag = (...values: unknown[]) => values.some((value) => value === true);
const ENTITIES: Record<string, string> = { '&lt;': '<', '&gt;': '>', '&amp;': '&' };
const decoded = (value: string) => value.replace(/&(?:lt|gt|amp);/g, (entity) => ENTITIES[entity]);

/** One `<…>` of Slack's markup as plain text. */
function markupText(inner: string): string {
  const bar = inner.indexOf('|');
  const target = bar < 0 ? inner : inner.slice(0, bar);
  const label = bar < 0 ? undefined : inner.slice(bar + 1) || undefined;
  if (target.startsWith('#')) return `#${label ?? 'a channel'}`;
  if (target.startsWith('@')) return `@${label ?? 'someone'}`;
  if (target.startsWith('!')) return label ?? `@${target.slice(1).split('^')[0]}`;
  if (/^mailto:/i.test(target)) return 'an email address';
  if (/^tel:/i.test(target)) return 'a phone number';
  return label && label !== target ? `${label} (${target})` : target;
}

/** Slack's message markup as plain text. */
export function slackText(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  return text(decoded(value.replace(/<([^<>]*)>/g, (_whole, inner: string) => markupText(inner))), MAX_TEXT);
}

/** A Slack timestamp, seconds since 1970 with a fraction, as an ISO time. */
export function slackTime(value: unknown): string | undefined {
  const seconds = Number(value);
  return typeof value === 'string' && Number.isFinite(seconds) && seconds > 0
    ? new Date(Math.floor(seconds * 1000)).toISOString() : undefined;
}

/** A mention's message, where it was posted and by whom, by Slack display name. */
export function mentionOf(value: unknown) {
  const item = asRecord(value);
  const message = asRecord(item.message);
  const channel = asRecord(item.channel);
  const conversation = asRecord(channel.conversation);
  const author = asRecord(item.user);
  const direct = flag(conversation.im, conversation.isIm, conversation.mpim, conversation.isMpim);
  const isPrivate = flag(conversation.private, conversation.isPrivate, conversation.is_private);
  return defined({
    workspace: text(channel.teamName),
    channel: direct ? undefined : text(conversation.name),
    directMessage: direct || undefined,
    privateChannel: (!direct && isPrivate) || undefined,
    author: text(author.displayName),
    bot: author.bot === true || undefined,
    postedAt: slackTime(message.ts) ?? text(item.localizedMessageDate),
    text: slackText(message.text),
    sortKey: Number(message.ts) || 0,
  });
}

/** The issue's dedicated channel; a private one's name only when Slack lets the caller's own account open it. */
export function dedicatedChannelOf(value: unknown, youCanOpen: boolean, workspaces: ReadonlyMap<string, string>) {
  const channel = asRecord(value);
  const isPrivate = channel.privateChannel === true;
  const teamId = text(channel.teamId);
  return defined({
    workspace: teamId ? workspaces.get(teamId) : undefined,
    name: !isPrivate || youCanOpen ? text(channel.name) : undefined,
    privateChannel: isPrivate || undefined,
    nameHidden: (isPrivate && !youCanOpen) || undefined,
    youCanOpen,
  });
}
