import { withTimeout } from '@mcp-dc/common';
import { asRecord } from '../../tools/context.js';
import { startAppRequest } from '../request.js';

/*
 * Resource Capacity Planning, Advanced Roadmaps, Time Tracking (`com.planyway`), by Planyway, plans Jira issues on a
 * calendar and timeline. It keeps an issue's planned dates in the issue's `planywayDates` property, its parts (pieces
 * of the work planned for one person each) in `planywayIssueParts`, an epic's milestones in `planywayEpicMilestones`,
 * and a project's milestones, compressed, in the project's `pwMilestone` property; Jira's API reads all of them as the
 * caller. Its own tables hold people's settings, rates and timesheet approvals, which its REST API, at
 * /rest/planyway/1, gives the signed-in user; a personal access token works. Paths, checks and answers were read from
 * version 2.7.49.2. Only the routes named here are called: the two approval lists, sent as POST and only reading, and
 * the probe. The app answers its approval routes with 200 and says in the body whether they worked; its messages are
 * never passed on, and each failure becomes a plain message.
 */
const BASE_PATH = '/planyway/1';
const INSTALLED = 'Check that Planyway is installed and enabled.';

/** What each status means for `subject`, said plainly and without the app's own message. */
function explained(status: unknown, subject: string): Error {
  if (status === 404) return new Error(`Planyway didn't answer about ${subject} (404). ${INSTALLED}`);
  if (status === 401) return new Error(`Planyway refused to give ${subject} (401): check the personal access token.`);
  if (status === 403) return new Error(`Planyway refused to give ${subject} (403).`);
  const code = typeof status === 'number' ? ` (${status})` : '';
  return new Error(`Planyway couldn't give ${subject}${code}.`);
}

/** POSTs a period to one of the app's approval lists, which only read, and gives its `data`. */
export async function readApprovals(route: string, period: { from?: string; to?: string },
  subject: string): Promise<unknown> {
  let answer: unknown;
  try {
    answer = await startAppRequest(BASE_PATH, { method: 'POST', url: route, body: period });
  } catch (error) {
    const status = asRecord(error).status;
    if (status === undefined) throw error;
    throw explained(status, subject);
  }
  const body = asRecord(asRecord(answer).body);
  if (body.success !== true) throw explained(asRecord(answer).status, subject);
  return body.data;
}

/**
 * GET /jql-filters, the caller's own and shared Jira filters by id and name, which the app reads from Jira and gives
 * any signed-in user, changing nothing; the answer is not kept. Jira answers 404 when the plugin isn't installed.
 */
export const probePlanyway = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/jql-filters' }), timeoutMs);
