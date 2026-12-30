import { withTimeout } from '@mcp-dc/common';
import { asRecord } from '../../tools/context.js';
import { startAppRequest, type AppRequest } from '../request.js';

/*
 * Portfolio Roadmaps, Kanban & Timeline Structure for Jira (`com.devsamurai.plugin.jira.route-map`), by DevSamurai,
 * calls itself Routemap. It keeps roadmaps in its own tables: each covers some projects and has lanes, containers
 * (groups of bars), bars (an issue each, with its dates on the timeline), milestones, releases (groups of Jira
 * versions), kanban boards, filters and an activity feed. Paths, checks and answers were read from version 2.0.14.
 * Its REST API, at /rest/routemap/1.0, takes the signed-in Jira user, so a personal access token works, and answers
 * only people who may use Jira Software or Jira Core. Only the GET routes named in the operations files are called;
 * the others create, change, rank, expand and delete roadmap items, change Jira issues and versions, and save
 * settings. The plugin's error bodies are never passed on: each failure becomes a plain message.
 */
const BASE_PATH = '/routemap/1.0';
const INSTALLED = 'Check that Portfolio Roadmaps, Kanban & Timeline Structure for Jira is installed and enabled.';
export const SHARING = 'it shows a roadmap to its owner, to the people and groups it is shared with, to Jira '
  + 'administrators, and to everyone once it is public';

/** What each status the plugin answers means for `subject`, said plainly and without the plugin's error body. */
function explained(status: unknown, subject: string): Error {
  if (status === 404) return new Error(`Portfolio Roadmaps found no ${subject} for you (404). ${INSTALLED}`);
  if (status === 403) return new Error(`Portfolio Roadmaps refused this (403): ${SHARING}.`);
  if (status === 401) {
    return new Error('Portfolio Roadmaps refused this (401): it answers only people who may use Jira Software or '
      + 'Jira Core.');
  }
  const code = typeof status === 'number' ? ` (${status})` : '';
  return new Error(`Portfolio Roadmaps couldn't answer about ${subject}${code}.`);
}

/**
 * Reads a GET route; every failure is explained in a plain message, never with the plugin's error body, and a 404 with
 * `missing` when given.
 */
export async function callPortfolioRoadmaps<T = unknown>(url: string, options: Pick<AppRequest, 'path' | 'query'>,
  subject: string, missing?: string): Promise<T> {
  try {
    return await startAppRequest<T>(BASE_PATH, { method: 'GET', url, ...options });
  } catch (error) {
    const status = asRecord(error).status;
    if (status === undefined) throw error;
    if (status === 404 && missing) throw new Error(missing);
    throw explained(status, subject);
  }
}

/**
 * GET /roadmap/is-show-leave-review-modal, whether the app's page asks for a Marketplace review: it counts the roadmaps
 * on the instance and changes nothing; the answer is not kept. Jira answers 404 when the plugin isn't installed.
 */
export const probePortfolioRoadmaps = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/roadmap/is-show-leave-review-modal' }), timeoutMs);
