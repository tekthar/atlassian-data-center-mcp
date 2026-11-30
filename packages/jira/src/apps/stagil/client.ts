import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { asArray, asRecord } from '../../tools/context.js';
import { startAppRequest, type AppRequest } from '../request.js';

/*
 * STAGIL Tables and Checklists (formerly STAGIL Table Grid) serves /rest/stj/1.0. Routes, parameters and answers were
 * read from the 4.0.13 app's Jakarta REST resources (ApiTable, under /api/table) and the services behind them. STAGIL
 * answers its own errors as { errors: [...], errorMessages: {...} }, and answers 404 for a missing row, issue, field or
 * field configuration too, so a 404 that carries STAGIL's own message is passed on as STAGIL wrote it.
 */
const BASE_PATH = '/stj/1.0';

export function startStagilRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

/** STAGIL's own error text from an error answer, if it gave one. */
export function stagilErrors(body: unknown): string | undefined {
  const record = asRecord(body);
  const said = [...asArray(record.errors), ...Object.values(asRecord(record.errorMessages))].map(String).filter(Boolean);
  return said.length ? said.join(' ') : undefined;
}

/** Calls STAGIL, explaining a 404 with STAGIL's own message, or as a missing subject or app. */
export async function callStagil<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  try {
    return await startStagilRequest<T>(options);
  } catch (error) {
    const { status, body } = asRecord(error);
    if (status !== 404) throw error;
    const said = stagilErrors(body);
    // STAGIL's checklist is a column each field's configuration switches on; without it, ticking answers this 404.
    if (/can ?not find the checklist/i.test(said ?? '')) {
      throw new Error(`${subject}: this table has no checklist. A Jira administrator switches the Checklist column on in the field's STAGIL configuration.`);
    }
    throw new Error(said
      ? `${subject}: STAGIL answered 404: ${said}`
      : `${subject} was not found (404). Check it, and that STAGIL Tables and Checklists is installed on this instance.`);
  }
}
