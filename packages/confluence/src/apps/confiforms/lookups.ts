import { ContentResourceService } from '../../confluence-client/services/ContentResourceService.js';
import { UserService } from '../../confluence-client/services/UserService.js';
import { asRecord } from '../../tools/context.js';
import { scalar } from '../shape.js';

/*
 * An entry names people by username and other pages by id. Each is looked up once per call through Confluence's own
 * APIs as the caller, at most 50 of each: a person is named by display name only, and a page by the title Confluence
 * gives, only when the caller may see it. Anything not found, not shown or past the limit stays unnamed.
 */
const MAX_LOOKUPS = 50;
const USER_KEY = /^[0-9a-f]{32}$/i;
const PAGE_ID = /^\d{1,19}$/;

export type Names = Map<string, string>;

async function displayName(username: string): Promise<[string, string | undefined]> {
  const read = async (byKey: boolean) => asRecord(byKey
    ? await UserService.getUser(undefined, username)
    : await UserService.getUser(undefined, undefined, username));
  try {
    return [username, scalar((await read(false)).displayName)?.toString()];
  } catch {
    if (!USER_KEY.test(username)) return [username, undefined];
    try {
      return [username, scalar((await read(true)).displayName)?.toString()];
    } catch {
      return [username, undefined];
    }
  }
}

async function pageTitle(id: string): Promise<[string, string | undefined]> {
  try {
    const content = asRecord(await ContentResourceService.getContentById(id));
    return [id, scalar(content.title)?.toString() ?? `page ${id}`];
  } catch {
    return [id, undefined];
  }
}

async function lookUp(values: string[], find: (value: string) => Promise<[string, string | undefined]>) {
  const distinct = [...new Set(values.filter((value) => value !== ''))].slice(0, MAX_LOOKUPS);
  const found = await Promise.all(distinct.map(find));
  return new Map(found.filter((entry): entry is [string, string] => entry[1] !== undefined));
}

/** The display names of the people these usernames name, for those Confluence shows the caller. */
export const peopleNames = (usernames: string[]): Promise<Names> => lookUp(usernames, displayName);

/** The titles of the pages these ids name, for those the caller may see. */
export const pageTitles = (ids: string[]): Promise<Names> =>
  lookUp(ids.filter((id) => PAGE_ID.test(id)), pageTitle);
