import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { asRecord } from '../../tools/context.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Time to SLA (Appfire, formerly Snapbytes) serves /rest/tts-api/1.0. Paths, parameters and beans were read from the
 * app's 12.1.1 Jakarta REST resources and match Appfire's REST API page and Postman collections for Data Center. The
 * app grants its own permissions (View SLA, View calendar, the SLA history tab) and answers 401 when one is missing.
 * It answers 400 with { message } for an issue or SLA it can't find, and some routes answer 200 with
 * { success: false, message } instead of failing.
 */
const BASE_PATH = '/tts-api/1.0';

const GRANTED_BY_ADMINS = 'A Jira administrator grants it in Time to SLA\'s permission settings.';

/** The Time to SLA permission each kind of call needs, for refusals. */
export const NEEDS = {
  issueSlas: 'It shows SLAs to people who may see Time to SLA\'s SLA panel on the issue\'s project.',
  history: 'It needs the permission to see the SLA history tab on the issue\'s project.',
  definitions: 'It needs the View SLA permission.',
  calendars: 'It needs the View calendar permission.',
};

export function startTimeToSlaRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

function messageOf(body: unknown): string {
  if (typeof body === 'string' && body.trim()) return body.trim();
  // The /sla-configurations routes answer a 400 with a bare list of messages.
  if (Array.isArray(body) && body.length) return body.map(String).join(' ');
  const record = asRecord(body);
  const errors = Array.isArray(record.errorMessages) ? record.errorMessages.join(' ') : '';
  return String(record.message ?? '') || errors || 'no reason given';
}

/** Calls Time to SLA, explaining a 404, a refusal, a 400 and a 200 that reports a failure. */
export async function callTimeToSla<T = unknown>(options: AppRequest, subject: string, needs: string): Promise<T> {
  let answer: T;
  try {
    answer = await callApp<T>(BASE_PATH, options, {
      notFound: `${subject} was not found (404). Check the id, and that Time to SLA is installed on this instance.`,
      forbidden: (status) => `Time to SLA refused this (${status}). ${needs} ${GRANTED_BY_ADMINS}`,
    });
  } catch (error) {
    const { status, body } = asRecord(error);
    if (status === 400) throw new Error(`Time to SLA did not accept this: ${messageOf(body)}`);
    throw error;
  }
  if (asRecord(answer).success === false) throw new Error(`Time to SLA could not answer: ${messageOf(answer)}`);
  return answer;
}
