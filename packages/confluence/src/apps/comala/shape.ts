import { htmlToPlainText } from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';

/*
 * Comala answers JAXB-annotated beans that Jackson writes by field name; a state's or approval's `final` flag is
 * renamed from its field. Dates are epoch milliseconds and people come as a username beside a display name, in one of
 * four user beans. Each shape names the fields it keeps: avatars, colours, translations, links and the reader's own
 * page-banner flags are left out.
 */

type JsonRecord = Record<string, unknown>;

const MAX_TEXT = 2000;
export const MAX_READERS = 500;

const isEmpty = (entry: unknown) =>
  entry === undefined || entry === null || entry === '' || (Array.isArray(entry) && entry.length === 0);

/** The entries that hold something. */
export const defined = <T extends JsonRecord>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => !isEmpty(entry))) as Partial<T>;

/** The entries that hold something, or nothing when none do. */
export const nonEmpty = <T extends JsonRecord>(value: T) => {
  const kept = defined(value);
  return Object.keys(kept).length ? kept : undefined;
};

export const scalar = (value: unknown) =>
  (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? value : undefined);

/** Comala writes some flags as booleans and the document report as the strings "true" and "false". */
export const flag = (value: unknown) =>
  (value === true || value === 'true' ? true : value === false || value === 'false' ? false : undefined);

export const onlyTrue = (value: unknown) => (flag(value) === true ? true : undefined);

/** Text, as plain text, cut at `max` characters. */
export function text(value: unknown, max = MAX_TEXT): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const plain = htmlToPlainText(value);
  if (!plain) return undefined;
  return plain.length > max ? `${plain.slice(0, max)}… (cut at ${max} characters)` : plain;
}

/** A date as epoch milliseconds becomes ISO; a string is passed on as it came. */
export function isoTime(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return new Date(value).toISOString();
  return typeof value === 'string' && value ? value : undefined;
}

export const names = (value: unknown): string[] =>
  asArray(value).filter((entry): entry is string => typeof entry === 'string' && entry !== '');

/** A person from any of Comala's user beans: "Display Name (username)", or whichever of the two it has. */
export function person(value: unknown): string | undefined {
  const user = asRecord(value);
  const username = scalar(user.userName ?? user.name);
  const display = scalar(user.displayName ?? user.fullName);
  if (display !== undefined && username !== undefined && display !== username) return `${display} (${username})`;
  const either = display ?? username;
  return either === undefined || either === '' ? undefined : String(either);
}

export const people = (value: unknown): string[] =>
  asArray(value).map(person).filter((entry): entry is string => entry !== undefined);

const TRANSITION_EVENTS = ['approved', 'rejected', 'updated', 'expired', 'submit', 'completed'];

/**
 * Where a state goes on each event. Version 1 holds one object whose events name their target in `state` and whose
 * `select` lists the states a reviewer may pick; version 2 holds a list of objects naming targets directly, with
 * `select.stateNames`.
 */
export function transitions(value: unknown): JsonRecord | undefined {
  const result: JsonRecord = {};
  const select: string[] = [];
  for (const entry of (Array.isArray(value) ? value : [value]).map(asRecord)) {
    for (const event of TRANSITION_EVENTS) {
      const target = typeof entry[event] === 'string' ? entry[event] : asRecord(entry[event]).state;
      if (typeof target === 'string' && target) result[event] = target;
    }
    select.push(...(Array.isArray(entry.select) ? names(entry.select.map((choice) => asRecord(choice).state)) : names(asRecord(entry.select).stateNames)));
  }
  return nonEmpty({ ...result, select });
}

/** A page's read confirmations in brief, as the document report and the status route give them. */
const readAckSummary = (value: unknown) => {
  const readAck = asRecord(value);
  return nonEmpty({
    status: scalar(readAck.readAckStatus),
    confirmed: scalar(readAck.ackUsers),
    pending: scalar(readAck.pendingUsers),
    dueDate: isoTime(readAck.readAckDueDate),
  });
};

/** One row of Comala's document report: the page, its workflow state, its approvals and when it was last approved. */
export function reportRow(value: unknown) {
  const row = asRecord(value);
  const content = asRecord(row.contentData);
  const tasks = asRecord(row.taskReportData);
  return defined({
    pageId: scalar(content.id),
    title: scalar(content.title),
    type: scalar(content.type),
    spaceKey: scalar(content.spaceKey),
    workflow: scalar(row.workflowName),
    state: scalar(row.currentState),
    final: flag(row.isFinal),
    since: isoTime(row.currentStateStart),
    changedBy: person(row.currentStateStartedByInfo) ?? scalar(row.currentStateStartedBy),
    dueDate: isoTime(row.dueDate),
    approvals: nonEmpty({ pending: names(row.pendingApprovals), approved: names(row.approvedApprovals), rejected: names(row.rejectedApprovals) }),
    pendingApprovers: people(row.pendingApprovers),
    lastApproved: nonEmpty({ version: scalar(row.lastFinalVersionNumber), on: isoTime(row.lastFinalVersionDate) }),
    tasks: nonEmpty({ pending: asArray(tasks.pendingTasks).length || undefined, completed: asArray(tasks.completedTasks).length || undefined }),
    readConfirmations: readAckSummary(row.readAck),
    lastUpdated: isoTime(content.updated),
  });
}

/** One entry of a page's document activity: when, what, who did it and who it involved. */
export function activityEntry(value: unknown) {
  const entry = asRecord(value);
  const action = asRecord(entry.action);
  const type = asRecord(action.actionType);
  const target = asRecord(entry.target);
  return defined({
    at: isoTime(entry.moment),
    type: scalar(type.type),
    subtype: scalar(type.subtype),
    by: people(action.actors),
    pageId: scalar(target.targetId),
    version: scalar(target.targetVersion),
    details: asArray(action.actionDetails).map(asRecord).map((detail) => defined({
      type: scalar(detail.type),
      value: text(detail.value),
      people: people(detail.participants),
    })),
  });
}

/** Who must confirm they read a page, who has, and by when. */
export function readConfirmationStatus(value: unknown) {
  const status = asRecord(value);
  const users = asArray(status.users).map(asRecord);
  return defined({
    status: scalar(status.pageStatus),
    yours: scalar(status.userStatus),
    dueDate: isoTime(status.dueDate),
    confirmed: scalar(status.ackUsers),
    pending: scalar(status.pendingUsers),
    readers: users.slice(0, MAX_READERS).map((user) => defined({
      user: person(user),
      status: scalar(user.userStatus),
      confirmedOn: isoTime(user.ackDate),
      version: scalar(user.version),
    })),
    readersNotListed: users.length > MAX_READERS ? users.length - MAX_READERS : undefined,
  });
}
