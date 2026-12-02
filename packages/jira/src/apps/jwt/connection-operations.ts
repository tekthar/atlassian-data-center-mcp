import { asArray, asRecord } from '../../tools/context.js';
import { callJwt } from './client.js';
import { defined } from './shape.js';

/*
 * Web service connections and remote actions, from ConnectionRest (/connection/getAll?query) and ActionRest
 * (/action/getAll?query), which keep those whose name contains `query`, ignoring case; both are written by Jackson
 * from the beans' getters. A ConnectionBean also carries its `token` and `customHeaders`, which can hold credentials,
 * so the tools keep only the fields below and give header names without their values. An ActionBean is given
 * without its JSON body, which may hold values sent to the remote service.
 */

/** A URL without any user name or password written into it. */
function withoutCredentials(url: unknown): string | undefined {
  if (typeof url !== 'string' || !url) return undefined;
  try {
    const parsed = new URL(url);
    parsed.username = '';
    parsed.password = '';
    return parsed.toString();
  } catch {
    return url.includes('@') ? undefined : url;
  }
}

/** A CustomHeadersBean is { key, label, error }; only `key`, the header's name, is given, since `label` may hold its value. */
const headerNames = (value: unknown) => {
  const names = asArray(value).map((header) => asRecord(header).key).filter(Boolean);
  return names.length ? names : undefined;
};

/** The web service connections Jira Workflow Toolbox's functions call, without their credentials. */
export async function getConnections(name?: string) {
  const answer = await callJwt({ method: 'GET', url: '/connection/getAll', query: defined({ query: name }) }, 'Jira Workflow Toolbox\'s connections');
  return {
    connections: asArray(answer).map(asRecord).map((connection) => defined({
      id: connection.id,
      name: connection.name,
      type: connection.connectionType,
      baseUrl: withoutCredentials(connection.baseUrl),
      authentication: connection.authentication,
      runAs: connection.runAs,
      applicationLinkId: connection.applicationLinkId,
      headerNames: headerNames(connection.customHeaders),
    })),
  };
}

const paramNames = (value: unknown) => {
  const names = Object.keys(asRecord(value));
  return names.length ? names : undefined;
};

/** The remote actions: which connection each calls, with which method, path and parameters. */
export async function getRemoteActions(name?: string) {
  const answer = await callJwt({ method: 'GET', url: '/action/getAll', query: defined({ query: name }) }, 'Jira Workflow Toolbox\'s remote actions');
  return {
    actions: asArray(answer).map(asRecord).map((action) => defined({
      id: action.id,
      name: action.name,
      connectionId: action.connectionId,
      method: action.method,
      path: action.restPath,
      pathParameters: paramNames(action.pathParams),
      queryParameters: paramNames(action.queryParams),
      hasBody: action.jsonBody ? true : undefined,
    })),
  };
}
