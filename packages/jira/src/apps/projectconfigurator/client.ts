import { withTimeout } from '@mcp-dc/common';
import { asRecord } from '../../tools/context.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Project Configurator for Jira (`com.awnaba.projectconfigurator.projectconfigurator`), by Appfire, exports a
 * project's configuration, and its data too, to a file, and imports it into another Jira. Paths, checks and answers
 * were read from version 5.2.1. The REST API its own pages call is at /rest/projectconfigurator/1.0, behind the app's
 * servlet filter, which lets only system administrators through and answers 403 to everyone else, signed in or not;
 * it takes the signed-in Jira user, so a personal access token works, and GET requests pass its CSRF check. Only the
 * GET routes named in operations.ts are called. The others save and delete settings, upload files and change and
 * apply an import; the tools never call them, nor start an export, an import or a simulation.
 */
const BASE_PATH = '/projectconfigurator/1.0';
const INSTALLED = 'Check that Project Configurator for Jira is installed and enabled.';

export const SYSTEM_ADMINS = 'Project Configurator answers system administrators only';

/** Reads a GET route, explaining a 404 and a refusal. */
export const callProjectConfigurator = <T = unknown>(url: string, options: Pick<AppRequest, 'path'>,
  subject: string): Promise<T> =>
  callApp<T>(BASE_PATH, { method: 'GET', url, ...options }, {
    notFound: `${subject} was not found (404). ${INSTALLED}`,
    forbidden: (status) => `Project Configurator refused this (${status}): ${SYSTEM_ADMINS}.`,
  });

/*
 * Detection counts the history: it changes nothing, and the app's filter answers anyone but a system administrator
 * 403 at that path, which only the installed app serves; Jira answers 404 when the app isn't installed.
 */
export async function probeProjectConfigurator(timeoutMs: number): Promise<unknown> {
  try {
    return await withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/history-log/total/1' }), timeoutMs);
  } catch (error) {
    if (asRecord(error).status === 403) return undefined;
    throw error;
  }
}
