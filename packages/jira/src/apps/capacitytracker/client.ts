import { withTimeout } from '@mcp-dc/common';
import { asRecord } from '../../tools/context.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Capacity Tracker (`capacity-tracker-plugin`), by Inprowiser Engineering, weighs the work each person on a Jira
 * Software board has left in a sprint or version against the time they have. Paths, checks and answers were read from
 * version 1.3.4. The REST API its own pages call is at /rest/capacity-tracker/1.0; each route takes the signed-in Jira
 * user, so a personal access token works. Only the GET routes named in the operations files are called. The others
 * save a board's capacities, the app's settings, templates, multi-project reports and people's days off, create and
 * delete API keys, and import and export all of the app's data; GET /time-tracker/board/{id}/work-period/{id}/report
 * saves the board's settings when it drops those of ended sprints, and GET /api-key lists API keys. The tools never
 * call them. The app answers its own refusals 401, and a board it can't report on 500.
 */
const BASE_PATH = '/capacity-tracker/1.0';
const INSTALLED = 'Check that Capacity Tracker is installed and enabled.';

const REFUSED = 'with its permission checks turned on, Capacity Tracker answers only people who hold its own '
  + 'permissions: in the board\'s projects for a board, or to manage templates or multi-project reports';

/** Reads a GET route, explaining a 404 and the app's refusals. */
export const callCapacityTracker = <T = unknown>(url: string, options: Pick<AppRequest, 'path' | 'query'>,
  subject: string): Promise<T> =>
  callApp<T>(BASE_PATH, { method: 'GET', url, ...options }, {
    notFound: `${subject} was not found (404). ${INSTALLED}`,
    forbidden: (status) => `Capacity Tracker refused this (${status}): ${REFUSED}.`,
  });

/** Whether the app failed with a server error, as it does for a board it can't report on. */
export const isServerError = (error: unknown) => asRecord(error).status === 500;

/** GET /license/status, whether the app's licence is valid; it reads no board and changes nothing. */
export const probeCapacityTracker = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/license/status' }), timeoutMs);
