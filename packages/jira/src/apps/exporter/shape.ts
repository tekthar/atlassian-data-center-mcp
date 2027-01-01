import { asArray, asRecord } from '../../tools/context.js';
import { shortText } from '../mail-text.js';
import type { People } from '../people.js';

/*
 * Exporter keeps a scheduled export's days, format and extra content as JSON text, its owner and recipients by Jira
 * user key, and its dates as Java dates, which Jackson writes as milliseconds. A run's details hold one of the app's
 * error codes. The tools give people by display name only, and leave out the owner's mail address and avatar and the
 * recipients' usernames and mail addresses, which the app adds, and each run's file name, which identifies the file.
 */
export type Json = Record<string, unknown>;

export const defined = <T extends Json>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as Partial<T>;
export const positive = (value: number) => (value > 0 ? value : undefined);
export const nonEmpty = <T>(items: T[]) => (items.length > 0 ? items : undefined);
export const rowsOf = (value: unknown): Json[] => asArray(value).map(asRecord);

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const FORMATS = new Set(['excel', 'csv', 'pdf']);
const COLUMNS = new Set(['user', 'filter', 'default']);
const EXTRA = /^[a-z][a-z_-]{0,39}$/;
const WORD = /^[A-Za-z0-9-]{1,20}$/;
const ZONE = /^[A-Za-z][A-Za-z0-9_+/-]{0,63}$/;
const FILTER_ID = /^\d{1,18}$/;
const MAX_RECIPIENTS = 100;

const LICENCE = 'The app\'s licence wasn\'t valid.';
const PROBLEMS = new Map([
  ['EXPORT_ERROR', 'The file couldn\'t be made.'],
  ['SMTP_MISSING_ERROR', 'Jira\'s mail server isn\'t set up.'],
  ['MAIL_DISABLED_ERROR', 'Jira\'s outgoing mail is turned off.'],
  ['MAIL_MISSING_ERROR', 'There was no mail address to send it to.'],
  ['MAIL_SEND_ERROR', 'It couldn\'t be put on Jira\'s mail queue.'],
  ['LICENSE_UNLICENSED_ERROR', LICENCE], ['LICENSE_INACTIVE_ERROR', LICENCE], ['LICENSE_INVALID_ERROR', LICENCE],
  ['TIMEOUT_ERROR', 'It took too long and was stopped.'],
  ['UNKNOWN_ERROR', 'It failed, and the app doesn\'t say why.'],
]);
const OTHER_PROBLEM = 'It failed, for a reason this version of the tools doesn\'t know.';

const flag = (value: unknown) => (typeof value === 'boolean' ? value : undefined);
const id = (value: unknown) => (Number.isSafeInteger(value) && (value as number) > 0 ? value as number : undefined);
const matching = (pattern: RegExp, value: unknown) =>
  (typeof value === 'string' && pattern.test(value.trim()) ? value.trim() : undefined);
const columnsOf = (value: unknown) => (typeof value === 'string' && COLUMNS.has(value) ? value : undefined);
const keyOf = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

/** A Java date as Jackson writes it, in milliseconds, as ISO; nothing for anything else. */
export const isoTime = (millis: unknown) =>
  (typeof millis === 'number' && Number.isFinite(millis) && millis > 0 ? new Date(millis).toISOString() : undefined);

/** JSON text the app stores, as a record; nothing for anything else. */
function parsed(text: unknown): Json {
  if (typeof text !== 'string' || text.length > 100000) return {};
  try {
    return asRecord(JSON.parse(text));
  } catch {
    return {};
  }
}

