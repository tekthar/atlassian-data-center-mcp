import { asArray, asRecord } from '../../tools/context.js';
import { callTheScheduler, projectIdOf } from './client.js';
import { defined, describeScheduledIssue, describeScheduledIssueSummary, scalar, text } from './shape.js';

/*
 * GET /project/permissions/browse answers the projects The Scheduler is switched on for whose scheduled issues the
 * reader may browse, as ProjectBeans. GET /scheduled-issue/project/{projectId}?offset=&limit=&min=true pages a
 * project's scheduled issues by name, as { data, total }; GET /scheduled-issue takes the same query for every project
 * and answers Jira administrators only. When a project hides scheduled issues the reader can't manage, The Scheduler
 * drops them from the page after counting, so a page can be short while `total` still counts them. GET
 * /scheduled-issue/{id} answers one in full, with the fields it sets and its calendar.
 */

const DEFAULT_PAGE = 50;

export async function getProjects() {
  const projects = asArray(await callTheScheduler({ method: 'GET', url: '/project/permissions/browse' }, 'The project list'));
  return {
    total: projects.length,
    projects: projects.map(asRecord).map((project) => defined({ id: scalar(project.id), key: scalar(project.key), name: text(project.name, 300) })),
  };
}

async function readScheduledIssuePage(projectKey: string | undefined, query: Record<string, unknown>) {
  if (!projectKey) return callTheScheduler({ method: 'GET', url: '/scheduled-issue', query }, 'The scheduled issue list');
  const projectId = await projectIdOf(projectKey);
  return callTheScheduler({ method: 'GET', url: '/scheduled-issue/project/{projectId}', path: { projectId }, query }, `Project ${projectKey}`);
}

/** A page of a project's scheduled issues, or every project's for an administrator, by name. */
export async function getScheduledIssues(projectKey?: string, startAt = 0, maxResults = DEFAULT_PAGE) {
  const page = asRecord(await readScheduledIssuePage(projectKey, { offset: startAt, limit: maxResults, min: true }));
  const total = Number(page.total);
  return defined({
    project: projectKey,
    total: Number.isFinite(total) ? total : undefined,
    startAt,
    moreAvailable: Number.isFinite(total) && startAt + maxResults < total ? true : undefined,
    scheduledIssues: asArray(page.data).map(describeScheduledIssueSummary),
  });
}

export async function getScheduledIssue(scheduledIssueId: number) {
  const item = await callTheScheduler(
    { method: 'GET', url: '/scheduled-issue/{scheduledIssueId}', path: { scheduledIssueId } },
    `Scheduled issue ${scheduledIssueId}`,
  );
  return describeScheduledIssue(item);
}
