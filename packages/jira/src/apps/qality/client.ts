import { withTimeout } from '@mcp-dc/common';
import { asRecord } from '../../tools/context.js';
import { startAppRequest, type AppRequest } from '../request.js';

/*
 * QAlity Plus - Test Management for Jira (`com.soldevelo.apps.test_management_premium`), by SolDevelo, keeps test
 * steps, test cycles, executions and test case folders in its own tables; a test case is a Jira issue. The REST API its
 * own pages call is at /rest/com.soldevelo.apps.test_management_premium/1.0, and takes the signed-in Jira user, so a
 * personal access token works. Paths, checks and answers were read from version 3.0.15. Only the GET routes named in
 * the operations files are called. The others create, change and delete steps, cycles, executions, folders and
 * statuses, import test cases and save settings; GET /testExecutions/{id} saves an execution's steps when it has none
 * yet, and GET /qalityIssueLinkType creates an issue link type when it is missing, so the tools never call them. The
 * app has no error responses of its own: what it can't answer, such as an id it doesn't have, comes back as 500.
 */
const BASE_PATH = '/com.soldevelo.apps.test_management_premium/1.0';
const INSTALLED = 'Check that QAlity Plus - Test Management for Jira is installed and enabled.';

/** What a 404, a refusal or the app's own failure means, said plainly; `hint` says what a 500 most likely means. */
function explained(error: unknown, subject: string, hint: string | undefined): Error | undefined {
  const status = asRecord(error).status;
  if (status === 404) return new Error(`QAlity Plus didn't answer about ${subject} (404). ${INSTALLED}`);
  if (status === 401 || status === 403) return new Error(`QAlity Plus refused this (${String(status)}).`);
  if (status === 500) return new Error(`QAlity Plus couldn't answer about ${subject} (500)${hint ? `: ${hint}` : ''}.`);
  return undefined;
}

/** Reads a GET route, explaining a 404, a refusal and the app's failures. */
export async function callQality<T = unknown>(url: string, options: Pick<AppRequest, 'path' | 'query'>,
  subject: string, hint?: string): Promise<T> {
  try {
    return await startAppRequest<T>(BASE_PATH, { method: 'GET', url, ...options });
  } catch (error) {
    throw explained(error, subject, hint) ?? error;
  }
}

/** GET /attachments/config, whether Jira allows attachments; the app reads nothing of its own and changes nothing. */
export const probeQality = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/attachments/config' }), timeoutMs);
