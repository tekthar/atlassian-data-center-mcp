import { withTimeout } from '@mcp-dc/common';
import { asRecord } from '../../tools/context.js';
import { startAppRequest, type AppRequest } from '../request.js';

/*
 * TFS4JIRA Azure DevOps integration (`com.spartez.jira.plugins.bork.tfs4jira`), by Spartez, now Appfire, syncs work
 * items with issues through its own TFS4JIRA Synchronizer, a separate service that talks to Azure DevOps or Team
 * Foundation Server. The Jira plugin keeps only the Synchronizer's address, a shared key and which projects show the
 * check-ins panel; it reads the check-ins (TFVC changesets and Git commits) linked to an issue or a project from the
 * Synchronizer as the signed-in Jira user, so a personal access token works. Paths, checks and answers were read from
 * version 13.0.4. Only the GET routes named in the operations files are called. GET /sync/v2/information, which the
 * Synchronizer calls, saves the caller's address and version and the time as its last call, so the tools never call
 * it; the other routes save the Synchronizer's settings and the panel's projects, test a connection and rescan a
 * repository. The plugin's error bodies are never passed on: each failure becomes a plain message.
 */
const BASE_PATH = '/com.spartez.jira.plugins.bork/1.0';
const INSTALLED = 'Check that TFS4JIRA Azure DevOps integration is installed and enabled.';

/** What each status the plugin answers means for `subject`, said plainly and without the plugin's error body. */
function explained(status: unknown, subject: string, refusal: string): Error {
  if (status === 404) return new Error(`TFS4JIRA didn't answer about ${subject} (404). ${INSTALLED}`);
  if (status === 401) return new Error(refusal);
  if (status === 403) return new Error('TFS4JIRA refused this (403): its licence is not valid.');
  if (status === 400) {
    return new Error(`TFS4JIRA couldn't answer about ${subject} (400): the TFS4JIRA Synchronizer may not be set up in `
      + 'Jira yet, or it refused the request.');
  }
  if (typeof status === 'number' && status >= 500) {
    return new Error(`TFS4JIRA couldn't reach the TFS4JIRA Synchronizer for ${subject} (${String(status)}).`);
  }
  return new Error(`TFS4JIRA couldn't answer about ${subject}${typeof status === 'number' ? ` (${status})` : ''}.`);
}

/** Reads a GET route; every failure is explained in a plain message, never with the plugin's error body. */
export async function callTfs4Jira<T = unknown>(url: string, options: Pick<AppRequest, 'path' | 'query'>,
  subject: string, refusal: string): Promise<T> {
  try {
    return await startAppRequest<T>(BASE_PATH, { method: 'GET', url, ...options });
  } catch (error) {
    const status = asRecord(error).status;
    if (status === undefined) throw error;
    throw explained(status, subject, refusal);
  }
}

/**
 * GET /sync/configuration, the Synchronizer's settings, which the plugin gives Jira administrators, reading three of
 * its settings and changing nothing, and answers 401 to anyone else; the answer is not kept. Jira answers 404 when the
 * plugin isn't installed.
 */
export async function probeTfs4Jira(timeoutMs: number): Promise<unknown> {
  try {
    await withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/sync/configuration' }), timeoutMs);
    return undefined;
  } catch (error) {
    if (asRecord(error).status === 401) return undefined;
    throw error;
  }
}
