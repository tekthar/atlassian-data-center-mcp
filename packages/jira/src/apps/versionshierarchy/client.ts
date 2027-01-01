import { withTimeout } from '@mcp-dc/common';
import { asRecord } from '../../tools/context.js';
import { startAppRequest, type AppRequest } from '../request.js';

/*
 * Versions Hierarchy: Cross-Project Release Tree for Jira (`net.brokenbuild.subversions`), by Broken Build Labs, nests
 * a project's Jira versions under other versions and under folders of its own. Its own tables hold the folders and the
 * tree's items, each a version or a folder with its parent and position. Its REST API, at
 * /rest/net.brokenbuild.versions-hierarchy/1.0, takes the signed-in Jira user, so a personal access token works. Paths,
 * checks and answers were read from version 2.5.4. Only the GET routes named in the operations file and the probe are
 * called; the others add, move, remove and import items, change folders, versions and settings, and tidy the tree up.
 * The app's error bodies are never passed on: each failure becomes a plain message.
 */
const BASE_PATH = '/net.brokenbuild.versions-hierarchy/1.0';
const INSTALLED = 'Check that Versions Hierarchy is installed and enabled.';

/** What each status means for `subject`, said plainly and without the app's own message. */
function explained(status: unknown, subject: string): Error {
  if (status === 404) return new Error(`Versions Hierarchy didn't answer about ${subject} (404). ${INSTALLED}`);
  if (status === 401) {
    return new Error(`Versions Hierarchy refused to give ${subject} (401): check the personal access token.`);
  }
  if (status === 403) return new Error(`Versions Hierarchy refused to give ${subject} (403).`);
  const code = typeof status === 'number' ? ` (${status})` : '';
  return new Error(`Versions Hierarchy couldn't give ${subject}${code}.`);
}

/** Reads a GET route; every failure is explained in a plain message, never with the app's error body. */
export async function readVersionsHierarchy(
  url: string, subject: string, query?: AppRequest['query'],
): Promise<unknown> {
  try {
    return await startAppRequest(BASE_PATH, { method: 'GET', url, query });
  } catch (error) {
    const status = asRecord(error).status;
    if (status === undefined) throw error;
    throw explained(status, subject);
  }
}

/**
 * GET /license, whether the app's licence is valid, which the app gives anyone and which changes nothing; the answer is
 * not kept. Jira answers 404 when the app isn't installed.
 */
export const probeVersionsHierarchy = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/license' }), timeoutMs);
