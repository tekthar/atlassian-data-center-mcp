import { asArray, asRecord } from '../../tools/context.js';

/*
 * The app's people carry their email address, time zone and account id, and its reports the published link and the
 * code that opens it to anyone, and the people they are shared with. People are shown by name only, a report says
 * only whether it is published, and the rest is left out, as are a timesheet's raw time data and history.
 */
const text = (value: unknown): string | undefined =>
  (typeof value === 'string' && value.length > 0 ? value : undefined);

/** The app names ids ID in some beans and id in others. */
const idOf = (value: Record<string, unknown>) => value.ID ?? value.id;

/** Dates come as milliseconds since 1970 or as text. */
export const dateOf = (value: unknown) => (typeof value === 'number' ? new Date(value).toISOString() : text(value));

export function personOf(value: unknown) {
  const person = asRecord(value);
  const name = text(person.username);
  const displayName = text(person.displayName);
  return name || displayName ? { name, displayName } : undefined;
}

const isDefined = <T>(value: T | undefined): value is T => value !== undefined;
const pageName = (page: unknown) => text(asRecord(page).name) ?? text(asRecord(page).title);

export function reportOf(value: unknown) {
  const report = asRecord(value);
  return {
    id: idOf(report),
    name: report.name,
    description: text(report.description),
    category: text(report.category),
    owner: personOf(report.owner),
    owned: report.owned,
    readOnly: report.readOnly,
    canned: report.canned,
    pages: asArray(report.pages).map(pageName).filter(isDefined),
    lastModified: dateOf(report.lastModified),
    published: Boolean(text(report.publishedLink)),
    lastPublished: dateOf(report.lastPublishedDate),
    shareCount: report.shareCount,
    subscribed: report.subscribed,
    nextSend: dateOf(report.nextSendDate),
    lastRunStatus: text(report.lastRunStatus),
  };
}

export function teamOf(value: unknown) {
  const team = asRecord(value);
  return {
    id: idOf(team),
    name: text(team.name) ?? text(team.displayName),
    owner: personOf(team.owner),
    memberCount: team.memberCount,
    members: asArray(team.members).map(personOf).filter(isDefined),
    memberTeams: asArray(team.memberTeams).map((member) => text(asRecord(member).name)).filter(isDefined),
    canEdit: team.shareCanEdit,
  };
}

export function timesheetOf(value: unknown) {
  const timesheet = asRecord(value);
  return {
    id: idOf(timesheet),
    submitter: personOf(timesheet.submitter),
    from: timesheet.startDate,
    to: timesheet.endDate,
    status: timesheet.status,
    statusDate: dateOf(timesheet.statusDate),
    total: timesheet.total,
    approver: personOf(timesheet.approver),
    hasNextApprover: timesheet.hasNextApprover,
    lastUpdated: dateOf(timesheet.lastUpdateDate),
  };
}
