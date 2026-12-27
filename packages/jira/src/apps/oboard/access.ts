import { MypermissionsService } from '../../jira-client/index.js';
import { asRecord } from '../../tools/context.js';

/*
 * OKR in Jira shows its menu item and issue panel only to people with its own Jira global permission, OBoard access.
 * Each tool first asks Jira, as the caller, whether they have it, before the app's sign-in runs, and reads nothing from
 * the app without it.
 */
export const OBOARD_ACCESS_PERMISSION = 'com.oboard.okrplugin.access-to-oboard-plugin';

const NO_ACCESS = 'You don\'t have the OBoard access global permission, which OKR in Jira needs to show you its OKRs. A Jira administrator grants it in the global permissions.';
const UNKNOWN = 'Jira doesn\'t list OKR in Jira\'s OBoard access global permission, so the tools can\'t tell whether you may see its OKRs. Check that the app is installed and enabled.';

/** Refuses unless Jira gives the caller the app's access permission. */
export async function requireOboardAccess(): Promise<void> {
  const permissions = asRecord(asRecord(await MypermissionsService.getPermissions()).permissions);
  const access = asRecord(permissions[OBOARD_ACCESS_PERMISSION]);
  if (access.havePermission === true) return;
  throw new Error(Object.keys(access).length ? NO_ACCESS : UNKNOWN);
}
