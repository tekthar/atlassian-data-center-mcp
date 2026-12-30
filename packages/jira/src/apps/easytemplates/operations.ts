import { asArray, asRecord } from '../../tools/context.js';
import { browsableProjectId, browsableProjects, projectIdOf, type Projects } from '../browse-access.js';
import { issueTypeNames } from '../issue-types.js';
import { displayNames } from '../people.js';
import { issuePrefix, META_PREFIX, readEntries, readEntry, USAGE_PREFIX } from './client.js';
import { jiraFields, peopleIn } from './fields.js';
import { DEFAULT_PAGE } from './schemas.js';
import {
  isOpenToAll, isVisible, issueOf, issueOrder, issueProjectOf, projectIdsIn, scopedIds, templateOf, variablesOf,
  type Place,
} from './shape.js';

/*
 * The app's reads check only that someone is signed in, and its pages offer a template in a project when it is open
 * to all projects or kept to that one. So a template is shown only when it is open to all projects or kept to one the
 * caller may browse. An issue of a template that is created in a project the caller may not browse is left out and
 * counted, and so are the projects a template is kept to that the caller may not browse.
 */

const contains = (value: unknown, search: string | undefined) =>
  !search || (typeof value === 'string' && value.toLowerCase().includes(search.toLowerCase()));

const stringsIn = (values: unknown[]) => values.filter((value): value is string => typeof value === 'string');

const hasDefaults = (templates: Record<string, unknown>[]) =>
  templates.some((meta) => asArray(meta.defaultInContexts).length > 0);

/** Every template the app keeps, and when each was last used, by template id. */
async function allTemplates() {
  const [metas, usage] = await Promise.all([readEntries(META_PREFIX), readEntries(USAGE_PREFIX)]);
  const templates = [...metas].filter(([key]) => key.startsWith(META_PREFIX))
    .map(([, body]) => asRecord(body)).filter((meta) => typeof meta.id === 'string');
  return { templates, usageOf: (id: unknown) => usage.get(`${USAGE_PREFIX}${String(id)}`) };
}

export interface ListTemplatesArgs { projectKey?: string; search?: string; startAt?: number; maxResults?: number }

export async function listTemplates(args: ListTemplatesArgs) {
  const { startAt = 0, maxResults = DEFAULT_PAGE } = args;
  const projectId = args.projectKey ? await browsableProjectId(args.projectKey) : undefined;
  const { templates, usageOf } = await allTemplates();
  const projects = await browsableProjects(templates.flatMap(projectIdsIn));
  const matching = templates
    .filter((meta) => isVisible(meta, projects) && contains(meta.name, args.search))
    .filter((meta) => !projectId || isOpenToAll(meta) || scopedIds(meta).includes(projectId))
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const page = matching.slice(startAt, startAt + maxResults);
  const [people, issueTypes] = await Promise.all([
    displayNames(stringsIn(page.map((meta) => meta.createdBy))), issueTypeNames(hasDefaults(page)),
  ]);
  const next = startAt + page.length;
  return {
    project: args.projectKey?.toUpperCase(),
    total: matching.length,
    startAt,
    templates: page.map((meta) => templateOf(meta, { projects, people, issueTypes, usage: usageOf(meta.id) })),
    nextStartAt: next < matching.length ? next : undefined,
  };
}

/** When the template was last used, or nothing when it never was. */
async function usageOf(templateId: string): Promise<unknown> {
  try {
    return await readEntry(`${USAGE_PREFIX}${templateId}`, 'never used');
  } catch {
    return undefined;
  }
}

/** A page of the template's issues, leaving out those created in a project the caller may not browse. */
async function issuesPage(templateId: string, page: Place[], projects: Projects, asked: ReadonlySet<string>) {
  const entries = await readEntries(issuePrefix(templateId));
  const rows = page.map((place) => ({ place, issue: asRecord(entries.get(`${issuePrefix(templateId)}${place.id}`)) }));
  const named = rows.map((row) => issueProjectOf(row.issue)?.id).filter((id): id is string => id !== undefined);
  const all: Projects = new Map([...projects, ...await browsableProjects(named.filter((id) => !asked.has(id)))]);
  const shown = rows.filter((row) => {
    const project = issueProjectOf(row.issue);
    return !project || (project.id !== undefined && all.has(project.id));
  });
  return { shown, hidden: rows.length - shown.length, projects: all };
}

export interface GetTemplateArgs { templateId: string; issuesStartAt?: number; maxIssues?: number }

export async function getTemplate({ templateId, issuesStartAt = 0, maxIssues = DEFAULT_PAGE }: GetTemplateArgs) {
  const notFound = `Template ${templateId} was not found, or you may not see it.`;
  const meta = await readEntry(`${META_PREFIX}${templateId}`, notFound);
  const asked = projectIdsIn(meta);
  const projects = await browsableProjects(asked);
  if (typeof meta.id !== 'string' || !isVisible(meta, projects)) throw new Error(notFound);
  const order = issueOrder(meta);
  const page = order.slice(issuesStartAt, issuesStartAt + maxIssues);
  const askedIds = new Set(asked.map(projectIdOf).filter((id): id is string => id !== undefined));
  const [issues, fields, usage] = await Promise.all([
    issuesPage(templateId, page, projects, askedIds),
    jiraFields(), usageOf(templateId),
  ]);
  const [people, issueTypes] = await Promise.all([
    displayNames([...stringsIn([meta.createdBy]), ...issues.shown.flatMap((row) => peopleIn(row.issue, fields))]),
    issueTypeNames(hasDefaults([meta])),
  ]);
  const context = { projects: issues.projects, people, issueTypes, fields };
  const next = issuesStartAt + page.length;
  return {
    ...templateOf(meta, { ...context, usage }),
    variables: variablesOf(meta),
    issuesStartAt,
    issues: issues.shown.map((row) => issueOf(row.place, row.issue, meta, context)),
    issuesHidden: issues.hidden > 0 ? issues.hidden : undefined,
    nextIssuesStartAt: next < order.length ? next : undefined,
  };
}
