import { asArray, asRecord } from '../../tools/context.js';

/*
 * JEMH keeps, for each mail it received, its sender, recipients, subject and a copy of the mail; the tools leave all
 * of them out. Its other answers can hold mail addresses in free text, such as a profile's description or the error
 * of the last mail sent, which the tools replace with "an email address".
 */
type Json = Record<string, unknown>;

export const defined = <T extends Json>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as Partial<T>;

const ADDRESS = /[\w.!#$%&'*+/=?^`{|}~-]+@[\w-]+(?:\.[\w-]+)+/g;

/** Text with any mail address replaced, trimmed and cut to `max` characters; nothing for an empty value. */
export function text(value: unknown, max = 500): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.replace(ADDRESS, 'an email address').trim();
  if (!trimmed) return undefined;
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
}

const flag = (value: unknown) => (typeof value === 'boolean' ? value : undefined);
const count = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);
const since = (days: unknown, hours: unknown, minutes: unknown) => {
  const parts = [count(days), count(hours), count(minutes)];
  return parts.every((part) => part === undefined) ? undefined
    : { days: parts[0] ?? 0, hours: (parts[1] ?? 0) % 24, minutes: (parts[2] ?? 0) % 60 };
};

/** JEMH's processing status: the last mail in and out, and whether Jira can send mail at all. */
export function statusOf(value: unknown) {
  const status = asRecord(value);
  return defined({
    lastMailReceived: text(status.lastMessageReceived, 100),
    sinceLastMailReceived: since(status.daysSinceLastMessageReceived, status.hoursSinceLastMessageReceived,
      status.minutesSinceLastMessageReceived),
    mailReceivedInLastHour: flag(status.messageReceivedInLastHour),
    lastReceiveError: text(status.lastMessageReceivedError),
    lastMailSent: text(status.lastMessageSent, 100),
    sinceLastMailSent: since(status.daysSinceLastMessageSent, status.hoursSinceLastMessageSent,
      status.minutesSinceLastMessageSent),
    lastSendError: text(status.lastMessageSentError),
    notificationListenerEnabled: flag(status.jemhEventListenerEnabled),
    jiraOutgoingMailServerDefined: flag(status.jiraOutboundMailServerDefined),
    jiraOutgoingMailEnabled: flag(status.jiraOutboundMailEnabled),
  });
}

export function profileOf(value: unknown) {
  const profile = asRecord(value);
  return defined({ id: count(profile.id), name: text(profile.name, 200), description: text(profile.desc) });
}

/** The issue keys a mail names: the one it was about and those it created, commented on or updated. */
export function issueKeysOf(value: unknown): string[] {
  const mail = asRecord(value);
  return [...new Set([mail.issue, ...[mail.createdIssues, mail.commentedIssues, mail.updatedIssues].flatMap(asArray)]
    .map((key) => (typeof key === 'string' ? key.trim().toUpperCase() : ''))
    .filter((key) => key.length > 0))];
}

/** A mail as JEMH handled it, its issues named only when `shown` has them, without sender, subject or content. */
export function mailOf(value: unknown, shown: ReadonlySet<string>) {
  const mail = asRecord(value);
  const keep = (keys: unknown) => {
    const all = asArray(keys).map((key) => String(key).trim().toUpperCase()).filter((key) => key.length > 0);
    return all.filter((key) => shown.has(key));
  };
  const nonEmpty = (keys: string[]) => (keys.length > 0 ? keys : undefined);
  const hidden = issueKeysOf(mail).filter((key) => !shown.has(key)).length;
  const about = text(mail.issue, 40)?.toUpperCase();
  return defined({
    id: count(mail.id), received: text(mail.date, 100), project: text(mail.project, 40),
    status: text(mail.status, 40), outcome: text(mail.outcome, 40),
    issue: about && shown.has(about) ? about : undefined,
    createdIssues: nonEmpty(keep(mail.createdIssues)), commentedIssues: nonEmpty(keep(mail.commentedIssues)),
    updatedIssues: nonEmpty(keep(mail.updatedIssues)), issuesHidden: hidden || undefined,
    preprocessed: mail.preprocessed === true || undefined, forwarded: mail.forwarded === true || undefined,
    reprocessed: mail.reprocessed === true || undefined, rejected: mail.rejected === true || undefined,
    error: text(mail.exception),
  });
}
