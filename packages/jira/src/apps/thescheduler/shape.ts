import { htmlToPlainText } from '@atlassian-dc-mcp/common';
import { asArray, asRecord } from '../../tools/context.js';

/*
 * The Scheduler answers Jackson-written beans named by their getters. Timestamps are epoch milliseconds, each with a
 * `...Formatted` twin in the reader's own date format, which the tools leave out. People come as a username with a
 * full name beside it. Every shape here names the fields it keeps: avatars, icons, the reader's permission flags and
 * run stack traces are left out.
 */

export const MAX_TEXT = 2000;
const MAX_CALENDAR_DATES = 100;
const MAX_FIELD_VALUES = 100;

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

export const scalar = (value: unknown) =>
  (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? value : undefined);

const listOrNothing = <T>(list: T[]) => (list.length ? list : undefined);
const onlyIf = (value: unknown) => (value === true ? true : undefined);

const person = (username: unknown, fullName: unknown) => {
  const shaped = defined({ username: scalar(username), displayName: text(fullName, 200) });
  return Object.keys(shaped).length ? shaped : undefined;
};

/** A scheduled issue as a run or an upcoming run names it. */
export const scheduledIssueRef = (id: unknown, name: unknown) => defined({ id: scalar(id), name: text(name, 300) });

const statusName = (value: unknown) => text(asRecord(value).name, 200);

function describeWorkflowTrigger(trigger: JsonRecord) {
  if (trigger.triggerType !== 'WORKFLOW') return undefined;
  const info = asRecord(trigger.workflowTriggerAdditionalInfoBean);
  return defined({
    issueType: text(info.issueTypeName, 200),
    fromStatus: trigger.executeOnAllSourceStatuses === true ? 'any' : statusName(info.sourceStatus) ?? scalar(trigger.sourceStatusId),
    toStatus: trigger.executeOnAllTargetStatuses === true ? 'any' : statusName(info.targetStatus) ?? scalar(trigger.targetStatusId),
  });
}

/** When a trigger fires: CRON, INTERVAL, RUN_ONCE, or WORKFLOW on an issue's transition. */
export function describeTrigger(value: unknown) {
  const trigger = asRecord(value);
  return defined({
    type: scalar(trigger.triggerType),
    summary: text(trigger.triggerExpressionSummary, 500),
    cron: scalar(trigger.cronExpression),
    interval: trigger.intervalType ? defined({ unit: scalar(trigger.intervalType), every: scalar(trigger.intervalDivider) }) : undefined,
    timeZone: scalar(trigger.timeZone) ?? text(trigger.timeZoneFormatted, 200),
    runsOnceAt: isoTime(trigger.executionDate),
    starts: isoTime(trigger.startDate),
    ends: isoTime(trigger.endDate),
    nextRun: isoTime(trigger.nextFireTime),
    workflow: describeWorkflowTrigger(trigger),
    skipsNextRunAfterManualRun: onlyIf(trigger.skipScheduledExecutionAfterManual),
  });
}

/** A calendar's days off; with `withDates`, its dated days off too, cut at 100. */
export function describeCalendar(value: unknown, withDates: boolean) {
  const calendar = asRecord(value);
  if (!Object.keys(calendar).length) return undefined;
  const dates = asArray(calendar.calendarDates).map(asRecord);
  return defined({
    id: scalar(calendar.id),
    name: text(calendar.name, 300),
    scope: scalar(calendar.calendarType),
    weekdaysOff: listOrNothing(asArray(calendar.calendarDaysOfWeekOff).map(scalar).filter(Boolean)),
    datesOff: withDates
      ? listOrNothing(dates.slice(0, MAX_CALENDAR_DATES).map((date) => defined({ date: scalar(date.date), description: text(date.description, 300) })))
      : undefined,
    datesOffCount: dates.length || undefined,
  });
}

function problemsOf(value: unknown) {
  const result = asRecord(value);
  if (result.valid !== false) return undefined;
  const messages = [...asArray(result.errorMessages), ...Object.values(asRecord(result.errors))].map((entry) => text(entry, 500));
  return listOrNothing(messages.filter((entry): entry is string => Boolean(entry)));
}

/** What a scheduled issue creates and when, as The Scheduler's table lists it. */
export function describeScheduledIssueSummary(value: unknown) {
  const item = asRecord(value);
  return defined({
    id: scalar(item.id),
    name: text(item.name, 300),
    description: text(item.description, 500),
    state: scalar(item.state),
    disabled: onlyIf(item.disabled),
    project: scalar(item.projectKey),
    issueType: text(item.issueTypeName, 200),
    summary: text(item.summary, 500),
    priority: text(item.priorityName, 100),
    assignee: person(item.assignee, item.assigneeFullName),
    reporter: person(item.reporter, item.reporterFullName),
    owner: person(item.owner, item.ownerFullName),
    createsSubtask: onlyIf(item.createAsSubtask),
    parentIssue: scalar(item.parentIssueKey),
    triggers: listOrNothing(asArray(item.triggers).map(describeTrigger)),
    calendar: text(asRecord(item.calendar).name, 300),
    nextRun: isoTime(item.nextFireTime),
    lastRun: isoTime(item.prevFireTime),
    runCount: scalar(item.fireCount),
    lastResult: scalar(item.lastExecutionStatusResult),
    problems: problemsOf(item.validationResult),
  });
}

