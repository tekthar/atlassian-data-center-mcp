import { htmlToPlainText, withTimeout } from '@mcp-dc/common';
import { callApp, startAppRequest } from '../request.js';

/*
 * Reports and Timesheets for Jira (`com.kaanha.reports`), by Appfire (formerly Kaanha), serves the REST API its pages
 * call at /rest/aio-jr/1.0. Paths and beans were read from version 8.1.4. The app's filter takes the signed-in Jira
 * user, so a personal access token works; on each call it opens a server session and, the first time someone uses the
 * app, makes the profile the app keeps for them. Only the GET routes named here are called, one at a time so that two
 * first calls can't make two profiles; the app's others save, share, run and publish reports, submit and approve
 * timesheets, start timers, and hand out the app's own API token.
 */
const BASE_PATH = '/aio-jr/1.0';

const plainText = (html: string) => htmlToPlainText(html).replace(/\s+/g, ' ').trim().slice(0, 300);

/** Reads a GET route, explaining a 404 and a refusal. */
const callReportsTimesheets = (url: string, subject: string): Promise<unknown> =>
  callApp<unknown>(BASE_PATH, { method: 'GET', url }, {
    notFound: `${subject} was not found (404). Check that Reports and Timesheets is installed and enabled here.`,
    forbidden: (status) => `Reports and Timesheets refused this (${status}).`,
  });

/** The app answers in JSON, sometimes as text; a page instead, such as the login page, is reported in words. */
export async function readReportsTimesheets(url: string, subject: string): Promise<unknown> {
  const body = await callReportsTimesheets(url, subject);
  if (typeof body !== 'string') return body;
  try {
    return JSON.parse(body);
  } catch {
    const what = subject.toLowerCase();
    throw new Error(`Reports and Timesheets answered with a page instead of ${what}: ${plainText(body)}`);
  }
}

/**
 * GET /public/ping, which answers UP. The app's filter lets its public routes through without a profile, so it
 * changes nothing in the app's tables.
 */
export const probeReportsTimesheets = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/public/ping' }), timeoutMs);
