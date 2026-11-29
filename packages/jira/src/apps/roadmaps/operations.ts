import { asArray, asRecord } from '../../tools/context.js';
import { callRoadmaps, scanList, type RoadmapsApi } from './client.js';

/*
 * Beans hold each field in a partial-update wrapper that Gson writes as the plain value, and leaves out when unset.
 * Dates are epoch milliseconds.
 */

export const defined = (entries: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== undefined && value !== null && value !== ''));

/** An epoch time as ISO 8601: milliseconds, or seconds when too small to be milliseconds after 2001. */
export const isoTime = (value: unknown) =>
  (typeof value === 'number' ? new Date(value < 1e12 ? value * 1000 : value).toISOString() : undefined);

export const listIfAny = <T>(items: T[]) => (items.length ? items : undefined);

export const idOf = (value: unknown) => Number(asRecord(value).id);

/** Why a list may be short, when it was searched only as far as MAX_SCAN_PAGES pages. */
export const partialNote = (searched: number, what: string) =>
  `Only the first ${searched} ${what} were searched, so this may be incomplete.`;

export interface ListQuery {
  query?: string;
  page?: number;
  limit?: number;
}

const titleHas = (wanted: string) => (item: unknown) => String(asRecord(item).title ?? '').toLowerCase().includes(wanted);

/** One page of a list, or with a query, the items whose title contains it, from the whole list. */
export async function findByTitle(api: RoadmapsApi, url: string, what: string, { query, page = 1, limit = 50 }: ListQuery) {
  const subject = `The ${what}`;
  if (!query) {
    const items = asArray(await callRoadmaps(api, { method: 'GET', url, query: { page, size: limit } }, subject));
    return { items, page, ...(items.length === limit ? { nextPage: page + 1 } : {}) };
  }
  const { items, complete } = await scanList(api, url, subject);
  const matches = items.filter(titleHas(query.toLowerCase()));
  return { items: matches.slice(0, limit), matches: matches.length, ...(complete ? {} : { note: partialNote(items.length, what) }) };
}
