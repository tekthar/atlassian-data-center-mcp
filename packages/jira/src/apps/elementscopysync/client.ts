import { withTimeout } from '@mcp-dc/common';
import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { asRecord } from '../../tools/context.js';
import { requireJiraAdministrator } from '../admin-access.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Elements Copy & Sync (`com.valiantys.jira.plugins.exocet.jira-plugin-exocet-pro`, formerly Exocet), by Elements,
 * serves the REST API its administration pages call at /rest/exocet/1.0/exocet/admin, which its pretty URLs under
 * /elements-copy-and-sync/admin forward to. Paths and beans were read from version 5.2.0, for Jira 11, and match 4.2.1,
 * for Jira 10. No servlet filter stands in front of it: each resource takes the signed-in Jira user, so a personal
 * access token works. Only its administration pages, for Jira administrators, show its configuration, so the tools
 * first ask Jira, as the caller, whether they are a Jira administrator, and read nothing without it.
 */
const BASE_PATH = '/exocet/1.0/exocet/admin/models';

export function startCopySyncRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

const NOT_ADMIN = 'Elements Copy & Sync\'s operations, synchronisations, mappings and data panels are shown on its administration pages, to Jira administrators only, and you aren\'t one, so they aren\'t read.';
const NOT_FOUND = 'Elements Copy & Sync was not found (404). Check that it is installed and enabled on this instance.';

/** Refuses unless the caller is a Jira administrator, as the app's administration pages are for them. */
export const requireAdministrator = (): Promise<void> => requireJiraAdministrator(NOT_ADMIN);

/** GETs a configuration list or entry from the API the app's administration pages read. An unknown id is a 400. */
export async function readConfiguration<T = unknown>(url: string, missing?: string): Promise<T> {
  try {
    return await callApp<T>(BASE_PATH, { method: 'GET', url }, {
      notFound: NOT_FOUND,
      forbidden: (status) => `Elements Copy & Sync refused this (${status}). Its configuration is for Jira administrators.`,
    });
  } catch (error) {
    if (missing && asRecord(error).status === 400) throw new Error(missing);
    throw error;
  }
}

/** GET /labels, the labels its configuration is filtered by; it changes nothing. */
export const probeCopySync = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startCopySyncRequest({ method: 'GET', url: '/labels' }), timeoutMs);
