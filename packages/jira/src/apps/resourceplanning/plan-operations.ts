import { IssueService, ProjectService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callResourcePlanning } from './client.js';
import { defined, describeNote, describePlanChange, describeTask } from './shape.js';

/*
 * POST /tasks/search answers { tasks } for the projects, people and issues its body names, all of them, unpaged; an
 * empty or missing list doesn't filter. With `startDate` and `endDate` it keeps the tasks that overlap them, or with
 * `restrict` those that lie within them. It doesn't check the reader's project permissions, so the tools look projects
 * and issues up in Jira first, which answers 404 for one the reader may not browse, and keep only tasks in projects
 * Jira lists for the reader when the query names neither. GET /tasks/issues?issueKey= answers an issue's tasks and GET
 * /plan-history?issueId= a page of its plan changes, newest first; both check the issue's project. GET
 * /tasks/{taskId}/notes answers a task's notes to readers who may schedule, assign or edit its issue.
 */

const DEFAULT_TASKS = 200;
const DEFAULT_HISTORY = 20;

export interface PlannedWorkQuery {
  projectKeys?: string[];
  assignees?: string[];
  issueKeys?: string[];
  from?: string;
  to?: string;
  withinOnly?: boolean;
  maxResults?: number;
}

const projectIdOf = async (projectKey: string) => Number(asRecord(await ProjectService.getProject(projectKey)).id);
const issueIdOf = async (issueKey: string) => Number(asRecord(await IssueService.getIssue1(issueKey, undefined, 'summary')).id);

function checkQuery(query: PlannedWorkQuery): void {
  if (!query.projectKeys?.length && !query.assignees?.length && !query.issueKeys?.length) {
    throw new Error('Name at least one project, assignee or issue.');
  }
  if (Boolean(query.from) !== Boolean(query.to)) throw new Error('Give both from and to, or neither.');
  if (query.from && query.to && query.from > query.to) throw new Error('`from` is after `to`.');
}

async function browsableProjectIds(): Promise<Set<number>> {
  const projects = asArray(await ProjectService.getAllProjects()).map(asRecord);
  return new Set(projects.map((project) => Number(project.id)));
}

const byStart = (left: Record<string, unknown>, right: Record<string, unknown>) =>
  String(left.startDate ?? '').localeCompare(String(right.startDate ?? '')) || String(left.issueKey ?? '').localeCompare(String(right.issueKey ?? ''));

/** The work planned for projects, people or issues, soonest first, in projects the reader may browse. */
export async function getPlannedWork(query: PlannedWorkQuery) {
  checkQuery(query);
  const [projectIds, issueIds] = await Promise.all([
    Promise.all((query.projectKeys ?? []).map(projectIdOf)),
    Promise.all((query.issueKeys ?? []).map(issueIdOf)),
  ]);
  const body = defined({
    projectIds, memberIds: query.assignees ?? [], issueIds, startDate: query.from, endDate: query.to, restrict: query.withinOnly === true,
  });
  const answer = asRecord(await callResourcePlanning({ method: 'POST', url: '/tasks/search', body }, 'The task search'));
  let tasks = asArray(answer.tasks).map(asRecord);
  if (!projectIds.length && !issueIds.length) {
    const browsable = await browsableProjectIds();
    tasks = tasks.filter((task) => browsable.has(Number(task.projectId)));
  }
  const limit = query.maxResults ?? DEFAULT_TASKS;
  return defined({
    total: tasks.length,
    moreAvailable: tasks.length > limit ? true : undefined,
    tasks: tasks.sort(byStart).slice(0, limit).map(describeTask),
  });
}

/** An issue's planned tasks and its latest plan changes. */
export async function getIssuePlan(issueKey: string, maxHistory = DEFAULT_HISTORY) {
  const issueId = await issueIdOf(issueKey);
  const [tasks, history] = await Promise.all([
    callResourcePlanning({ method: 'GET', url: '/tasks/issues', query: { issueKey } }, `Issue ${issueKey}`),
    maxHistory > 0
      ? callResourcePlanning({ method: 'GET', url: '/plan-history', query: { issueId, limit: maxHistory, offset: 0 } }, `Issue ${issueKey}'s plan history`)
      : Promise.resolve(undefined),
  ]);
  const page = asRecord(history);
  return defined({
    issueKey,
    tasks: asArray(tasks).map(asRecord).sort(byStart).map(describeTask),
    historyTotal: history === undefined ? undefined : Number(page.total) || 0,
    history: history === undefined ? undefined : asArray(page.values).map(describePlanChange),
  });
}

export async function getTaskNotes(taskId: number) {
  const notes = asArray(await callResourcePlanning({ method: 'GET', url: '/tasks/{taskId}/notes', path: { taskId } }, `Task ${taskId}`));
  return { taskId, total: notes.length, notes: notes.map(describeNote) };
}
