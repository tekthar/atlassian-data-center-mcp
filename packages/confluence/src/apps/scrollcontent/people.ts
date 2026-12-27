import { UserService } from '../../confluence-client/services/UserService.js';
import { asArray, asRecord } from '../../tools/context.js';
import { person } from '../shape.js';

/*
 * Scroll Content Manager names people by their Confluence user key. Each key is looked up once, as "Display Name
 * (username)"; a key Confluence doesn't know, or won't show, stays as it is. Email addresses are never read.
 */

const MAX_LOOKUPS = 50;

export type UserNames = Map<string, string>;

/** The user keys in a list, skipping anything else. */
export const userKeys = (value: unknown): string[] =>
  asArray(value).filter((entry): entry is string => typeof entry === 'string' && entry !== '');

async function lookUp(key: string): Promise<[string, string]> {
  try {
    const user = asRecord(await UserService.getUser(undefined, key));
    return [key, person({ userName: user.username, displayName: user.displayName }) ?? key];
  } catch {
    return [key, key];
  }
}

/** Each distinct key's name, looking up at most 50. */
export async function resolveUsers(keys: string[]): Promise<UserNames> {
  const distinct = [...new Set(keys)].slice(0, MAX_LOOKUPS);
  return new Map(await Promise.all(distinct.map(lookUp)));
}

/** The names of the people a list of keys names. */
export const named = (names: UserNames, value: unknown): string[] => userKeys(value).map((key) => names.get(key) ?? key);
