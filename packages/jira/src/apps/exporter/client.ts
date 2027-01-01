import { withTimeout } from '@mcp-dc/common';
import { asRecord } from '../../tools/context.js';
import { startAppRequest, type AppRequest } from '../request.js';

/*
 * Exporter for Jira (Export issues to Excel & CSV) (`com.deiser.jira.exporter`), by DEISER, exports the issues a search
 * finds to Excel, CSV or PDF, at once or on a schedule, and mails the file. Its own tables hold its settings, the
 * scheduled exports and the log of their runs. Its REST API, at /rest/exporter/1.0, takes the signed-in Jira user, so a
 * personal access token works, and gives a person their own scheduled exports and a Jira administrator everyone's.
 * Paths, checks and answers were read from version 5.1.5. Only the GET routes named in the operations file and the
 * probe are called; the others save, delete and run scheduled exports, export issues and change the settings. The
 * app's error bodies are never passed on: each failure becomes a plain message.
 */
const BASE_PATH = '/exporter/1.0';
const INSTALLED = 'Check that Exporter for Jira is installed and enabled.';

/** What each status means for `subject`, said plainly and without the app's own message. */
function explained(status: unknown, subject: string): Error {
  if (status === 404) return new Error(`Exporter didn't answer about ${subject} (404). ${INSTALLED}`);
  if (status === 401) return new Error(`Exporter refused to give ${subject} (401): check the personal access token.`);
  if (status === 403) return new Error(`Exporter refused to give ${subject} (403).`);
  const code = typeof status === 'number' ? ` (${status})` : '';
  return new Error(`Exporter couldn't give ${subject}${code}.`);
}

/** Reads a GET route; every failure is explained in a plain message, never with the app's error body. */
export async function readExporter(url: string, subject: string, query?: AppRequest['query']): Promise<unknown> {
  try {
    return await startAppRequest(BASE_PATH, { method: 'GET', url, query });
  } catch (error) {
    const status = asRecord(error).status;
    if (status === undefined) throw error;
    throw explained(status, subject);
  }
}

/**
 * GET /license/isLicense, whether the app's licence is valid, which the app gives any signed-in user and which changes
 * nothing; the answer is not kept. Jira answers 404 when the app isn't installed.
 */
export const probeExporter = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/license/isLicense' }), timeoutMs);
