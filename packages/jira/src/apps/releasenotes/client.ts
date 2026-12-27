import { htmlToPlainText, withTimeout } from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';
import { startAppRequest, type AppRequest } from '../request.js';

/*
 * Automated Release Notes & Reports for Jira (`amoeboids.releasenotes`), by Amoeboids, builds release notes from a
 * version's or a sprint's issues through templates, and sends or publishes them through rules. Its pages call its REST
 * API at /rest/arn/1.0, which acts as the signed-in Jira user, so a personal access token works. Paths, checks and
 * answers were read from version 8.5.3. For a project, each route the tools call lets in only someone who may browse
 * the project and holds the app's own "Manage Automated release notes and reports" project permission or Administer
 * Projects there, in a project the app is turned on for; it answers anyone else 400 with "You are not authorized".
 * The tools call only the GET routes named in operations.ts. Others run a rule (one of them is a GET), build a file
 * from a template, give an integration's API token, or save, copy and delete templates, rules and settings.
 */
const BASE_PATH = '/arn/1.0';
const INSTALLED = 'Check that Automated Release Notes & Reports for Jira is installed and enabled.';

export const MANAGERS = 'it answers only people who may browse the project and hold its "Manage Automated release '
  + 'notes and reports" project permission or Administer Projects there, in a project the app is turned on for';

const firstMessage = (error: unknown): string | undefined => {
  const body = asRecord(asRecord(error).body);
  const said = [...asArray(body.errorMessages), ...Object.values(asRecord(body.errors))]
    .find((entry) => typeof entry === 'string' && entry.trim());
  return typeof said === 'string' ? htmlToPlainText(said).trim().slice(0, 300) : undefined;
};

/** What the app's refusal or error means, said plainly. */
function explained(error: unknown, subject: string): Error | undefined {
  const status = asRecord(error).status;
  if (status === 404) return new Error(`${subject} was not found (404). ${INSTALLED}`);
  const message = status === 400 ? firstMessage(error) : undefined;
  if (status === 401 || status === 403 || /not authori[sz]ed/i.test(message ?? '')) {
    return new Error(`Automated Release Notes refused this (${String(status)}): ${MANAGERS}.`);
  }
  return message ? new Error(`Automated Release Notes couldn't answer: ${message}`) : undefined;
}

/** Reads a GET route, explaining a 404, a refusal and the app's own errors. */
export async function callReleaseNotes<T = unknown>(url: string, options: Pick<AppRequest, 'path' | 'query'>,
  subject: string): Promise<T> {
  try {
    return await startAppRequest<T>(BASE_PATH, { method: 'GET', url, ...options });
  } catch (error) {
    throw explained(error, subject) ?? error;
  }
}

/*
 * Every route that reads checks the project's permissions or the app's settings, so detection asks for the one POST
 * route under /calendar, POST /calendar/formatDate, with GET: Jira answers 405 without running it when the app is
 * installed, and 404 when it isn't.
 */
export async function probeReleaseNotes(timeoutMs: number): Promise<unknown> {
  try {
    return await withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/calendar/formatDate' }), timeoutMs);
  } catch (error) {
    if (asRecord(error).status === 405) return undefined;
    throw error;
  }
}
