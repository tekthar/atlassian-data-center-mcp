import { browsableProjectId } from '../browse-access.js';
import { browsableIssue, issueKeysShown } from '../issue-access.js';
import { callTfs4Jira } from './client.js';
import { DEFAULT_CHECKINS } from './schemas.js';
import { changeSetsOf, checkinOf, defined, idOf, mentionedKeys, newestFirst, positive, type Json } from './shape.js';

/*
 * The plugin gives an issue's or a project's check-ins only to someone with View Development Tools in its project, but
 * looks the issue up without asking whether the caller may see it, and a project's check-ins may belong to issues the
 * caller may not see. So the tools ask Jira's issue API for the issue as the caller first, or whether they may browse
 * the project, and ask the plugin nothing otherwise. A project's check-in is given only when its comment or notes name
 * an issue of the project that Jira's search finds for the caller; the rest are counted. Issues a check-in names are
 * given with their summary only when Jira's search finds them for the caller.
 */
const DEV_TOOLS = 'TFS4JIRA refused this (401): it shows check-ins only to people with the View Development Tools '
  + 'permission in the project.';
/** The most of a project's newest check-ins whose issues the tools check. */
export const CHECKED_CHECKINS = 500;

const read = (url: string, path: Record<string, string>, query: Record<string, string>, subject: string) =>
  callTfs4Jira(url, { path, query }, subject, DEV_TOOLS);

/** Each check-in once, with what found it: its comment naming the issue, a synced work item, or both. */
function merged(sources: Array<[string, Json[]]>): Array<{ row: Json; foundBy: string[] }> {
  const byId = new Map<string, { row: Json; foundBy: string[] }>();
  for (const [source, rows] of sources) {
    for (const row of rows) {
      const id = idOf(row.id) ?? `#${byId.size}`;
      const entry = byId.get(id) ?? { row, foundBy: [] };
      entry.foundBy.push(source);
      byId.set(id, entry);
    }
  }
  return [...byId.values()].sort((left, right) => newestFirst(left.row, right.row));
}

export async function getIssueCheckins(args: { issueKey: string; includeSubtasks?: boolean; limit?: number }) {
  const issue = await browsableIssue(args.issueKey);
  const query = { withsubtasks: String(args.includeSubtasks === true) };
  const subject = `the check-ins of ${issue.key}`;
  const [named, associated] = await Promise.all([
    read('/changesets/issue/{issueKey}', { issueKey: issue.key }, query, subject),
    read('/changesets/associated/issue/{issueKey}', { issueKey: issue.key }, query, subject)
      .catch((error: unknown) => (error instanceof Error ? error : new Error(String(error)))),
  ]);
  const found = merged([['comment', changeSetsOf(named)],
    ['work item', associated instanceof Error ? [] : changeSetsOf(associated)]]);
  const listed = found.slice(0, args.limit ?? DEFAULT_CHECKINS);
  const shown = await issueKeysShown(listed.flatMap(({ row }) => mentionedKeys(row)));
  return defined({
    issueKey: issue.key, summary: issue.summary, total: found.length,
    checkins: listed.map(({ row, foundBy }) => checkinOf(row, shown, foundBy)),
    checkinsNotListed: positive(found.length - listed.length),
    workItemCheckinsNotRead: associated instanceof Error ? associated.message : undefined,
  });
}

/** Whether a check-in names an issue of the project that Jira's search found for the caller. */
const namesShownIssueOf = (projectKey: string, shown: ReadonlyMap<string, unknown>) => (row: Json) =>
  mentionedKeys(row).some((key) => key.startsWith(`${projectKey}-`) && shown.has(key));

export async function listProjectCheckins(args: { projectKey: string; limit?: number }) {
  const projectKey = args.projectKey.toUpperCase();
  await browsableProjectId(projectKey);
  const answer = await read('/changesets/project/{projectKey}', { projectKey }, {},
    `the check-ins of project ${projectKey}`);
  const rows = changeSetsOf(answer).sort(newestFirst);
  const checked = rows.slice(0, CHECKED_CHECKINS);
  const shown = await issueKeysShown(checked.flatMap(mentionedKeys));
  const kept = checked.filter(namesShownIssueOf(projectKey, shown));
  const listed = kept.slice(0, args.limit ?? DEFAULT_CHECKINS);
  return defined({
    projectKey, total: kept.length, checkins: listed.map((row) => checkinOf(row, shown)),
    checkinsNotListed: positive(kept.length - listed.length),
    checkinsHidden: positive(checked.length - kept.length),
    checkinsNotChecked: positive(rows.length - checked.length),
  });
}
