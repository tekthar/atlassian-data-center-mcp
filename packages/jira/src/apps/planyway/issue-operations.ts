import { IssueService, SearchService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { browsableProjectId } from '../browse-access.js';
import { browsableIssue } from '../issue-access.js';
import { displayNames } from '../people.js';
import { DEFAULT_ISSUES, MAX_PARTS } from './schemas.js';
import { assigneesOf, datesOf, defined, milestoneOf, nonEmpty, partOf, positive } from './shape.js';

/*
 * An issue's plan is kept in its properties, which Jira's API gives only for an issue the caller may browse. Planned
 * issues are found with Jira's own search as the caller, on the dates Planyway indexes from `planywayDates`, in a
 * project the caller may browse; the project goes into the query by the id Jira gave, and dates only as YYYY-MM-DD.
 */
const DATES = 'planywayDates';
const PARTS = 'planywayIssueParts';
const EPIC_MILESTONES = 'planywayEpicMilestones';

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

/** One of an issue's properties as Jira gives it to the caller; nothing when the issue has none. */
async function issueProperty(issueKey: string, propertyKey: string): Promise<unknown> {
  try {
    return asRecord(await IssueService.getProperty3(propertyKey, issueKey)).value;
  } catch (error) {
    if (asRecord(error).status === 404) return undefined;
    throw error;
  }
}

/** The search for a project's issues with planned dates, overlapping the days given if any. */
function plannedJql(projectId: string, from?: string, to?: string): string {
  const clauses = [`project = ${projectId}`];
  if (from) clauses.push(`issue.property[${DATES}].end >= "${from}"`);
  if (to) clauses.push(`issue.property[${DATES}].start <= "${to}"`);
  if (!from && !to) clauses.push(`issue.property[${DATES}].start is not EMPTY`);
  return `${clauses.join(' AND ')} ORDER BY key ASC`;
}

export async function listPlannedIssues(args: {
  projectKey: string; from?: string; to?: string; startAt?: number; maxResults?: number;
}) {
  if (args.from && args.to && args.from > args.to) throw new Error('from must not be after to.');
  const projectId = await browsableProjectId(args.projectKey);
  const startAt = args.startAt ?? 0;
  const result = asRecord(await SearchService.searchUsingSearchRequest({
    jql: plannedJql(projectId, args.from, args.to), startAt, maxResults: args.maxResults ?? DEFAULT_ISSUES,
    fields: ['summary'],
  }));
  const issues = await Promise.all(asArray(result.issues).map(asRecord).map(async (row) => defined({
    key: String(row.key), summary: text(asRecord(row.fields).summary),
    planned: datesOf(await issueProperty(String(row.key), DATES)),
  })));
  return defined({
    projectKey: args.projectKey.toUpperCase(), total: typeof result.total === 'number' ? result.total : undefined,
    startAt, issues,
  });
}

export async function getIssuePlan(args: { issueKey: string }) {
  const issue = await browsableIssue(args.issueKey);
  const [dates, parts, epicMilestones] = await Promise.all(
    [DATES, PARTS, EPIC_MILESTONES].map((key) => issueProperty(issue.key, key)),
  );
  const allParts = asArray(parts);
  const listed = allParts.slice(0, MAX_PARTS);
  const people = await displayNames(assigneesOf(listed));
  const milestones = asArray(epicMilestones);
  return defined({
    issueKey: issue.key, summary: issue.summary, planned: datesOf(dates),
    parts: nonEmpty(listed.map((part) => partOf(part, people))),
    partsNotListed: positive(allParts.length - listed.length),
    epicMilestones: nonEmpty(milestones.slice(0, MAX_PARTS).map(milestoneOf)),
    epicMilestonesNotListed: positive(milestones.length - MAX_PARTS),
  });
}
