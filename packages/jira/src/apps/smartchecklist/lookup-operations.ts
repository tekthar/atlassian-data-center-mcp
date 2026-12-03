import { ProjectService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callSmartChecklist } from './client.js';
import { defined, shapeItem, stateOf, text } from './shape.js';

/*
 * The public API's other reads. GET /gadget lists the issues with items assigned to a user (`currentUser` for the
 * signed-in user), `num` issues a page from page 1, up to 50, in the projects given by id; it checks Browse Projects
 * on each issue and renders each item's text as HTML. GET /status lists the statuses an issue's or project's items can
 * take. GET /template/project/{projectId} lists a project's templates, or with global=true the templates shared with
 * every project, a page at a time from page 1; it needs Smart Checklists' permission to view templates there.
 */

const DEFAULT_PER_PAGE = 20;
const MAX_TEMPLATE_ITEMS = 100;

const projectIdOf = async (projectKey: string) => String(asRecord(await ProjectService.getProject(projectKey)).id);

export interface AssignedItemsQuery {
  username?: string;
  projectKeys?: string[];
  page?: number;
  perPage?: number;
}

/** The checklist items assigned to someone, by issue, with each issue's status. */
export async function getAssignedItems({ username, projectKeys = [], page = 1, perPage = DEFAULT_PER_PAGE }: AssignedItemsQuery) {
  const projectIds = await Promise.all(projectKeys.map(projectIdOf));
  const answer = asRecord(await callSmartChecklist({
    method: 'GET',
    url: '/gadget',
    query: { user: username ?? 'currentUser', page, num: perPage, ...(projectIds.length ? { projects: projectIds.join(',') } : {}) },
  }, 'Smart Checklists\' assigned items'));
  return defined({
    username: username ?? 'you',
    page,
    totalPages: answer.totalPages,
    issues: asArray(answer.issues).map(asRecord).map((issue) => {
      const items = asArray(issue.items).map((item) => shapeItem(item, true));
      return defined({ issueKey: issue.issueKey, summary: text(issue.issueSummary), status: asRecord(issue.status).name, items });
    }),
  });
}

/** The statuses checklist items can take in an issue or a project. */
export async function getStatuses(issueKey?: string, projectKey?: string) {
  const query = issueKey ? { issueKey } : { projectId: await projectIdOf(projectKey ?? '') };
  const statuses = asArray(await callSmartChecklist({ method: 'GET', url: '/status', query }, issueKey ? `Issue ${issueKey}` : `Project ${projectKey}`));
  return defined({
    issueKey,
    projectKey: issueKey ? undefined : projectKey,
    statuses: statuses.map(asRecord).map((status) => defined({
      id: status.id,
      name: status.name,
      state: stateOf(status),
      color: typeof status.color === 'string' ? status.color.toLowerCase() : undefined,
      default: status.default === true ? true : undefined,
      global: typeof status.global === 'boolean' ? status.global : undefined,
    })),
  });
}

function shapeTemplate(value: unknown) {
  const template = asRecord(value);
  const items = asArray(template.items).map(asRecord).map((item) => shapeItem({
    id: item.id, label: item.value, type: item.kind, mandatory: item.mandatory, description: item.description, status: item.status,
  }));
  return defined({
    id: template.id,
    name: template.name,
    enabled: typeof template.enabled === 'boolean' ? template.enabled : undefined,
    usageCount: template.usageCount,
    itemCount: items.length,
    items: items.slice(0, MAX_TEMPLATE_ITEMS),
    more: items.length > MAX_TEMPLATE_ITEMS ? true : undefined,
  });
}

/** A project's checklist templates, or the global ones, with their items. */
export async function getTemplates(projectKey: string, scope: 'project' | 'global' = 'project', page = 1) {
  const projectId = await projectIdOf(projectKey);
  const answer = asRecord(await callSmartChecklist({
    method: 'GET', url: '/template/project/{projectId}', path: { projectId }, query: { page, global: scope === 'global' },
  }, `Project ${projectKey}`));
  return defined({ projectKey, scope, page, totalPages: answer.totalPages, templates: asArray(answer.templates).map(shapeTemplate) });
}
