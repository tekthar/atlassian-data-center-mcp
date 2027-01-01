import { UserService } from '../jira-client/services/UserService.js';
import { asRecord } from '../tools/context.js';

/*
 * Apps name people by Jira user key or username, depending on where the value came from. The tools name them by the
 * display name Jira gives the caller, and leave out anyone Jira doesn't show them.
 */
export type People = ReadonlyMap<string, string>;

const statusOf = (error: unknown) => asRecord(error).status;

async function lookUp(key: string | undefined, username: string | undefined): Promise<string | undefined> {
  try {
    const name = asRecord(await UserService.getUser1(false, key, username)).displayName;
    return typeof name === 'string' && name.trim() ? name.trim() : undefined;
  } catch (error) {
    if ([400, 401, 403, 404].includes(statusOf(error) as number)) return undefined;
    throw error;
  }
}

/** The display name for a user key, or else for a username, as Jira shows it to the caller. */
const displayNameOf = async (ref: string) => (await lookUp(ref, undefined)) ?? lookUp(undefined, ref);

async function namesOf(refs: Iterable<string>, nameOf: (ref: string) => Promise<string | undefined>): Promise<People> {
  const wanted = [...new Set([...refs].filter((ref) => ref.length > 0))];
  const names = await Promise.all(wanted.map(async (ref) => [ref, await nameOf(ref)] as const));
  return new Map(names.filter((entry): entry is readonly [string, string] => entry[1] !== undefined));
}

/** Display names for the people named, each looked up once; those Jira doesn't show are left out. */
export const displayNames = (refs: Iterable<string>): Promise<People> => namesOf(refs, displayNameOf);

/** Display names for usernames, never read as user keys: a renamed user's key can equal another user's username. */
export const displayNamesOfUsernames = (usernames: Iterable<string>): Promise<People> =>
  namesOf(usernames, (username) => lookUp(undefined, username));

/** Display names for user keys, never read as usernames: a deleted user's key can equal another user's username. */
export const displayNamesOfKeys = (keys: Iterable<string>): Promise<People> =>
  namesOf(keys, (key) => lookUp(key, undefined));
