import { asArray, asRecord } from '../../tools/context.js';
import { isJiraAdministrator } from '../admin-access.js';
import { startAppRequest } from '../request.js';
import { readReportsTimesheets } from './client.js';

/*
 * The app shows itself only to Jira administrators and the groups its settings name, or to everyone when none is
 * named, but its REST API doesn't check this. So before reading anything the tools ask the app which groups those
 * are, and Jira whether the caller is an administrator or in one of them.
 */
const NO_ACCESS = 'Reports and Timesheets is open only to Jira administrators and the groups its settings name, and you are in none of them.';

const isText = (value: unknown): value is string => typeof value === 'string';

async function callerGroups(): Promise<Set<string>> {
  const request = startAppRequest('/api/2', { method: 'GET', url: '/myself', query: { expand: 'groups' } });
  const myself = asRecord(await request);
  return new Set(asArray(asRecord(myself.groups).items).map((group) => asRecord(group).name).filter(isText));
}

/** Throws unless the app's settings open it to the caller. */
export async function requireAppAccess(): Promise<void> {
  const permissions = await readReportsTimesheets('/admin-read/addOnPermissions', 'The app\'s access settings');
  const groups = asRecord(permissions).aio_access_create;
  if (!Array.isArray(groups) || await isJiraAdministrator()) return;
  const mine = await callerGroups();
  if (!groups.filter(isText).some((group) => mine.has(group))) throw new Error(NO_ACCESS);
}
