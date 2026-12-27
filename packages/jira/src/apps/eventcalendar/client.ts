import { withTimeout } from '@mcp-dc/common';
import { asRecord } from '../../tools/context.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Event Calendar for Jira (`aldeva.app.jira.team.calendar`), by Aldeva, keeps team and personal calendars, their events
 * and the events' participants in its own tables. It has no REST API: its page reads and changes them through Jira web
 * actions under /secure that answer JSON, and only the ones it marks GET-only are called here. Actions and beans were
 * read from version 1.0.6. No servlet filter stands in front of them: each takes the signed-in Jira user, so a personal
 * access token works. `decorator=none` keeps Jira from wrapping the answer in its page. The app answers
 * {status: true, ...}, or {status: false, error} when it can't, with HTTP 200 either way.
 */
const BASE_PATH = '/secure';
const SITE_ROOT = 'site';

/** The app's answer as an object, whether Jira typed it as JSON or, as it does for web actions, as a page. */
function answerOf(body: unknown): Record<string, unknown> | undefined {
  let value = body;
  if (typeof body === 'string') {
    try {
      value = JSON.parse(body);
    } catch {
      return undefined;
    }
  }
  const answer = asRecord(value);
  return typeof answer.status === 'boolean' ? answer : undefined;
}

const NOT_AN_ANSWER = 'Jira answered with a page rather than Event Calendar\'s data. Check that the app is enabled and ' +
  'that your token signs you in to Jira\'s web actions.';

function actionRequest(action: string, query: AppRequest['query']): AppRequest {
  return { method: 'GET', url: `/${action}.jspa`, query: { ...query, decorator: 'none' } };
}

/**
 * Reads a GET-only action, giving its answer. The app's refusals say "not found" or "deleted" for something it doesn't
 * have; `notFound` replaces those and a 404.
 */
export async function callEventCalendar(action: string, query: AppRequest['query'], notFound: string) {
  const body = await callApp<unknown>(BASE_PATH, actionRequest(action, query), {
    notFound: `${notFound} Check that Event Calendar for Jira is installed and enabled here.`,
  }, SITE_ROOT);
  const answer = answerOf(body);
  if (!answer) throw new Error(NOT_AN_ANSWER);
  if (answer.status === true) return answer;
  const reason = typeof answer.error === 'string' ? answer.error : 'no reason given';
  if (/not found|deleted/i.test(reason)) throw new Error(notFound);
  throw new Error(`Event Calendar for Jira could not answer: ${reason}.`);
}

/** GET /secure/EventTypesGetAction.jspa, the app's fixed list of event types; it reads no table and changes nothing. */
export async function probeEventCalendar(timeoutMs: number): Promise<unknown> {
  const request = startAppRequest<unknown>(BASE_PATH, actionRequest('EventTypesGetAction', undefined), SITE_ROOT);
  const answer = answerOf(await withTimeout(request, timeoutMs));
  if (answer?.status !== true) throw new Error(NOT_AN_ANSWER);
  return answer;
}
