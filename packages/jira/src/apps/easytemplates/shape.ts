import { asArray, asRecord } from '../../tools/context.js';
import { projectIdOf, type Projects } from '../browse-access.js';
import type { People } from '../people.js';
import { fieldsOf, type Fields } from './fields.js';

/*
 * A template is open to all projects (scope 0, the default) or kept to the projects it lists (scope 1), and can be
 * the default for an issue type in a project. It creates a tree of issues, and its variables ask for values when it
 * is used. Projects the caller may not browse are counted, not named; a variable's default person is left out, as are
 * icons and the Jira issue a template issue was made from.
 */
const SCOPE_PROJECTS = 1;

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);
const listOrNothing = <T>(items: T[]) => (items.length > 0 ? items : undefined);

export const scopedIds = (meta: Record<string, unknown>) =>
  asArray(meta.scopeValue).map(projectIdOf).filter((id): id is string => id !== undefined);
export const isOpenToAll = (meta: Record<string, unknown>) => meta.scope !== SCOPE_PROJECTS;

/** Whether the caller may see a template: it is open to all projects, or kept to one they may browse. */
export const isVisible = (meta: Record<string, unknown>, projects: Projects) =>
  isOpenToAll(meta) || scopedIds(meta).some((id) => projects.has(id));

/** The projects a template names, to ask Jira about each once. */
export const projectIdsIn = (meta: Record<string, unknown>) =>
  [...scopedIds(meta), ...asArray(meta.defaultInContexts).map((context) => asRecord(context).projectId)];

function availability(meta: Record<string, unknown>, projects: Projects) {
  if (isOpenToAll(meta)) return { availableInAllProjects: true };
  const ids = scopedIds(meta);
  const shown = ids.flatMap((id) => {
    const project = projects.get(id);
    return project ? [{ key: project.key, name: project.name }] : [];
  });
  return { availableIn: shown, projectsHidden: ids.length > shown.length ? ids.length - shown.length : undefined };
}

function defaultsOf(meta: Record<string, unknown>, projects: Projects, issueTypes: ReadonlyMap<string, string>) {
  return listOrNothing(asArray(meta.defaultInContexts).map(asRecord).flatMap((context) => {
    const project = projects.get(projectIdOf(context.projectId) ?? '');
    const typeId = String(context.issueTypeId);
    return project ? [{ project: project.key, issueType: issueTypes.get(typeId) ?? typeId }] : [];
  }));
}

export interface TemplateContext {
  projects: Projects;
  people: People;
  issueTypes: ReadonlyMap<string, string>;
  usage?: unknown;
}

const lastUsedOf = (usage: unknown) => {
  const at = asRecord(usage).lastUsed;
  return typeof at === 'number' && at > 0 ? new Date(at).toISOString() : undefined;
};

/** What the caller may see of a template, with its variables by label. */
export function templateOf(meta: Record<string, unknown>, context: TemplateContext) {
  return {
    id: text(meta.id),
    name: text(meta.name),
    issueType: text(asRecord(meta.issuetype).name),
    issueCount: Object.keys(asRecord(meta.issues)).length,
    createsChildIssues: typeof meta.createChildren === 'boolean' ? meta.createChildren : undefined,
    ...availability(meta, context.projects),
    defaultFor: defaultsOf(meta, context.projects, context.issueTypes),
    variables: listOrNothing(asArray(meta.variables).map((variable) => text(asRecord(variable).label)).filter(Boolean)),
    createdBy: typeof meta.createdBy === 'string' ? context.people.get(meta.createdBy) : undefined,
    lastUsed: lastUsedOf(context.usage),
  };
}

/** The values a template asks for when used: each one's label, description, type, options and default. */
export function variablesOf(meta: Record<string, unknown>) {
  return listOrNothing(asArray(meta.variables).map(asRecord).map((variable) => ({
    label: text(variable.label),
    description: text(variable.description),
    type: text(variable.type),
    required: typeof variable.required === 'boolean' ? variable.required : undefined,
    options: listOrNothing(asArray(asRecord(variable.config).options).filter((option) => typeof option === 'string')),
    default: variable.type === 'user' ? undefined : variable.default ?? undefined,
    usedInIssues: asArray(variable.issueIds).length,
  })));
}

export interface Place { id: string; parentId?: string; level: number }

/** The template's issues in the order of its tree, each with its parent and depth; any the tree misses come last. */
export function issueOrder(meta: Record<string, unknown>): Place[] {
  const issues = asRecord(meta.issues);
  const tree = asRecord(meta.tree);
  const order: Place[] = [];
  const seen = new Set<string>();
  const visit = (id: string, parentId: string | undefined, level: number) => {
    if (seen.has(id) || !(id in issues)) return;
    seen.add(id);
    order.push({ id, parentId, level });
    asArray(tree[id]).forEach((child) => visit(String(child), id, level + 1));
  };
  asArray(tree.root).forEach((id) => visit(String(id), undefined, 0));
  Object.keys(issues).forEach((id) => visit(id, text(asRecord(issues[id]).parentId), 0));
  return order;
}

/** The project an issue of the template is created in, when it names one. */
export const issueProjectOf = (issue: Record<string, unknown>) => {
  const project = asRecord(asRecord(issue.fields).project);
  return Object.keys(project).length > 0 ? { id: projectIdOf(project.id) } : undefined;
};

/** One issue of the template: where it sits, its summary, type and project, and the values it fills in. */
export function issueOf(place: Place, issue: Record<string, unknown>, meta: Record<string, unknown>, context: {
  fields: Fields; people: People; projects: Projects;
}) {
  const values = asRecord(issue.fields);
  const projectId = issueProjectOf(issue)?.id;
  return {
    id: place.id,
    parentId: place.parentId,
    level: place.level,
    summary: text(values.summary) ?? text(asRecord(asRecord(meta.issues)[place.id]).name),
    issueType: text(asRecord(values.issuetype).name),
    project: projectId ? context.projects.get(projectId)?.key : undefined,
    ...fieldsOf(issue, context.fields, context.people),
  };
}
