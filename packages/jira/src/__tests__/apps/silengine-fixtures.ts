import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { registerSilEngineReadTools } from '../../apps/silengine/read-tools.js';

/*
 * Shared by the SIL Engine tests, which mock request.js themselves. Routes are answered by `METHOD url`, with the URL
 * as the tools write it, before its {placeholders} are filled; an Error answer is thrown and a function is called with
 * the request.
 */

export interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
}

export const mockedRequest = request as jest.Mock;

const REFAPP = '/keplerrominfo/refapp/latest';
const COMMONS = '/keplerrominfo/commons/latest';
export const PROBE = `GET ${COMMONS}/common/issuetype/expand`;
export const TREES = `GET ${REFAPP}/explorer/tree`;
export const CHILDREN = `GET ${REFAPP}/explorer/tree/{tree}/children`;
export const CONTENT = `GET ${REFAPP}/explorer/content/{tree}`;
export const HELP_SEARCH = `GET ${REFAPP}/help/search`;
export const HELP_ARTICLE = `GET ${REFAPP}/help/article`;
export const ALIASES = `GET ${COMMONS}/admin/aliases/entries`;
export const USAGE = `GET ${COMMONS}/admin/cf/{fieldId}/usage`;
export const FIELDS = 'GET /api/2/field';

export function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

export const calls = (route: string) =>
  mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);
export const keysAsked = (route: string) => calls(route).map((call) => call[1].query?.key);
export const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

export const HOME = '/var/atlassian/application-data/jira/silprograms';
export const ROOTS = [{ key: HOME, name: 'silprograms', type: 'directory', properties: [], children: null }];

/** The tree's top directories when asked without a key, and `inDirectory` for a directory. */
export const children = (inDirectory: unknown, roots: unknown = ROOTS) =>
  (options: RequestOptions) => (options.query?.key === undefined ? roots : inDirectory);

export const SCRIPT = 'string [] subtasks = subtasks(key);\n'
  + 'for (string s in subtasks) {\n  autotransition("Close", s);\n}\n';

export function setup(): ReturnType<typeof createRecordingRegistrar> {
  const recorder = createRecordingRegistrar();
  registerSilEngineReadTools(recorder.registrar, {
    instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}
