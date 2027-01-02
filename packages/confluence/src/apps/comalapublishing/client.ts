import { withTimeout } from '@mcp-dc/common';
import { asRecord } from '../../tools/context.js';
import { startAppRequest, type AppRequest } from '../request.js';

/*
 * Comala Publishing (`com.comalatech.publishing`), by Appfire, links a draft space to a public space and copies pages
 * from one to the other when someone publishes. Paths, checks and answers were read from version 5.0.5. Its two REST
 * modules, /rest/adhocpublishing/1 for a space's and a page's publishing details and /rest/publishingreport/1 for the
 * change reports, have no servlet filter in front of them and act as the signed-in Confluence user, so a personal
 * access token works. Each route checks that the caller may view the space or page asked about; the reports and the
 * space's publishing settings also need space administrator permission in the draft space and the public space, or
 * Confluence administrator permission. Only the GET routes named in the operations files are called; the others
 * publish a page or a space and save a space's publishing settings. The app's error bodies are never passed on: each
 * failure becomes a plain message.
 */
export const PUBLISHING_PATH = '/rest/adhocpublishing/1/publishing';
export const REPORT_PATH = '/rest/publishingreport/1/space';

const PLUGIN_KEY = 'com.comalatech.publishing';
const INSTALLED = 'Check that Comala Publishing is installed and enabled.';

/** Why the app refuses a space's settings or reports, as its permission check says. */
export const NEEDS_PUBLISHER = 'They need space administrator permission in the draft space and in its public space '
  + '(or Confluence administrator permission), and membership of the group allowed to publish when one is set.';

const capitalized = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

/** What each status the app answers means for `subject`, said plainly and without the app's error body. */
function explanation(status: unknown, subject: string): string {
  if (status === 404) return `${capitalized(subject)} was not found (404), or you may not see it. ${INSTALLED}`;
  if (status === 401) return 'Comala Publishing needs a signed-in Confluence user (401).';
  if (status === 403) return `Comala Publishing refused to answer about ${subject} (403). ${NEEDS_PUBLISHER}`;
  if (status === 400) {
    return `Comala Publishing couldn't answer about ${subject} (400): the space may not publish to a public space, it `
      + `may be being published right now, or you may lack permission. ${NEEDS_PUBLISHER}`;
  }
  if (typeof status === 'number' && status >= 500) {
    return `Comala Publishing failed while answering about ${subject} (${status}).`;
  }
  return `Comala Publishing couldn't answer about ${subject}${typeof status === 'number' ? ` (${status})` : ''}.`;
}

/** Reads a GET route; every failure the app answers is explained in a plain message, never with its error body. */
export async function callPublishing<T = unknown>(basePath: string, options: Pick<AppRequest, 'url' | 'path' | 'query'>,
  subject: string): Promise<T> {
  try {
    return await startAppRequest<T>(basePath, { method: 'GET', ...options });
  } catch (error) {
    const status = asRecord(error).status;
    if (status === undefined) throw error;
    throw Object.assign(new Error(explanation(status, subject)), { status });
  }
}

/**
 * GET the app's icon, a download resource it declares, which Confluence serves to anyone and answers 404 for when the
 * app isn't installed. It changes nothing.
 */
export const probeComalaPublishing = (timeoutMs: number): Promise<unknown> => withTimeout(
  startAppRequest(`/download/resources/${PLUGIN_KEY}`, { method: 'GET', url: '/images2/publishing_icon_48.png' }),
  timeoutMs,
);
