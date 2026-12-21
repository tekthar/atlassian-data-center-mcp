import { SearchService } from '../../jira-client/index.js';
import { StatusService } from '../../jira-client/services/StatusService.js';
import { asArray, asRecord } from '../../tools/context.js';
import { browsableProjectId, mayBrowse } from '../browse-access.js';
import { issueIdOf, issuesShown } from '../issue-access.js';
import { displayNames } from '../people.js';
import { callStoryMap } from './client.js';
import { DEFAULT_GOALS, DEFAULT_ISSUES } from './schemas.js';
import { defined, goalPeople, idOf, shapeGoal, text } from './shape.js';

/*
 * The app lists a project's goals, and finds goals by summary across projects, without asking whether the caller may
 * browse the project, so the tools ask Jira first and ask the app only about a project Jira lets them browse. The
 * route that reads one goal checks Browse projects itself; the tools still ask Jira about the goal's own project
 * before naming any issue on it. The issues on a goal are found with Jira's search, as the caller, by the issue
 * property the app sets on them, so only issues the caller may see are named. A goal's linked issue is named only
 * when Jira's search finds it for them.
 */

type Json = Record<string, unknown>;

/** Jira's status names, by id, for the statuses goals are in; none when no goal has one. */
async function statusNames(ids: (string | undefined)[]): Promise<ReadonlyMap<string, string>> {
  if (!ids.some(Boolean)) return new Map();
  const statuses = asArray(await StatusService.getStatuses()).map(asRecord);
  return new Map(statuses.map((status) => [String(status.id), text(status.name) ?? String(status.id)]));
}

/** Goals as the tools give them, with what Jira shows the caller of their people, statuses and linked issues. */
async function shapeGoals(goals: Json[]) {
  const [people, statuses, shown] = await Promise.all([
    displayNames(goals.flatMap(goalPeople)),
    statusNames(goals.map((goal) => idOf(goal.statusId))),
    issuesShown(goals.map((goal) => goal.issueId)),
  ]);
  const linkedIssueOf = (goal: Json) => shown.get(issueIdOf(goal.issueId) ?? '');
  const hidden = goals.filter((goal) => issueIdOf(goal.issueId) && !linkedIssueOf(goal)).length;
  const shaped = goals.map((goal) => shapeGoal(goal, { people, statuses, linkedIssue: linkedIssueOf(goal) }));
  return { goals: shaped, linkedIssuesHidden: hidden || undefined };
}

export interface ListGoalsArgs {
  projectKey: string;
  search?: string;
  startAt?: number;
  maxResults?: number;
}

/** A project's story map goals, in the app's order, a page at a time. */
export async function listGoals({ projectKey, search, startAt = 0, maxResults = DEFAULT_GOALS }: ListGoalsArgs) {
  const project = projectKey.toUpperCase();
  const projectId = await browsableProjectId(project);
  const answer = await callStoryMap('/goal', { projectId }, `The story map of ${project}`);
  const wanted = search?.toLowerCase();
  const goals = asArray(answer).map(asRecord).filter((goal) => idOf(goal.projectId) === projectId)
    .filter((goal) => !wanted || (text(asRecord(goal.fields).summary) ?? '').toLowerCase().includes(wanted));
  const page = goals.slice(startAt, startAt + maxResults);
  const shaped = await shapeGoals(page);
  const nextStartAt = startAt + page.length < goals.length ? startAt + page.length : undefined;
  return defined({ project, total: goals.length, startAt, ...shaped, nextStartAt });
}

export interface ListGoalIssuesArgs {
  goalId: string;
  startAt?: number;
  maxResults?: number;
}

/** A goal the caller may see: the app's route checks Browse projects, and Jira is asked about its project too. */
async function visibleGoal(goalId: string): Promise<Json> {
  const refusal = `Goal ${goalId} was not found, or you may not browse its project.`;
  const goal = asRecord(await callStoryMap(`/goal/${goalId}`, undefined, `Goal ${goalId}`, refusal));
  const projectId = idOf(goal.projectId);
  if (idOf(goal.id) !== goalId || !projectId || !(await mayBrowse({ id: projectId }))) throw new Error(refusal);
  return goal;
}

const shapeIssue = (issue: Json) => {
  const fields = asRecord(issue.fields);
  return defined({
    issueKey: text(issue.key), summary: text(fields.summary),
    type: text(asRecord(fields.issuetype).name), status: text(asRecord(fields.status).name),
  });
};

/** The issues the app has placed on a goal, as Jira's search finds them for the caller, a page at a time. */
export async function listGoalIssues({ goalId, startAt = 0, maxResults = DEFAULT_ISSUES }: ListGoalIssuesArgs) {
  const goal = await visibleGoal(goalId);
  const result = asRecord(await SearchService.searchUsingSearchRequest({
    jql: `issue.property[goalId].value = "${goalId}" ORDER BY key ASC`, startAt, maxResults,
    fields: ['summary', 'issuetype', 'status'],
  }));
  const issues = asArray(result.issues).map(asRecord).map(shapeIssue);
  const total = typeof result.total === 'number' ? result.total : issues.length;
  const nextStartAt = startAt + issues.length < total ? startAt + issues.length : undefined;
  return defined({ goalId, summary: text(asRecord(goal.fields).summary), total, startAt, issues, nextStartAt });
}
