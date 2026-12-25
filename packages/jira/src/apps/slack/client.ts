import { withTimeout } from '@mcp-dc/common';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Slack for Jira Data Center (`com.atlassian.jira.plugins.jira-slack-server-integration-plugin`), by Atlassian, links
 * Jira to Slack workspaces. It serves the REST API its own pages call at /rest/slack/1.0. Paths, checks and answers
 * were read from versions 5.0.4, for Jira 11, and 6.0.0, for Jira 12, which have the same routes. Each route takes
 * the signed-in Jira user, so a personal access token works. Only the GET routes named here are called. The others
 * link and unlink workspaces and people, create channels, assign an issue's dedicated channel, delete mentions,
 * change project and personal notifications, and take Slack's own events and slash commands; the tools never call
 * them, nor the GETs that list a workspace's channels or a person's Slack link.
 */
const BASE_PATH = '/slack/1.0';
const INSTALLED = 'Check that Slack for Jira Data Center is installed and enabled.';

/** Reads a GET route; `hidden` is what to say when the app answers 403 or 404 about an issue. */
export const callSlack = <T = unknown>(url: string, path: AppRequest['path'], subject: string, hidden?: string) =>
  callApp<T>(BASE_PATH, { method: 'GET', url, path }, {
    notFound: hidden ?? `${subject} was not found (404). ${INSTALLED}`,
    forbidden: (status) => hidden ?? `Slack for Jira refused this (${status}): it answers only signed-in Jira users.`,
  });

/** GET /info, the app's name and version, which it gives anyone and which changes nothing. */
export const probeSlack = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/info' }), timeoutMs);
