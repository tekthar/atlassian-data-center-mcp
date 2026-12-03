import { IssueService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callIssueTemplates, callIssueTemplatesApi } from './client.js';
import { GROUPINGS, STATUSES } from './schemas.js';
import { defined, shapeDefault, shapeOptionGroup, shapeTreeGroup } from './shape.js';

/*
 * Reads only. The handlers behind these routes (TemplateGroupsGenerator.generate, TemplateOptionsService.buildOptions,
 * DefaultTemplateApi.getDefaultTemplates, TemplateCategoryService.getCategories and getCategoryTemplates) query the
 * app's tables; for a project and issue type, the options route builds an unsaved issue from IssueFactory to ask which
 * templates apply. The routes take Jira's numeric ids, except the options and default template routes, which also take
 * a project key.
 */

export interface TreeQuery {
  groupBy?: keyof typeof GROUPINGS;
  jiraStatus?: keyof typeof STATUSES;
  portalStatus?: keyof typeof STATUSES;
  subTasks?: boolean;
}

/** Every template, grouped by category, project or issue type. */
export async function getTemplates({ groupBy = 'category', jiraStatus, portalStatus, subTasks }: TreeQuery) {
  const tree = asRecord(await callIssueTemplates({
    method: 'GET',
    url: '/navigator',
    query: defined({
      grouping: GROUPINGS[groupBy],
      jiraStatus: jiraStatus && STATUSES[jiraStatus],
      portalStatus: portalStatus && STATUSES[portalStatus],
      subTasks,
    }),
  }, 'The template list'));
  const groups = asArray(tree.groups).map(shapeTreeGroup);
  const total = groups.reduce((sum, group) => sum + asArray(group.templates).length, 0);
  return { groupedBy: groupBy, total, groups };
}

export interface AvailableQuery {
  projectKey?: string;
  issueTypeId?: string;
  issueKey?: string;
  search?: string;
  page?: number;
  perPage?: number;
}

async function contextOf({ projectKey, issueTypeId, issueKey }: AvailableQuery) {
  if (issueKey) return { issueId: String(asRecord(await IssueService.getIssue1(issueKey, undefined, 'summary')).id) };
  return { projectId: projectKey, issueTypeId };
}

/** The templates offered when creating an issue of a type in a project, or on an existing issue, by category. */
export async function getAvailableTemplates(query: AvailableQuery) {
  const page = query.page ?? 1;
  const answer = asRecord(await callIssueTemplates({
    method: 'GET',
    url: '/template/options',
    query: defined({ ...(await contextOf(query)), term: query.search, page, pageSize: query.perPage }),
  }, query.issueKey ? `Issue ${query.issueKey}` : `Project ${query.projectKey}`));
  const groups = asArray(answer.results).map(shapeOptionGroup);
  const more = asRecord(answer.pagination).more === true;
  return defined({ page, nextPage: more ? page + 1 : undefined, groups });
}

/** The default template for each issue type and request type of a project. */
export async function getDefaultTemplates(projectKey: string) {
  const defaults = await callIssueTemplatesApi({
    method: 'GET', url: '/default-template/project/{projectIdOrKey}', path: { projectIdOrKey: projectKey },
  }, `Project ${projectKey}`);
  return { projectKey, defaults: asArray(defaults).map(shapeDefault) };
}

/** The template categories, or one category's templates by name. */
export async function getCategories(category?: string) {
  if (category) {
    const templates = await callIssueTemplates({ method: 'GET', url: '/template/category/templates', query: { name: category } }, `Category ${category}`);
    return { category, templates: asArray(templates).map(asRecord).map((template) => defined({ key: template.key, summary: template.summary })) };
  }
  const categories = await callIssueTemplates({ method: 'GET', url: '/template/category/all' }, 'The category list');
  return { categories: asArray(categories).map((value) => asRecord(value).name).filter(Boolean) };
}
