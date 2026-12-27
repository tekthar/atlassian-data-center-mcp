import { withTimeout } from '@mcp-dc/common';
import { callApp, startAppRequest, type AppRequest } from '../request.js';

/*
 * SIL Engine (`com.keplerrominfo.jira.plugins.commons`), by Appfire, formerly cPrime, is the SIL language and the SIL
 * Manager that Power Scripts and the other Power apps are built on. It serves two REST APIs under Jira's /rest:
 * /keplerrominfo/refapp/latest for the SIL Manager's files and the language's documentation, and
 * /keplerrominfo/commons/latest for what is particular to Jira, such as custom field aliases. Every route the tools
 * call answers only Jira administrators (Administer Jira or System administrator), which the app checks itself for
 * the signed-in user, so a personal access token works. Routes were read from version 8.2.1; the others write, move
 * and delete files, run, check and debug scripts, and change the SIL configuration.
 */
export type SilApi = 'refapp' | 'commons';

const basePath = (api: SilApi) => `/keplerrominfo/${api}/latest`;

export const MISSING = 'SIL Engine was not found (404). Check that SIL Engine is installed and enabled here.';

/** Calls SIL Engine, turning a 404 into `notFound` and explaining a refusal. */
export const callSil = <T = unknown>(api: SilApi, request: AppRequest, notFound: string): Promise<T> =>
  callApp<T>(basePath(api), request, {
    notFound,
    forbidden: (status) => (status === 401
      ? 'SIL Engine refused this (401): it found no one signed in to Jira.'
      : `SIL Engine refused this (${status}): only Jira administrators may read its files, documentation and `
        + 'aliases, and its own SIL security settings can keep a file even from them.'),
  });

/** GET /common/issuetype/expand without ids, which answers an empty list to anyone signed in; it reads nothing. */
export const probeSilEngine = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(basePath('commons'), { method: 'GET', url: '/common/issuetype/expand' }), timeoutMs);
