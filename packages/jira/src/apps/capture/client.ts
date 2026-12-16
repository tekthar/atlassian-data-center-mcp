import { withTimeout } from '@mcp-dc/common';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Capture for Jira (`com.atlassian.bonfire.plugin`), by Atlassian, keeps exploratory test sessions with their notes,
 * participants and the issues raised in them, and serves the REST API its pages and browser extension call at
 * /rest/bonfire/1.0. Paths and beans were read from version 11.0.0. No servlet filter stands in front of it: each
 * resource takes the signed-in Jira user, so a personal access token works, and refuses when the app's licence isn't
 * valid. Only the GET routes named here are called; the others create, start, pause, complete, share and delete
 * sessions, add and change notes, raise issues, upload attachments and send invitations.
 */
const BASE_PATH = '/bonfire/1.0';

/** Reads a GET route, explaining a 404 and a refusal. */
export const callCapture = <T = unknown>(url: string, query: AppRequest['query'], subject: string): Promise<T> =>
  callApp<T>(BASE_PATH, { method: 'GET', url, query }, {
    notFound: `${subject} was not found (404). Check that Capture for Jira is installed and enabled here.`,
    forbidden: (status) => `Capture for Jira refused this (${status})${status === 403 ? '; its licence may not be valid' : ''}.`,
  });

/** GET /plugin/details, the app's version and build; it changes nothing. */
export const probeCapture = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/plugin/details' }), timeoutMs);