/** The days a schedule runs on, from `{"type": "monthdays" or "weekdays", "values": [...]}`, weekdays from Sunday. */
export function runsOnOf(text: unknown) {
  const frequency = parsed(text);
  const numbers = asArray(frequency.values).filter((value): value is number => Number.isInteger(value)).slice(0, 31);
  if (frequency.type === 'monthdays') {
    const days = numbers.filter((day) => day >= 1 && day <= 31);
    return days.length > 0 ? { monthDays: days } : undefined;
  }
  if (frequency.type !== 'weekdays') return undefined;
  const days = numbers.filter((day) => day >= 1 && day <= 7).map((day) => WEEKDAYS[day - 1]);
  return days.length > 0 ? { weekdays: days } : undefined;
}

/** The file format, from `{"type": "excel"|"csv"|"pdf", "option": ...}`: a CSV delimiter or a PDF page's layout. */
export function formatOf(text: unknown) {
  const format = parsed(text);
  const type = typeof format.type === 'string' && FORMATS.has(format.type) ? format.type : undefined;
  const option = format.option;
  const page = asRecord(option);
  const delimiter = typeof option === 'string' && option.length > 0 && option.length <= 3 ? option : undefined;
  return defined({
    format: type, csvDelimiter: type === 'csv' ? delimiter : undefined,
    pdfPageSize: type === 'pdf' ? matching(WORD, page.size)?.toLowerCase() : undefined,
    pdfOrientation: type === 'pdf' ? matching(WORD, page.orientation)?.toLowerCase() : undefined,
  });
}

/** The extra content exported with the issues, such as comments, from `{"data": [...]}`. */
export const extrasOf = (text: unknown) => nonEmpty(asArray(parsed(text).data)
  .filter((key): key is string => typeof key === 'string').map((key) => key.toLowerCase())
  .filter((key) => EXTRA.test(key)).slice(0, 20));

/** Who a schedule mails its file to, by user key: those named, or its owner when it names nobody, as the app does. */
export function recipientsOf(row: Json): string[] {
  const named = typeof row.sendTo === 'string' ? row.sendTo.split(',').map((key) => key.trim()).filter(Boolean) : [];
  const owner = keyOf(row.userKey);
  const keys = named.length > 0 ? named : [owner].filter((key): key is string => key !== undefined);
  return [...new Set(keys)].slice(0, MAX_RECIPIENTS);
}

/** The people a schedule names, by user key: its owner and its recipients. */
export const peopleOf = (row: Json) => [keyOf(row.userKey), ...recipientsOf(row)]
  .filter((key): key is string => key !== undefined);

/** A scheduled export as the tools give it, with its owner and recipients by display name. */
export function scheduleOf(row: Json, people: People) {
  const exported = asRecord(row.export);
  const owner = keyOf(row.userKey);
  const recipients = recipientsOf(row);
  const named = recipients.filter((key) => people.has(key));
  return defined({
    id: id(row.id), name: shortText(row.name, 300), active: flag(row.active),
    owner: owner ? people.get(owner) : undefined, ownerHidden: owner && !people.has(owner) ? true : undefined,
    runsOn: runsOnOf(row.frequency), timeZone: matching(ZONE, row.timeZone),
    created: isoTime(row.created), lastRun: isoTime(row.lastRun),
    jql: shortText(exported.jql, 4000), filterId: matching(FILTER_ID, exported.filterId),
    ...formatOf(exported.format), columns: columnsOf(exported.columnType), extras: extrasOf(exported.content),
    recipients: nonEmpty(named.map((key) => people.get(key) as string)),
    recipientsHidden: positive(recipients.length - named.length),
  });
}

/** A run of a scheduled export: when it was queued, started and ended, what it did, and what went wrong. */
export function runOf(row: Json) {
  const code = typeof row.details === 'string' ? row.details.trim() : '';
  return defined({
    queued: isoTime(row.queued), started: isoTime(row.start), ended: isoTime(row.end),
    byHand: flag(row.runNow), fileMade: flag(row.exported), mailed: flag(row.notified),
    timeZone: matching(ZONE, row.timeZone), problem: code ? PROBLEMS.get(code) ?? OTHER_PROBLEM : undefined,
  });
}
