import { SearchService } from '../../confluence-client/services/SearchService.js';
import { SpaceService } from '../../confluence-client/services/SpaceService.js';
import { UserService } from '../../confluence-client/services/UserService.js';
import { escapeSearchTextForCql } from '../../confluence-service.js';
import { asArray, asRecord } from '../../tools/context.js';
import { defined, scalar } from '../shape.js';
import { callHandy } from './client.js';
import { statusSetOf } from './shape.js';

/*
 * Pages are found by Confluence's own search, as the caller, through the CQL fields the app adds: `handy_page_status`
 * for a page's status, and `status` for a Handy Status macro's value. The app lists the status sets kept for
 * everyone, for the caller, and for a space it is named without checking the caller may see that space, so the tools
 * ask Confluence for the space first. Only sets kept for everyone, for the named space, or for the caller, by the user
 * key Confluence gives for them, are listed; any other set the app answers with is counted, not named.
 */
const MAX_SETS = 50;

export interface PageSearch {
  pageStatus?: string;
  status?: string;
  spaceKey?: string;
  limit?: number;
  start?: number;
}

/** CQL for the pages and blog posts with the statuses asked for, newest change first. */
export function statusCql({ pageStatus, status, spaceKey }: PageSearch): string {
  if (!pageStatus && !status) throw new Error('Name a page status, a Handy Status value, or both.');
  const conditions = ['type in (page, blogpost)'];
  if (pageStatus) conditions.push(`handy_page_status ~ "${escapeSearchTextForCql(pageStatus)}"`);
  if (status) conditions.push(`status ~ "${escapeSearchTextForCql(status)}"`);
  if (spaceKey) conditions.push(`space = "${escapeSearchTextForCql(spaceKey)}"`);
  return `${conditions.join(' AND ')} order by lastmodified desc`;
}

export async function findPages(search: PageSearch, pageSize: number) {
  const cql = statusCql(search);
  const start = search.start ?? 0;
  const found = asRecord(await SearchService.search1(
    undefined, 'content.space', undefined, String(search.limit ?? pageSize), String(start), 'none', cql,
  ));
  const pages = asArray(found.results).map(asRecord).map((result) => {
    const content = asRecord(result.content);
    return defined({
      pageId: scalar(content.id), type: scalar(content.type), title: scalar(content.title ?? result.title),
      space: scalar(asRecord(content.space).key), lastModified: scalar(result.lastModified),
    });
  });
  return defined({ cql, start, total: scalar(found.totalSize), pages });
}

/** Refuses a space Confluence doesn't show the caller, as for one that isn't there. */
async function requireSpace(spaceKey: string): Promise<void> {
  try {
    await SpaceService.space(spaceKey);
  } catch (error) {
    if (asRecord(error).status !== 404) throw error;
    throw new Error(`Space ${spaceKey} was not found (404), or you may not see it.`);
  }
}

/** The caller's Confluence user key, asked for only when a set is kept for one person. */
async function callerKey(sets: Record<string, unknown>[]): Promise<string | undefined> {
  if (!sets.some((set) => String(set.owner).startsWith('user:'))) return undefined;
  const key = asRecord(await UserService.getCurrent()).userKey;
  return typeof key === 'string' && key ? key : undefined;
}

/** Whether a set is kept for everyone, for the named space, or for the caller. */
const isListed = (owner: unknown, spaceKey: string | undefined, userKey: string | undefined) => owner === 'global'
  || (spaceKey !== undefined && owner === `space:${spaceKey}`)
  || (userKey !== undefined && owner === `user:${userKey}`);

/** The status sets kept for everyone, for the caller, and for the space when named, each with its statuses. */
export async function listStatusSets({ spaceKey }: { spaceKey?: string }) {
  if (spaceKey) await requireSpace(spaceKey);
  const answered = asArray(await callHandy({
    method: 'GET', url: '/status-macro/settings/sets', query: { spaceKey },
  }, 'The status sets were not found.')).map(asRecord);
  const userKey = await callerKey(answered);
  const sets = answered.filter((set) => isListed(set.owner, spaceKey, userKey));
  const shown = sets.slice(0, MAX_SETS);
  const statuses = await Promise.all(shown.map((set) => callHandy({
    method: 'GET', url: '/status-macro/settings/sets/{statusSetId}/statuses', path: { statusSetId: scalar(set.id) },
  }, `Status set ${String(set.id)} was not found.`)));
  const hidden = answered.length - sets.length;
  return defined({
    spaceKey,
    statusSets: shown.map((set, index) => statusSetOf(set, statuses[index])),
    setsNotListed: sets.length > MAX_SETS ? sets.length - MAX_SETS : undefined,
    setsHidden: hidden > 0 ? hidden : undefined,
  });
}
