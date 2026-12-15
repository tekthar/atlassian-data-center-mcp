import { MypermissionsService } from '../jira-client/services/MypermissionsService.js';
import { JIRA_ADMIN_PERMISSIONS } from '../permissions.js';
import { asRecord } from '../tools/context.js';

/*
 * Some apps keep configuration that only their administration pages, for Jira administrators, show. The tools that read
 * it first ask Jira, as the caller, whether they are a Jira administrator.
 */

/** Whether Jira gives the caller the Jira administrators or system administrators permission. */
export async function isJiraAdministrator(): Promise<boolean> {
  const permissions = asRecord(asRecord(await MypermissionsService.getPermissions()).permissions);
  return JIRA_ADMIN_PERMISSIONS.some((key) => asRecord(permissions[key]).havePermission === true);
}

/** Refuses with `refusal` unless Jira gives the caller the Jira administrators or system administrators permission. */
export async function requireJiraAdministrator(refusal: string): Promise<void> {
  if (!(await isJiraAdministrator())) throw new Error(refusal);
}
