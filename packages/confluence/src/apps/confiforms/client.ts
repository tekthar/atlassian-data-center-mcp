import { withTimeout } from '@mcp-dc/common';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * ConfiForms (`com.vertuna.confluence.plugins.confiforms`), by Vertuna, keeps the entries of each form, defined by a
 * `confiform` macro on a page, in its own storage, and serves them at /rest/confiforms/1.0. Paths, parameters and
 * answers were read from version 3.25.17. Its routes act as the signed-in Confluence user, so a personal access token
 * works, and apply the form's own rules for that user: who may read it, whose entries they see, and which fields.
 */
const BASE_PATH = '/rest/confiforms/1.0';

const INSTALLED = 'Check that ConfiForms is installed and enabled here.';

const refused = (status: number) => `ConfiForms refused this (${status}): it shows a form's entries to its form `
  + 'admins, and to those who may view the page when the form allows exports.';

/** Calls ConfiForms, explaining a 404 as `notFound` and a refusal. */
export const callConfiForms = <T = unknown>(request: AppRequest, notFound: string): Promise<T> =>
  callApp<T>(BASE_PATH, request, { notFound: `${notFound} ${INSTALLED}`, forbidden: refused });

/** GET /disabledFieldTypes, the field types an administrator turned off, for anyone; it changes nothing. */
export const probeConfiForms = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/disabledFieldTypes' }), timeoutMs);
