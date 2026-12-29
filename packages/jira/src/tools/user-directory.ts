import { z } from 'zod';
import { respond, type AttachmentGatewaySide, type PolicyRegistrar, type ToolCatalog } from '@mcp-dc/common';
import type { JiraToolContext } from './context.js';
import { saveUserList } from './user-list-file.js';
import { UserScans, type DirectoryUser, type UserScan } from './user-scan.js';

export const USER_DIRECTORY_CATALOG: ToolCatalog = {
  toolsets: {},
  tools: {
    jira_listUsers: { toolset: 'jira_users', access: 'read' },
    // It only reads Jira; writing the file makes it a write in the client's eyes, as for a download that is saved.
    jira_exportUsers: { toolset: 'jira_users', access: 'read' },
  },
};

/** How long one call may read: AI apps give up on a tool call after about a minute. */
const BUDGET_MS = 40_000;
const DAY_MS = 86_400_000;
const DEFAULT_PAGE = 50;

interface UserFilters {
  includeInactive?: boolean;
  /** Read each user's last sign-in time (default true). */
  lastLogin?: boolean;
  /** Only users who signed in within this many days. */
  signedInWithinDays?: number;
  /** Only users who haven't signed in for this many days, or never. */
  notSignedInForDays?: number;
}

interface ListUsersOptions extends UserFilters {
  startAt?: number;
  maxResults?: number;
}

const readsLogins = (filters: UserFilters) =>
  filters.lastLogin !== false || filters.signedInWithinDays !== undefined || filters.notSignedInForDays !== undefined;

const signedInSince = (user: DirectoryUser, since: number) => typeof user.lastLogin === 'string' && Date.parse(user.lastLogin) >= since;

function signedInFilter(filters: UserFilters, now: number): (user: DirectoryUser) => boolean {
  const { signedInWithinDays: within, notSignedInForDays: quiet } = filters;
  return (user) => {
    if (within === undefined && quiet === undefined) return true;
    // A sign-in that wasn't read, or can't be read as a time, can't be checked against the days, so it's left out.
    if (user.lastLogin !== null && Number.isNaN(Date.parse(user.lastLogin ?? ''))) return false;
    if (within !== undefined && !signedInSince(user, now - within * DAY_MS)) return false;
    return quiet === undefined || !signedInSince(user, now - quiet * DAY_MS);
  };
}

const newestFirst = (a: DirectoryUser, b: DirectoryUser) =>
  String(b.lastLogin ?? '').localeCompare(String(a.lastLogin ?? '')) || a.name.localeCompare(b.name);

/** Counts over every account the scan covers, whatever the filters keep. */
function summarize(users: DirectoryUser[], withLogin: boolean, now: number) {
  if (!withLogin) return { accounts: users.length };
  const notRead = users.filter((user) => user.lastLogin === undefined).length;
  return {
    accounts: users.length,
    signedInLast30Days: users.filter((user) => signedInSince(user, now - 30 * DAY_MS)).length,
    signedInLast90Days: users.filter((user) => signedInSince(user, now - 90 * DAY_MS)).length,
    everSignedIn: users.filter((user) => typeof user.lastLogin === 'string').length,
    neverSignedIn: users.filter((user) => user.lastLogin === null).length,
    ...(notRead > 0 ? { notRead } : {}),
  };
}

function unfinished(scan: UserScan, tool: string) {
  const { listed, accounts, read } = scan.progress();
  const sofar = listed ? `Read the last sign-in of ${read} of ${accounts} users so far.` : `Found ${accounts} users so far.`;
  const next = scan.slowedDown ? 'Jira asked for fewer requests: wait a minute, then call' : 'Call';
  return { finished: false, progress: `${sofar} Not finished. ${next} ${tool} again with the same arguments to carry on; what's read is kept.` };
}

interface FinishedList {
  users: DirectoryUser[];
  summary: ReturnType<typeof summarize> & { asOf: string; matching?: number };
}

