import { withTimeout } from '@mcp-dc/common';
import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { MypermissionsService } from '../../jira-client/index.js';
import { JIRA_ADMIN_PERMISSIONS } from '../../permissions.js';
import { asRecord } from '../../tools/context.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Dynamic Forms for Jira (`com.intenso.jira.plugin.dynamic-forms`), by Deviniti, serves the REST API its admin pages
 * call at /rest/dfcfg/1.0, with Atlassian's REST v2. Paths and beans were read from version 8.2.9, for Jira 11, and
 * match 8.2.9-j10, for Jira 10. No servlet filter stands in front of it: each resource takes the signed-in Jira user,
 * so a personal access token works. Its field and tab lists answer Jira administrators only, but the routes that
 * read a field's rules, the rule graph and the consistency check check no permission, though only the app's
 * administration pages show them. So the tools that read rules first ask Jira, as the caller, whether they are a Jira
 * administrator, and read nothing from the app without it.
 */
const BASE_PATH = '/dfcfg/1.0';

export function startDynamicFormsRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

/** Calls Dynamic Forms, explaining a 404 and a refusal. */
export const callDynamicForms = <T = unknown>(options: AppRequest, subject: string): Promise<T> =>
  callApp<T>(BASE_PATH, options, {
    notFound: `${subject} was not found (404). Check the id, and that Dynamic Forms for Jira is installed and enabled on this instance.`,
    forbidden: (status) => `Dynamic Forms refused this (${status}). Its rules are for Jira administrators.`,
  });

const NOT_ADMIN = 'Dynamic Forms\' rules are shown on its administration pages, to Jira administrators only, and you aren\'t one, so they aren\'t read. dynamicforms_getFields lists its fields for anyone.';

/** Refuses unless Jira gives the caller the Jira administrators or system administrators permission. */
export async function requireJiraAdministrator(): Promise<void> {
  const permissions = asRecord(asRecord(await MypermissionsService.getPermissions()).permissions);
  if (JIRA_ADMIN_PERMISSIONS.some((key) => asRecord(permissions[key]).havePermission === true)) return;
  throw new Error(NOT_ADMIN);
}

/** GET /global-configuration: the switches every issue form reads, open to any signed-in user; it changes nothing. */
export const probeDynamicForms = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startDynamicFormsRequest({ method: 'GET', url: '/global-configuration' }), timeoutMs);
