import { z } from 'zod';
import { respond, type PolicyRegistrar, type ToolCatalog } from '@mcp-dc/common';
import { adminRequest } from './admin-requests.js';
import { asArray, asRecord, type JiraToolContext } from './context.js';
import { textOrUndefined } from './workflow-operations.js';

/*
 * Every user in Jira's user directory with the time each last signed in. Jira lists users in pages without that time
 * (/rest/api/2/user/list); each user's own record has it (lastLoginTime), so it is read user by user, a few at a time,
 * within a time budget that fits one tool call.
 */

export const USER_DIRECTORY_CATALOG: ToolCatalog = {
  toolsets: {},
  tools: {
    jira_listUsers: { toolset: 'jira_users', access: 'read' },
  },
};

const PAGE = 1000;
const AT_ONCE = 8;
const BUDGET_MS = 40_000;
const DAY_MS = 86_400_000;

export interface ListUsersOptions {
  includeInactive?: boolean;
  /** Read each user's last sign-in time (default true). */
  lastLogin?: boolean;
  /** Only users who signed in within this many days; with lastLogin. */
  signedInWithinDays?: number;
  /** Only users who haven't signed in for this many days, or never; with lastLogin. */
  notSignedInForDays?: number;
  /** Where to carry on from: the nextCursor of the previous answer. */
  cursor?: string;
  maxUsers?: number;
}

export interface DirectoryUser {
  name: string;
  displayName?: string;
  emailAddress?: string;
  active: boolean;
  lastLogin?: string | null;
}

interface UserPage {
  users: DirectoryUser[];
  nextCursor?: string;
}

const shapeUser = (value: unknown): DirectoryUser => {
  const user = asRecord(value);
  return { name: String(user.name ?? ''), displayName: textOrUndefined(user.displayName), emailAddress: textOrUndefined(user.emailAddress), active: user.active === true };
};

async function userPage(cursor: string | undefined, maxResults: number): Promise<UserPage> {
  const page = asRecord(await adminRequest({ method: 'GET', url: '/api/2/user/list', query: { cursor, maxResults } }, (error) => error));
  const users = asArray(page.values).map(asRecord).filter((user) => user.deleted !== true).map(shapeUser);
  return { users, nextCursor: page.isLast === true ? undefined : textOrUndefined(String(page.nextCursor ?? '')) };
}

/** A user's last sign-in as an ISO time, or null when they never signed in. */
async function lastLoginOf(name: string): Promise<string | null> {
  const user = asRecord(await adminRequest({ method: 'GET', url: '/api/2/user', query: { username: name } }, (error) => error));
  const time = textOrUndefined(user.lastLoginTime);
  if (!time) return null;
  const at = new Date(time.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
  return Number.isNaN(at.getTime()) ? time : at.toISOString();
}

/** Reads last sign-ins a few at a time until done or the budget runs out; returns how many were read. */
async function fillLastLogins(users: DirectoryUser[], deadline: number): Promise<number> {
  let next = 0;
  const worker = async () => {
    while (next < users.length && Date.now() < deadline) {
      const user = users[next++];
      user.lastLogin = await lastLoginOf(user.name).catch(() => undefined);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  return users.filter((user) => user.lastLogin !== undefined).length;
}

function signedInFilter(options: ListUsersOptions, now = Date.now()): (user: DirectoryUser) => boolean {
  const since = options.signedInWithinDays === undefined ? undefined : now - options.signedInWithinDays * DAY_MS;
  const quietSince = options.notSignedInForDays === undefined ? undefined : now - options.notSignedInForDays * DAY_MS;
  return (user) => {
    if (since === undefined && quietSince === undefined) return true;
    // A sign-in that wasn't read, or can't be read as a time, can't be checked against the days, so it's left out.
    const at = user.lastLogin === null ? undefined : Date.parse(user.lastLogin ?? '');
    if (Number.isNaN(at)) return false;
    if (since !== undefined && (at === undefined || at < since)) return false;
    return quietSince === undefined || at === undefined || at < quietSince;
  };
}

/** Collects users page by page from the cursor until maxUsers are found or the directory ends. */
async function collectUsers(options: ListUsersOptions, limit: number): Promise<UserPage> {
  const users: DirectoryUser[] = [];
  let cursor = options.cursor;
  do {
    const page = await userPage(cursor, Math.min(PAGE, limit - users.length));
    users.push(...page.users.filter((user) => options.includeInactive || user.active));
    cursor = page.nextCursor;
  } while (cursor !== undefined && users.length < limit);
  return { users, nextCursor: cursor };
}

export async function listUsers(options: ListUsersOptions = {}, deadline = Date.now() + BUDGET_MS) {
  const limit = options.maxUsers ?? 2000;
  const { users, nextCursor } = await collectUsers(options, limit);
  const withLogin = options.lastLogin !== false || options.signedInWithinDays !== undefined || options.notSignedInForDays !== undefined;
  const read = withLogin ? await fillLastLogins(users, deadline) : 0;
  const complete = !withLogin || read === users.length;
  const filtered = options.signedInWithinDays !== undefined || options.notSignedInForDays !== undefined;
  const kept = withLogin ? users.filter(signedInFilter(options)) : users;
  kept.sort((a, b) => String(b.lastLogin ?? '').localeCompare(String(a.lastLogin ?? '')) || a.name.localeCompare(b.name));
  return {
    count: kept.length,
    scanned: users.length,
    ...(nextCursor ? { nextCursor, more: 'More users follow: call again with this cursor.' } : {}),
    ...(complete ? {} : { incomplete: `Only ${read} of ${users.length} last sign-ins were read in time; ${filtered ? 'the day filters left the others out' : 'users without lastLogin weren\'t read'}. Ask for fewer users with maxUsers, then carry on with the cursor.` }),
    users: kept,
  };
}

const schema = {
  includeInactive: z.boolean().optional().describe('Also list deactivated users (default false: active users only)'),
  lastLogin: z.boolean().optional().describe('Read each user\'s last sign-in time (default true). null means they never signed in'),
  signedInWithinDays: z.number().int().min(1).max(3650).optional().describe('Only users who signed in within this many days'),
  notSignedInForDays: z.number().int().min(1).max(3650).optional().describe('Only users who haven\'t signed in for this many days, or never'),
  maxUsers: z.number().int().min(1).max(5000).optional().describe('How many users to read in this call (default 2000)'),
  cursor: z.string().optional().describe('nextCursor from the previous answer, to carry on'),
};

export function registerUserDirectoryTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('jira_listUsers', {
    description: `List the users of the ${context.instanceType} with when each last signed in (lastLogin, newest first; null = never): active users by default, or deactivated ones too. Filters for who signed in within N days, or hasn't for N days, e.g. for a licence review. Reads up to 2000 users per call; nextCursor carries on.`,
    inputSchema: z.object(schema),
  }, async (options) => respond(() => listUsers(options), 'Error listing users'));
}