function describeSharing(value: unknown) {
  const share = asRecord(value);
  if (!Object.keys(share).length) return undefined;
  return defined({
    everyone: onlyIf(share.everyone),
    projectLead: onlyIf(share.lead),
    roles: listOrNothing(asArray(share.roles).map(scalar).filter(Boolean)),
    groups: listOrNothing(asArray(share.groups).map(scalar).filter(Boolean)),
    users: listOrNothing(asArray(share.users).map(asRecord).map((user) => person(user.name ?? user.key, user.displayName)).filter(Boolean)),
  });
}

function describeIssueOptions(item: JsonRecord) {
  return defined({
    issueDescription: text(asRecord(item.issueDescription).field),
    labels: listOrNothing(asArray(item.labels).map(scalar).filter(Boolean)),
    initialStatus: statusName(item.initialStatus),
    dueDate: item.dueDate ? defined({
      value: scalar(item.dueDate),
      type: scalar(item.dueDateType),
      skipsNonBusinessDays: onlyIf(item.dueDateIsSkipNonBusinessDays),
      skipsCalendarDaysOff: onlyIf(item.dueDateIsSkipCalendarDays),
    }) : undefined,
    epicLink: scalar(asRecord(item.epicLinkField).issueKey),
    subtaskCount: scalar(item.subtasksCount) || undefined,
    copiedFromIssue: scalar(asRecord(item.createdFromIssue).key),
  });
}

function describeRepeatOptions(item: JsonRecord) {
  return defined({
    increasesPriority: item.increasePriority === true ? defined({
      newIssueWhenResolved: onlyIf(item.createWhenResolution),
      newIssueAtHighestPriority: onlyIf(item.createWhenPriorityHasMaxValue),
    }) : undefined,
    linksToPrevious: item.createLinked && item.createLinked !== 'false' ? defined({
      mode: scalar(item.createLinked),
      linkType: text(item.createLinkedTypeDescription, 200) ?? scalar(item.createLinkedType),
      direction: scalar(item.createLinkedDirection),
    }) : undefined,
  });
}

/** A scheduled issue in full: the summary's fields, the issue fields it sets, its calendar, sharing and history. */
export function describeScheduledIssue(value: unknown) {
  const item = asRecord(value);
  const fieldValues = asArray(item.params).map(asRecord)
    .map((param) => defined({ field: scalar(param.paramName), value: text(param.paramValue, 500) }))
    .filter((param) => param.field && param.value);
  return defined({
    ...describeScheduledIssueSummary(item),
    ...describeIssueOptions(item),
    ...describeRepeatOptions(item),
    fieldValues: listOrNothing(fieldValues.slice(0, MAX_FIELD_VALUES)),
    calendar: describeCalendar(item.calendar, true),
    sharedWith: describeSharing(item.scheduledIssueShareBean),
    created: isoTime(item.createdAt),
    createdBy: person(item.createdBy, item.createdByFullName),
    modified: isoTime(item.modifiedAt),
    modifiedBy: person(item.modifiedBy, item.modifiedByFullName),
  });
}

/** A run that is still to come, as The Scheduler predicts it. */
export function describeUpcomingRun(value: unknown) {
  const run = asRecord(value);
  return defined({
    at: isoTime(run.executionTimestamp),
    scheduledIssue: scheduledIssueRef(run.scheduledJobId, run.scheduledJobName),
    project: scalar(run.projectKey),
    issueType: text(run.issueTypeName, 200),
    summary: text(run.issueSummary, 500),
    priority: text(run.priorityName, 100),
    assignee: text(run.assigneeDisplayName, 200),
    reporter: text(run.reporterDisplayName, 200),
    dueDate: scalar(run.dueDate),
    trigger: scalar(run.executionType),
    expectedResult: scalar(run.executionResult),
  });
}

const createdIssue = (value: unknown) => {
  const issue = asRecord(value);
  return defined({ key: scalar(issue.issueKey), summary: text(issue.issueSummary, 300), type: text(issue.issueTypeName, 200), status: text(issue.issueStatusName, 200) });
};

/** A past run: what triggered it, its result, the issue it created and, when it failed, why. */
export function describeRun(value: unknown) {
  const run = asRecord(value);
  const alsoCreated = asArray(run.createdIssues).map(createdIssue).filter((issue) => issue.key && issue.key !== run.issueKey);
  return defined({
    id: scalar(run.id),
    at: isoTime(run.firedAtTimestamp),
    scheduledIssue: scheduledIssueRef(run.scheduledJobId, run.scheduledJobName),
    trigger: scalar(run.executionType),
    result: scalar(run.executionResult),
    ranBy: person(run.firedByUserName, run.firedByFullName),
    triggeredByIssue: scalar(asRecord(run.transitionSource).issueKey),
    project: scalar(run.projectKey),
    issueKey: scalar(run.issueKey),
    issueSummary: text(run.issueSummary, 300),
    issueType: text(run.issueTypeName, 200),
    issueStatus: text(run.issueStatusName, 200),
    issueCreated: isoTime(run.createdTimestamp),
    alsoCreated: listOrNothing(alsoCreated),
    error: text(run.errorMessage, 1000),
    scheduledIssueDisabled: onlyIf(run.disabledSI),
  });
}
