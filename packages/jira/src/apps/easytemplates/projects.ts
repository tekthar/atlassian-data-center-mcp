import { IssuetypeService } from '../../jira-client/services/IssuetypeService.js';
import { ProjectService } from '../../jira-client/services/ProjectService.js';
import { asArray, asRecord } from '../../tools/context.js';
import { mayBrowse } from '../browse-access.js';

/*
 * Easy Templates shows every template, and every issue in it, to anyone signed in. A template is open to all projects
 * or kept to some, and an issue in it can name the project it is created in. The tools show a project, and anything
 * kept to it, only once Jira says the caller has Browse projects there.
 */
export interface ProjectView { id: string; key?: string; name?: string }
export type Projects = ReadonlyMap<string, ProjectView>;

const statusOf = (error: unknown) => asRecord(error).status;
const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);
export const idOf = (value: unknown) =>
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
  const wanted = [...new Set([...ids].map(idOf).filter((id): id is string => id !== undefined))];
  const views = await Promise.all(wanted.map(viewOf));
  return new Map(views.filter((view): view is ProjectView => view !== undefined).map((view) => [view.id, view]));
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

/** Issue type names by id, when any are needed; none when Jira refuses. */
export async function issueTypeNames(needed: boolean): Promise<ReadonlyMap<string, string>> {
  if (!needed) return new Map();
  try {
    const types = asArray(await IssuetypeService.getIssueAllTypes()).map(asRecord);
    return new Map(types.map((type) => [String(type.id), String(type.name)]));
  } catch {
    return new Map();
  }
}
