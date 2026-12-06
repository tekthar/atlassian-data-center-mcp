import { OpenAPI } from '../jira-client/core/OpenAPI.js';
import { request as __request } from '../jira-client/core/request.js';
import { ProjectService, StatusService } from '../jira-client/index.js';
import { asArray, asRecord } from './context.js';

/*
 * Statuses and workflow schemes, for writing up how a project's workflows run. A project's workflow scheme comes from
 * /rest/api/2/project/{key}/workflowscheme. Jira Software 11.3.13 serves it to anyone who may administer the project
 * (WorkflowSchemeService checks EDIT_PROJECT_CONFIG), although Atlassian documents it for Jira administrators only.
 * When it refuses, the project settings page's own resource, /rest/projectconfig/1/workflowscheme/{key}, is tried
 * next, and then the statuses each issue type uses, which anyone who can browse the project may read.
 */

type JsonRecord = Record<string, unknown>;

export const statusOf = (error: unknown) => asRecord(error).status;
export const isRefusal = (error: unknown) => [401, 403].includes(Number(statusOf(error)));
export const textOrUndefined = (value: unknown) => (typeof value === 'string' && value.trim() !== '' ? value : undefined);

const SCHEME_REFUSED = (projectKey: string) =>
  `Reading the workflow scheme of ${projectKey} needs a project administrator of ${projectKey} or a Jira administrator, ` +
  'so these are the statuses each issue type\'s workflow uses instead. Ask an administrator for the workflow names to read ' +
  'the transitions with jira_getWorkflow.';

function shapeCategory(value: unknown) {
  const category = asRecord(value);
  return category.key === undefined && category.name === undefined ? undefined : { key: category.key, name: category.name };
}

export function shapeStatus(value: unknown) {
  const status = asRecord(value);
  return { id: status.id, name: status.name, description: textOrUndefined(status.description), category: shapeCategory(status.statusCategory) };
}

async function getProjectStatuses(projectKey: string) {
  const issueTypes = asArray(await ProjectService.getAllStatuses(projectKey)).map(asRecord);
  const unique = new Map<unknown, unknown>();
  issueTypes.flatMap((type) => asArray(type.statuses)).forEach((status) => unique.set(asRecord(status).id, status));
  return {
    projectKey,
    statuses: [...unique.values()].map(shapeStatus),
    issueTypes: issueTypes.map((type) => ({
      id: type.id,
      name: type.name,
      subtask: type.subtask,
      statuses: asArray(type.statuses).map((status) => asRecord(status).name),
    })),
  };
}

/** Every status with its category, or a project's: each status once, and the statuses each issue type uses. */
export async function getStatuses(projectKey?: string) {
  if (projectKey) return getProjectStatuses(projectKey.toUpperCase());
  return { statuses: asArray(await StatusService.getStatuses()).map(shapeStatus) };
}

async function schemeFromRestApi(projectKey: string) {
  const [scheme, project] = await Promise.all([
    ProjectService.getWorkflowSchemeForProject(projectKey).then(asRecord),
    ProjectService.getProject(projectKey).then(asRecord),
  ]);
  const mappings = asRecord(scheme.issueTypeMappings);
  return {
    workflowScheme: {
      id: scheme.id,
      name: scheme.name,
      description: textOrUndefined(scheme.description),
      defaultWorkflow: scheme.defaultWorkflow,
      draft: scheme.draft === true || undefined,
    },
    issueTypes: asArray(project.issueTypes).map(asRecord).map((type) => ({
      id: type.id,
      name: type.name,
      workflow: mappings[String(type.id)] ?? scheme.defaultWorkflow,
    })),
  };
}

async function schemeFromProjectConfig(projectKey: string) {
  const scheme = asRecord(await __request<unknown>(OpenAPI, {
    method: 'GET', url: '/projectconfig/1/workflowscheme/{projectKey}', path: { projectKey }, mediaType: 'application/json',
  }));
  const mappings = asArray(scheme.mappings).map(asRecord);
  const fallback = mappings.find((mapping) => mapping.default === true);
  const workflowFor = (typeId: unknown) => (mappings.find((mapping) =>
    asArray(mapping.issueTypes).map(String).includes(String(typeId))) ?? fallback)?.name;
  return {
    workflowScheme: {
      id: scheme.id,
      name: scheme.name,
      description: textOrUndefined(scheme.description),
      defaultWorkflow: fallback?.name,
      draft: scheme.draftScheme === true || undefined,
    },
    issueTypes: asArray(scheme.issueTypes).map(asRecord).map((type) => ({ id: type.id, name: type.name, workflow: workflowFor(type.id) })),
  };
}

const workflowNames = (issueTypes: Array<{ workflow: unknown }>) =>
  [...new Set(issueTypes.map((type) => type.workflow).filter((name) => typeof name === 'string'))];

/** Runs `read`, or answers undefined when Jira refuses it (or, with `orNotFound`, hides it behind a 404). */
async function unlessRefused<T>(read: () => Promise<T>, orNotFound = false): Promise<T | undefined> {
  try {
    return await read();
  } catch (error) {
    if (isRefusal(error) || (orNotFound && statusOf(error) === 404)) return undefined;
    throw error;
  }
}

/** A project's workflow scheme and the workflow of each of its issue types, or its statuses when that is refused. */
export async function getProjectWorkflowScheme(projectKey: string) {
  const key = projectKey.toUpperCase();
  // The project config resource answers 404 to anyone who may not administer the project.
  const scheme = await unlessRefused(() => schemeFromRestApi(key))
    ?? await unlessRefused(() => schemeFromProjectConfig(key), true);
  if (scheme) return { projectKey: key, ...scheme, workflows: workflowNames(scheme.issueTypes) };
  const { statuses, issueTypes } = await getProjectStatuses(key);
  return { projectKey: key, workflowScheme: null, note: SCHEME_REFUSED(key), statuses, issueTypes };
}
