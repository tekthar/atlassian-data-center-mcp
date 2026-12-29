import { withTimeout } from '@mcp-dc/common';
import { asRecord } from '../../tools/context.js';
import { startAppRequest, type AppRequest } from '../request.js';

/*
 * IT Assets, License - Asset Management for Jira (`com.devsamurai.plugin.jira.asset`), by DevSamurai, calls itself
 * AssetIT. It keeps hardware assets, software licences and their seats, accessories, components and consumables, with
 * the history of who had each, in its own tables. Paths, checks and answers were read from version 2.0.10. The REST API
 * its own pages call is at /rest/ast/1.0; each route takes the signed-in Jira user, so a personal access token works,
 * and checks the app's own permission groups and inventories. Only the GET routes named in the operations files are
 * called. The others create, change, check out, check in, audit, book, delete and import items, and save settings,
 * permission groups and reports; GET /permissions lists every permission group with its members, and GET
 * /licenses/{id}/usedBy checks less than the licence read, so the tools never call them. The app refuses with 401, or
 * 400 when no permission group grants what was asked, and answers 404 for an item it doesn't have or keeps from you.
 */
const BASE_PATH = '/ast/1.0';
const INSTALLED = 'Check that IT Assets, License - Asset Management for Jira is installed and enabled.';
const REFUSED = 'it answers only people in one of its permission groups that may view these items';

/** What a 404 or a refusal means, said plainly; `missing` is what a 404 says. */
function explained(error: unknown, missing: string): Error | undefined {
  const status = asRecord(error).status;
  if (status === 404) return new Error(`${missing} (404). ${INSTALLED}`);
  if (status === 400 || status === 401 || status === 403) {
    return new Error(`IT Assets, License refused this (${String(status)}): ${REFUSED}.`);
  }
  return undefined;
}

/** Reads a GET route, explaining a 404 and the app's refusals. */
export async function callAssetIt<T = unknown>(url: string, options: Pick<AppRequest, 'path' | 'query'>,
  missing: string): Promise<T> {
  try {
    return await startAppRequest<T>(BASE_PATH, { method: 'GET', url, ...options });
  } catch (error) {
    throw explained(error, missing) ?? error;
  }
}

/** GET /permissions/user, what the app lets the caller do; it reads their permission groups and changes nothing. */
export const probeAssetIt = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/permissions/user' }), timeoutMs);
