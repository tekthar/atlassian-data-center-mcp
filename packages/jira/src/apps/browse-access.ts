import { MypermissionsService } from '../jira-client/services/MypermissionsService.js';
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