/** The matching users once the scan is finished, or how far it got in this call. */
async function matchingUsers(scans: UserScans, filters: UserFilters, tool: string): Promise<FinishedList | ReturnType<typeof unfinished>> {
  const withLogin = readsLogins(filters);
  const { scan, finished } = await scans.advance({ includeInactive: filters.includeInactive === true, lastLogin: withLogin }, Date.now() + BUDGET_MS);
  if (!finished) return unfinished(scan, tool);
  const asOf = scan.finishedAt ?? Date.now();
  const users = scan.users.filter(signedInFilter(filters, asOf)).sort(newestFirst);
  const filtered = filters.signedInWithinDays !== undefined || filters.notSignedInForDays !== undefined;
  return { users, summary: { asOf: new Date(asOf).toISOString(), ...summarize(scan.users, withLogin, asOf), ...(filtered ? { matching: users.length } : {}) } };
}

async function listUsers(scans: UserScans, options: ListUsersOptions, canExport: boolean) {
  const found = await matchingUsers(scans, options, 'jira_listUsers');
  if (!('users' in found)) return found;
  const startAt = options.startAt ?? 0;
  const users = found.users.slice(startAt, startAt + (options.maxResults ?? DEFAULT_PAGE));
  const next = startAt + users.length;
  if (next >= found.users.length) return { ...found.summary, startAt, users };
  const whole = canExport ? ' For the whole list, jira_exportUsers saves it as an Excel file with the same filters.' : '';
  return { ...found.summary, startAt, nextStartAt: next, more: `Shows ${users.length} of ${found.users.length} users.${whole}`, users };
}

async function exportUsers(scans: UserScans, filters: UserFilters, side: AttachmentGatewaySide) {
  const found = await matchingUsers(scans, filters, 'jira_exportUsers');
  if (!('users' in found)) return found;
  const savedPath = await saveUserList(found.users, readsLogins(filters), side);
  return { ...found.summary, savedPath, rows: found.users.length };
}

const filterFields = {
  includeInactive: z.boolean().optional().describe('Also list deactivated users (default false: active users only)'),
  lastLogin: z.boolean().optional().describe('Read each user\'s last sign-in time (default true). false is much faster on a large Jira'),
  signedInWithinDays: z.number().int().min(1).max(3650).optional().describe('Only users who signed in within this many days'),
  notSignedInForDays: z.number().int().min(1).max(3650).optional().describe('Only users who haven\'t signed in for this many days, or never'),
};

const listFields = {
  ...filterFields,
  startAt: z.number().int().min(0).optional().describe('Index of the first user to return (default 0); nextStartAt of the previous answer'),
  maxResults: z.number().int().min(1).max(500).optional().describe(`Users to return (default ${DEFAULT_PAGE}). The counts always cover everyone`),
};

const CARRIES_ON = 'With thousands of users it takes several calls: while the answer says finished: false, call it again with the same arguments.';

export function registerUserDirectoryTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  const scans = new UserScans();
  const side = context.saveSide;
  const canExport = side?.enabled === true;
  tools.registerTool('jira_listUsers', {
    description: `List the users of the ${context.instanceType} with when each last signed in (lastLogin, newest first; null = never), and count how many signed in lately, ever or never: active users by default, or deactivated ones too. Filters for who signed in within N days, or hasn't for N days, e.g. for a licence review. ${CARRIES_ON}${canExport ? ' To give the person the full list, use jira_exportUsers.' : ''}`,
    inputSchema: z.object(listFields),
  }, async (options) => respond(() => listUsers(scans, options, canExport), 'Error listing users'));

  if (!side) return;
  tools.optIn(canExport, side.turnOn ?? {}, side.offReason).registerTool('jira_exportUsers', {
    description: `Save the user list of the ${context.instanceType} as an Excel file in the person's files folder: name, username, email, active, and last sign-in, newest first. Takes the filters of jira_listUsers, and doesn't change Jira. ${CARRIES_ON} Returns savedPath: tell the person where the file is, and that it holds people's names and email addresses.`,
    inputSchema: z.object(filterFields),
    annotations: { readOnlyHint: false, destructiveHint: false },
  }, async (filters) => respond(() => exportUsers(scans, filters, side), 'Error saving the user list'));
}
