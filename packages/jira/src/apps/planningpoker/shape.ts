import { htmlToPlainText } from '@atlassian-dc-mcp/common';
import { asArray, asRecord } from '../../tools/context.js';

/*
 * Planning Poker answers a game as a Jackson-written GameBean whose players, current round, finished rounds, issues to
 * estimate, cards, other admins and group restrictions are JSON held in strings. Players carry `accountId` (the
 * Jira user key), `displayName` and `estimate`; a round carries its `issue` (`key`, `issue_name`, `issue_link`), its
 * `players`, the accepted `estimate`, and `startedAt` and `finishedAt` as Java Date strings. The bean also has an
 * `adminPassword` property, so every shape here names the fields it keeps and nothing is passed through whole.
 */

export const MAX_TEXT = 2000;

type JsonRecord = Record<string, unknown>;

export const defined = <T extends JsonRecord>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')) as Partial<T>;

/** A value Planning Poker keeps as JSON in a string, parsed; anything else is passed on. */
export function parsed(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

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

const scalarText = (value: unknown) =>
  (typeof value === 'string' || typeof value === 'number' ? String(value) : undefined);

/** An issue as a round or the queue holds it: its key, summary and link. */
export function describeIssue(value: unknown) {
  const issue = asRecord(value);
  const fields = asRecord(issue.fields);
  return defined({
    key: scalarText(issue.key ?? issue.issueKey),
    summary: text(issue.issue_name ?? issue.issueName ?? issue.name ?? issue.summary ?? fields.summary, 300),
    link: scalarText(issue.issue_link ?? issue.issueLink),
  });
}

export const issueKeyOf = (value: unknown) => describeIssue(value).key?.toUpperCase();

/** A player's name, with their vote only when `withVote`. */
export function describePlayer(value: unknown, withVote: boolean) {
  const player = asRecord(value);
  return defined({
    name: scalarText(player.displayName ?? player.name ?? player.accountId),
    estimate: withVote ? scalarText(player.estimate) : undefined,
    spectator: player.spectator === true ? true : undefined,
  });
}

export const hasVoted = (value: unknown) => scalarText(asRecord(value).estimate) !== undefined;

/** A list Planning Poker keeps as JSON text, as an array. */
export const parsedList = (value: unknown): unknown[] => asArray(parsed(value));
