import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Advanced Roadmaps for Jira (com.atlassian.jpo, with com.atlassian.teams) ships with Jira Software Data Center. Routes,
 * permissions and beans were read from the plugins bundled with Jira Software 11.3.13. Its public APIs are
 * /rest/teams-api/1.0 (teams, their members, which it calls resources, and people with their absences) and
 * /rest/jpo-api/1.0 (plans with their non-working days, and the issue hierarchy). Their lists answer a JSON array, paged
 * by `page` (from 1) and `size` (default 100), or picked by up to 100 `ids`, never both, and filter nothing else. A
 * plan's issue sources are only in the plan bean of the app's own /rest/jpo/1.0, which its plan settings page reads.
 */

export const TEAMS_API = '/teams-api/1.0';
export const PLANS_API = '/jpo-api/1.0';
export const PLAN_SETUP_API = '/jpo/1.0';
export type RoadmapsApi = typeof TEAMS_API | typeof PLANS_API | typeof PLAN_SETUP_API;

/** The most a page or an `ids` list may hold. */
export const PAGE_SIZE = 100;
/** How many pages to read when a whole list has to be searched. */
export const MAX_SCAN_PAGES = 20;

const PERMISSIONS: Record<RoadmapsApi, string> = {
  [TEAMS_API]: 'Its teams API needs the Advanced Roadmaps shared team management global permission.',
  [PLANS_API]: 'Plans need an Advanced Roadmaps viewer, user or administrator global permission, and a plan also needs you to have access to it.',
  [PLAN_SETUP_API]: 'A plan needs you to have access to it in Advanced Roadmaps.',
};

export function startRoadmapsRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(TEAMS_API, options);
}

/**
 * The public APIs answer an error with the whole Java exception, stack trace and causes, some 75 KB; the error is
 * passed on with its type and message only.
 */
function shortened(error: unknown): unknown {
  const body = asRecord(asRecord(error).body);
  const exception = asRecord(body.exception);
  if (!exception.message && !exception.type) return error;
  (error as { body: unknown }).body = { error: body.error, message: exception.message, type: exception.type };
  return error;
}

/** Calls Advanced Roadmaps, explaining a 404 and a refusal in terms of the subject and the permission the API needs. */
export async function callRoadmaps<T = unknown>(api: RoadmapsApi, options: AppRequest, subject: string): Promise<T> {
  try {
    return await callApp<T>(api, options, {
      notFound: `${subject} was not found (404). Check the id, and that Advanced Roadmaps is enabled on this Jira Software instance.`,
      forbidden: (status) => `Advanced Roadmaps refused this (${status}). ${PERMISSIONS[api]}`,
    });
  } catch (error) {
    throw shortened(error);
  }
}

/**
 * The plans list answers 500, "Error trying to find Plans", for a page past the last, the first one too when there
 * are no plans, where the teams list answers an empty page; that 500 is read as an empty page.
 */
const pastTheLastPage = (error: unknown) =>
  asRecord(error).status === 500 && /^Error trying to find/.test(String(asRecord(asRecord(error).body).message));

/** One page of a list. */
export async function listPage(api: RoadmapsApi, url: string, page: number, size: number, subject: string): Promise<unknown[]> {
  try {
    return asArray(await callRoadmaps(api, { method: 'GET', url, query: { page, size } }, subject));
  } catch (error) {
    if (pastTheLastPage(error)) return [];
    throw error;
  }
}

/** A whole list, a page at a time, up to MAX_SCAN_PAGES pages; `complete` is false when it stopped there. */
export async function scanList(api: RoadmapsApi, url: string, subject: string) {
  const items: unknown[] = [];
  for (let page = 1; page <= MAX_SCAN_PAGES; page++) {
    const found = await listPage(api, url, page, PAGE_SIZE, subject);
    items.push(...found);
    if (found.length < PAGE_SIZE) return { items, complete: true };
  }
  return { items, complete: false };
}

/** The items with these ids, asking for up to PAGE_SIZE at a time. */
export async function listByIds(api: RoadmapsApi, url: string, ids: number[], subject: string) {
  const unique = [...new Set(ids)];
  const items: unknown[] = [];
  for (let start = 0; start < unique.length; start += PAGE_SIZE) {
    const query = { ids: unique.slice(start, start + PAGE_SIZE) };
    items.push(...asArray(await callRoadmaps(api, { method: 'GET', url, query }, subject)));
  }
  return items;
}
