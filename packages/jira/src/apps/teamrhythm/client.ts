import { withTimeout } from '@atlassian-dc-mcp/common';
import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { asRecord } from '../../tools/context.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Easy Agile TeamRhythm for Jira Data Center (`com.kretar.jira.plugin.user-story-map`) serves its REST API at
 * /rest/eausm/1.0. Paths and beans were read from TeamRhythm 16.8.1. There is no servlet filter in front of it: each
 * resource takes the signed-in Jira user, so a personal access token works, answers 403 without one, and checks the
 * user may view the board through Jira Software. Two GETs are left alone because they write: the sprint retro route
 * creates the retro when there is none, and GET /actionItems saves each linked action item's status to match its Jira
 * issue. Action items are read from the retros instead.
 */
const BASE_PATH = '/eausm/1.0';

export function startTeamRhythmRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

const refused = (status: number) =>
  `TeamRhythm refused this (${status}). It needs a signed-in Jira user who may view the board.`;

/** Calls TeamRhythm, explaining a 404 and a refusal. */
export function callTeamRhythm<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404). Check the id, and that Easy Agile TeamRhythm is installed on this instance.`,
    forbidden: refused,
  });
}

/** Calls TeamRhythm where a 404 means nothing is saved yet, answering undefined for it. */
export async function callTeamRhythmIfSaved<T = unknown>(options: AppRequest): Promise<T | undefined> {
  try {
    return await startTeamRhythmRequest<T>(options);
  } catch (error) {
    const status = asRecord(error).status;
    if (status === 404) return undefined;
    if (status === 401 || status === 403) throw new Error(refused(status));
    throw error;
  }
}

/** GET /user/properties answers the signed-in user's own TeamRhythm settings, a list that may be empty, and changes nothing. */
export const probeTeamRhythm = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startTeamRhythmRequest({ method: 'GET', url: '/user/properties' }), timeoutMs);
