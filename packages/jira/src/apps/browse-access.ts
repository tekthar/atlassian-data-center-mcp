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
