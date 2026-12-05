import { withTimeout } from '@atlassian-dc-mcp/common';
import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Planning Poker for Jira Data Center (`agile.estimation.3.0_private`, listed by Appfire) serves its game API at
 * /rest/agile.estimation.3.0_private/1.0. Paths and beans were read from Planning Poker 4.0.5's Jakarta resources in
 * lizardbrain.planning_poker.rest. The module has no resource filter, and its only servlet filter covers the game
 * chat. GET /game lists the games the signed-in user may see (Planning Poker leaves out private games and games
 * restricted to groups the user isn't in); GET /game/{id} checks nothing, so the tools only open a game that list
 * shows. Several of its GETs change data (/fix-encoding, /fix-issues-indexing, /{id}/ping-session-changes), and the
 * tools never call them.
 */
const BASE_PATH = '/agile.estimation.3.0_private/1.0';

export function startPlanningPokerRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

/** Calls Planning Poker, explaining a 404 and a refusal in terms of the subject and the app itself. */
export function callPlanningPoker<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  return callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404). Check the id, and that Planning Poker is installed on this instance.`,
    forbidden: (status) => `Planning Poker refused this (${status}). It needs a valid Planning Poker license and a signed-in Jira user.`,
  });
}

/** GET /game/last reads the signed-in user's latest game, or nothing, and changes nothing. */
export const probePlanningPoker = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startPlanningPokerRequest({ method: 'GET', url: '/game/last' }), timeoutMs);
