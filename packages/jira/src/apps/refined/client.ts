import type { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { asRecord } from '../../tools/context.js';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * Refined for Jira Service Management serves /rest/refinedtheme-jsd/1.0. Paths, parameters and beans were read from
 * the app's 4.0.13 Jakarta REST resources. Most of its 155 routes design themes and layouts for administrators; the
 * tools use only reads that Refined filters by what the signed-in user may view: the sites and categories lists, the
 * full structure, and the request type search.
 */
const BASE_PATH = '/refinedtheme-jsd/1.0';

export function startRefinedRequest<T>(options: AppRequest): CancelablePromise<T> {
  return startAppRequest<T>(BASE_PATH, options);
}

const REFUSAL = 'It shows each person the sites, categories and request types they may view.';

/**
 * Calls Refined, explaining a 404 and a refusal in terms of the subject and the app itself. Refined 4.0.13 refuses a
 * portal the user may not view with a 500 whose message says so, which is explained as the refusal it is.
 */
export async function callRefined<T = unknown>(options: AppRequest, subject: string): Promise<T> {
  try {
    return await callApp<T>(BASE_PATH, options, {
      notFound: `${subject} was not found (404). Check that Refined for Jira Service Management is installed on this instance.`,
      forbidden: (status) => `Refined refused this (${status}). ${REFUSAL}`,
    });
  } catch (error) {
    const { status, body } = asRecord(error);
    const message = String(asRecord(body).message ?? '');
    if (status === 500 && /permission to view/i.test(message)) throw new Error(`Refined refused this: ${message} ${REFUSAL}`);
    throw error;
  }
}
