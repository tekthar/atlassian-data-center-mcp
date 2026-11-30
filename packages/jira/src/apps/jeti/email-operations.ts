import { htmlToPlainText } from '@atlassian-dc-mcp/common';
import { asArray, asRecord } from '../../tools/context.js';
import { callJeti } from './client.js';
import { DEFAULT_BODY_CHARS, DEFAULT_EMAILS, type EMAIL_SOURCES, type EMAIL_TYPES } from './schemas.js';

/*
 * An issue's emails are Email This Issue's audit log, read with GET /email/query as EmailLog beans: subject, body,
 * to, cc, bcc, from, attachments, format, actorUserKey, type, source and date. The date is the send time's
 * java.util.Date.toString(), so it is passed on as the app writes it. The app takes dates as dd/MM/yyyy, counts the
 * `to` day in full, caps a query at 1,000 emails, and names no order, so the tool doesn't claim one.
 */

export interface EmailSearch {
  issueKey: string;
  type?: typeof EMAIL_TYPES[number];
  source?: typeof EMAIL_SOURCES[number];
  from?: string;
  to?: string;
  limit?: number;
  bodyChars?: number;
}

export const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')) as Partial<T>;

/** YYYY-MM-DD as Email This Issue's dd/MM/yyyy. */
export const appDate = (day: string | undefined) => (day ? day.split('-').reverse().join('/') : undefined);

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

/** The email's text: HTML read as plain text, cut to `max` characters. */
export function emailText(body: unknown, format: unknown, max: number) {
  if (max === 0) return {};
  const raw = text(body);
  if (!raw) return {};
  const plain = String(format).toLowerCase() === 'html' ? htmlToPlainText(raw) : raw;
  return plain.length > max ? { text: plain.slice(0, max), textTruncated: true } : { text: plain };
}

function shapeEmail(value: unknown, bodyChars: number) {
  const email = asRecord(value);
  return defined({
    type: email.type,
    source: text(email.source),
    date: text(email.date),
    from: text(email.from),
    to: text(email.to),
    cc: text(email.cc),
    bcc: text(email.bcc),
    subject: text(email.subject),
    ...emailText(email.body, email.format, bodyChars),
    attachments: text(email.attachments),
    senderKey: text(email.actorUserKey),
  });
}

/** The emails sent from and received on an issue, as Email This Issue logged them. */
export async function getIssueEmails({ issueKey, type, source, from, to, limit = DEFAULT_EMAILS, bodyChars = DEFAULT_BODY_CHARS }: EmailSearch) {
  const found = asArray(await callJeti({
    method: 'GET',
    url: '/email/query',
    query: defined({ issueKey: issueKey.toUpperCase(), type, source, from: appDate(from), to: appDate(to), limit }),
  }, `Issue ${issueKey}`));
  const emails = found.slice(0, limit).map((email) => shapeEmail(email, bodyChars));
  return defined({ issueKey: issueKey.toUpperCase(), count: emails.length, limitReached: found.length >= limit ? true : undefined, emails });
}

/** How many emails Email This Issue logged on an issue, of every kind. */
export async function countIssueEmails(issueKey: string) {
  const count = await callJeti<unknown>({ method: 'GET', url: '/email/stat', query: { issueKey: issueKey.toUpperCase() } }, `Issue ${issueKey}`);
  return { issueKey: issueKey.toUpperCase(), emails: Number(count) };
}
