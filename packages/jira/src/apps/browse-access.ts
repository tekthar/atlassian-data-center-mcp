import { MypermissionsService } from '../jira-client/services/MypermissionsService.js';
import { ProjectService } from '../jira-client/services/ProjectService.js';
import { asRecord } from '../tools/context.js';

/*
 * Several apps show what is in a Jira project without checking that the caller may browse it. Finding the project
 * isn't enough to tell: Jira also shows a project to its administrators, who may lack Browse projects.
 */

const statusOf = (error: unknown) => asRecord(error).status;
const idOf = (value: unknown) => (typeof value === 'number' || typeof value === 'string' ? String(value) : undefined);

/** Whether Jira gives the caller Browse projects in the project, named by key or by id. */
export async function mayBrowse(project: { key?: string; id?: unknown }): Promise<boolean> {
  const id = idOf(project.id);
  if (!project.key && !id) return false;
  try {
    const projectId = project.key ? undefined : id;
    const answer = asRecord(await MypermissionsService.getPermissions(undefined, project.key, undefined, projectId));
    return asRecord(asRecord(answer.permissions).BROWSE_PROJECTS).havePermission === true;
  } catch (error) {
    if ([400, 404].includes(statusOf(error) as number)) return false;
    throw error;
  }
}

/** The id of a project the caller may browse, named by key; otherwise the same refusal as for one that isn't there. */
export async function browsableProjectId(projectKey: string): Promise<string> {
  const key = projectKey.toUpperCase();
  const refusal = `Project ${key} was not found, or you may not browse it.`;
  if (!(await mayBrowse({ key }))) throw new Error(refusal);
  try {
    return String(asRecord(await ProjectService.getProject(key)).id);
  } catch (error) {
    if (statusOf(error) === 404) throw new Error(refusal);
    throw error;
  }
}

/** A project as the tools name it once the caller may browse it. */
export interface ProjectView { id: string; key?: string; name?: string }
export type Projects = ReadonlyMap<string, ProjectView>;

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

/** A project id given as a number or a string, trimmed; nothing for anything else. */
export const projectIdOf = (value: unknown) =>
  (typeof value === 'number' || (typeof value === 'string' && value.trim()) ? String(value).trim() : undefined);

async function viewOf(id: string): Promise<ProjectView | undefined> {
  if (!(await mayBrowse({ id }))) return undefined;
  try {
    const project = asRecord(await ProjectService.getProject(id));
    return { id, key: text(project.key), name: text(project.name) };
  } catch (error) {
    if (statusOf(error) === 404) return undefined;
    throw error;
  }
}

/** The projects among `ids` the caller may browse, each asked about once, with their keys and names. */
export async function browsableProjects(ids: Iterable<unknown>): Promise<Projects> {
  const wanted = [...new Set([...ids].map(projectIdOf).filter((id): id is string => id !== undefined))];
  const views = await Promise.all(wanted.map(viewOf));
  return new Map(views.filter((view): view is ProjectView => view !== undefined).map((view) => [view.id, view]));
}
