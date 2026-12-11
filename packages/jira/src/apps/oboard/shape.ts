import { htmlToPlainText } from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';

/*
 * OKR in Jira calls its objectives, key results and the Jira issues linked under them elements. The shapes keep what
 * its pages show: names, levels, intervals, dates, progress, status, values, owners, groups and labels. They leave out
 * people's email addresses and avatars, colours, custom field values, which come as bare ids, and the app's own sorting,
 * layout and permission fields. Whether an element may be shown is decided before shaping; see visibility.ts.
 */

const MAX_TEXT = 2000;
const ROLES: Record<number, 'owners' | 'stakeholders' | 'watchers'> = { 1: 'owners', 2: 'stakeholders', 3: 'watchers' };
const STATUSES: Record<number, string> = { 1: 'ON_TRACK', 2: 'BEHIND', 3: 'AT_RISK', 4: 'NOT_STARTED', 5: 'CLOSED', 6: 'ABANDONED' };

export const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')) as Partial<T>;

export function text(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  return value.length > MAX_TEXT ? `${value.slice(0, MAX_TEXT)}… (cut at ${MAX_TEXT} characters)` : value;
}

const plain = (value: unknown) => text(typeof value === 'string' && /<[a-z][^>]*>/i.test(value) ? htmlToPlainText(value) : value);
const nonEmpty = <T>(items: T[]) => (items.length ? items : undefined);
const onlyTrue = (value: unknown) => (value === true ? true : undefined);
const names = (value: unknown) => nonEmpty(asArray(value).map((entry) => defined({ id: asRecord(entry).id, name: text(asRecord(entry).name) })));

/** A date as the app's JSON gives it: an ISO string, or milliseconds since 1970. */
export function date(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return new Date(value).toISOString();
  return text(value);
}

/** The status the app shows for a confidence level id; one an admin added is given by its id. */
export const statusName = (id: unknown) => (typeof id === 'number' ? STATUSES[id] ?? `status ${id}` : undefined);

/** A list the app gives bare, or under one of `keys`. */
export function listFrom(value: unknown, ...keys: string[]): unknown[] {
  if (Array.isArray(value)) return value;
  const record = asRecord(value);
  return asArray(keys.map((key) => record[key]).find(Array.isArray));
}

/** A person as the app names them, with their Jira user key, to filter by. */
export const person = (value: unknown) => {
  const user = asRecord(value);
  return defined({ name: text(user.displayName) ?? text(user.name), key: text(user.accountId) });
};

/** The people on an element, by their role on it. */
function people(value: unknown) {
  const byRole: Record<string, unknown[]> = {};
  for (const user of asArray(value).map(asRecord)) {
    const role = ROLES[Number(user.elementRoleId)];
    if (role) (byRole[role] ??= []).push(person(user));
  }
  return byRole;
}

const progress = (element: Record<string, unknown>) => ({
  progress: element.grade,
  status: statusName(element.confidenceLevelId ?? element.automaticConfidenceLevelId),
  startValue: element.originalValue,
  currentValue: element.currentValue,
  targetValue: element.targetValue,
  unit: text(element.unit),
  lastProgressUpdate: date(element.lastGradeUpdateDate),
  lastCheckin: date(asRecord(element.lastCheckin).date),
});

const jiraIssue = (element: Record<string, unknown>) => (text(element.jiraIssueId)
  ? defined({ issue: text(element.jiraIssueId), type: text(element.issueType), status: text(element.jiraStatus) })
  : undefined);

/** An element, with the children `show` lets through; the others are counted as hidden. */
export function shapeElement(value: unknown, show: (element: Record<string, unknown>) => boolean): Record<string, unknown> {
  const element = asRecord(value);
  const children = asArray(element.childElements).map(asRecord);
  const shown = children.filter(show);
  return defined({
    id: element.id,
    displayId: text(element.displayId),
    name: text(element.name),
    level: text(element.levelName),
    workspace: text(element.workspaceKey),
    description: plain(element.description),
    private: onlyTrue(element.isPrivate ?? element.private),
    parentId: element.parentId,
    intervalId: element.intervalId,
    interval: text(element.intervalName),
    startDate: date(element.elementStartDate),
    dueDate: date(element.dueDate),
    ...progress(element),
    ...people(element.users),
    groups: names(element.groups),
    labels: names(element.labels),
    jira: jiraIssue(element),
    childCount: element.childCount,
    children: nonEmpty(shown.map((child) => shapeElement(child, show))),
    hiddenChildren: children.length > shown.length ? children.length - shown.length : undefined,
    fitsFilter: element.fitFilterCriteria === false ? false : undefined,
    lastUpdated: date(element.lastUpdateDate),
  });
}

/** A workspace from the caller's list. */
export function shapeWorkspace(value: unknown) {
  const workspace = asRecord(value);
  return defined({
    id: workspace.id,
    key: text(workspace.key),
    name: text(workspace.name),
    description: plain(workspace.description),
    default: workspace.isDefault === 1 || workspace.isDefault === true ? true : undefined,
    youAreAMember: typeof workspace.isUserAddedToWorkspace === 'boolean' ? workspace.isUserAddedToWorkspace : undefined,
    youAreAdmin: onlyTrue(workspace.isWorkspaceAdmin),
  });
}

/** An interval, the period such as a quarter that elements are planned in. */
export function shapeInterval(value: unknown) {
  const interval = asRecord(value);
  return defined({
    id: interval.id,
    name: text(interval.name),
    startDate: date(interval.startDate),
    endDate: date(interval.endDate),
    open: typeof interval.open === 'boolean' ? interval.open : undefined,
    backlog: onlyTrue(interval.backlog),
  });
}

/** A comment with its replies, by author name; reactions and avatars are left out. */
export function shapeComment(value: unknown): Record<string, unknown> {
  const comment = asRecord(value);
  return defined({
    id: comment.id,
    author: text(comment.userName),
    text: plain(comment.text),
    created: date(comment.createDate),
    edited: date(comment.editDate),
    checkinId: comment.checkinId,
    replies: nonEmpty(asArray(comment.childComments).map(shapeComment)),
  });
}

const change = (value: unknown, pick: (side: Record<string, unknown>) => unknown) => {
  const record = asRecord(value);
  if (!Object.keys(record).length) return undefined;
  return defined({ from: pick(asRecord(record.from)), to: pick(asRecord(record.to)) });
};

/** A check-in: who made it and when, how the value, progress and status changed, and what was said. */
export function shapeCheckin(value: unknown) {
  const checkin = asRecord(value);
  return defined({
    id: checkin.id,
    date: date(checkin.checkinDate),
    author: text(asRecord(checkin.author).name),
    value: change(checkin.valueChange, (side) => side.value),
    unit: text(asRecord(asRecord(checkin.valueChange).to).unit),
    progress: change(checkin.progressChange, (side) => side.value),
    status: change(checkin.statusChange, (side) => statusName(side.value ?? side.automaticConfidenceLevelId)),
    comments: nonEmpty(asArray(checkin.comments).map(shapeComment)),
  });
}
