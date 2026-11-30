import { MyselfService, UserService } from '../jira-client/index.js';
import { asRecord } from '../tools/context.js';

/** The Jira user key an app names people by: the one given, or the token's own user's. */
export async function userKeyOrMine(given: string | undefined): Promise<string> {
  if (given) return given;
  const key = asRecord(await MyselfService.getUser()).key;
  if (typeof key !== 'string' || !key) throw new Error('Could not read your Jira user key; name the person by their user key.');
  return key;
}

/**
 * The user key for a username or user key. People name users by username, while some apps match only the key
 * (JIRAUSER10000 on newer instances). A name Jira doesn't know as a username is taken to be a key already.
 */
export async function userKeyFor(usernameOrKey: string): Promise<string> {
  try {
    const key = asRecord(await UserService.getUser1(false, undefined, usernameOrKey)).key;
    return typeof key === 'string' && key ? key : usernameOrKey;
  } catch (error) {
    if (asRecord(error).status === 404) return usernameOrKey;
    throw error;
  }
}
