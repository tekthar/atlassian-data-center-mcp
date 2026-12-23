import { asArray, asRecord } from '../../tools/context.js';
import { defined, text } from '../shape.js';
import { constraintsOf, typeOf } from './schema-types.js';
import { isRecord, isSwagger2, resolved, serversOf, type Json } from './spec.js';

/*
 * A description's operations, by path and method, in its own order. One operation is read with its parameters, those
 * of its path included, its request body, its responses and the security schemes it asks for by name. Swagger 2 keeps
 * a request body as a `body` parameter, and media types in `consumes` and `produces`; they are read as OpenAPI 3's.
 */
export const METHODS = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'] as const;
export type Method = typeof METHODS[number];

export interface Endpoint {
  path: string;
  method: Method;
  operation: Json;
  pathItem: Json;
}

/** Every operation of the description, path by path. */
export function endpointsOf(spec: Json): Endpoint[] {
  return Object.entries(asRecord(spec.paths)).flatMap(([path, item]) => {
    if (!isRecord(item)) return [];
    return METHODS.filter((method) => Object.hasOwn(item, method) && isRecord(item[method]))
      .map((method) => ({ path, method, operation: item[method] as Json, pathItem: item }));
  });
}

const tagNames = (operation: Json) => asArray(operation.tags).map((tag) => text(tag, 200))
  .filter((tag): tag is string => Boolean(tag));

/** An operation as the list of operations gives it. */
export const endpointOf = ({ path, method, operation }: Endpoint) => defined({
  method: method.toUpperCase(), path, summary: text(operation.summary, 300),
  operationId: text(operation.operationId, 200), tags: tagNames(operation),
  deprecated: operation.deprecated === true || undefined,
});

/** Whether the operation is tagged with this tag, letter case aside. */
export const isTagged = (endpoint: Endpoint, tag: string) =>
  tagNames(endpoint.operation).some((name) => name.toLowerCase() === tag.toLowerCase());

/** The operation's parameters, those of its path included, the operation's own taking the place of the path's. */
function parametersOf(spec: Json, { pathItem, operation }: Endpoint): Json[] {
  const byKey = new Map<string, Json>();
  for (const value of [...asArray(pathItem.parameters), ...asArray(operation.parameters)]) {
    const parameter = resolved(spec, value);
    byKey.set(`${String(parameter.in)}:${String(parameter.name)}`, parameter);
  }
  return [...byKey.values()];
}

const parameterOf = (parameter: Json) => {
  const schema = isRecord(parameter.schema) ? parameter.schema : parameter;
  return defined({
    name: text(parameter.name, 200), in: text(parameter.in, 20), required: parameter.required === true || undefined,
    type: typeOf(schema), description: text(parameter.description, 500), ...constraintsOf(schema),
  });
};

/** Media types with the type of their schema, from OpenAPI 3's `content`, or Swagger 2's schema and media types. */
function contentOf(holder: Json, mediaTypes: unknown[]) {
  if (isRecord(holder.content)) {
    return Object.entries(holder.content).map(([mediaType, value]) => defined({
      mediaType, type: isRecord(asRecord(value).schema) ? typeOf(asRecord(value).schema) : undefined,
    }));
  }
  if (!isRecord(holder.schema)) return [];
  return mediaTypes.map((mediaType) => ({ mediaType: String(mediaType), type: typeOf(holder.schema) }));
}

const mediaTypes = (spec: Json, operation: Json, key: 'consumes' | 'produces') =>
  asArray(operation[key] ?? spec[key] ?? ['application/json']).filter((type) => typeof type === 'string');

function requestBodyOf(spec: Json, endpoint: Endpoint, parameters: Json[]) {
  const body = isSwagger2(spec)
    ? parameters.find((parameter) => parameter.in === 'body')
    : (endpoint.operation.requestBody === undefined ? undefined : resolved(spec, endpoint.operation.requestBody));
  if (!body) return undefined;
  return defined({
    required: body.required === true || undefined, description: text(body.description, 1000),
    content: contentOf(body, mediaTypes(spec, endpoint.operation, 'consumes')),
  });
}

const responsesOf = (spec: Json, operation: Json) => Object.entries(asRecord(operation.responses))
  .map(([status, value]) => {
    const response = resolved(spec, value);
    return defined({
      status, description: text(response.description, 1000),
      content: contentOf(response, mediaTypes(spec, operation, 'produces')),
    });
  });

/** The security schemes the operation asks for by name, or that it asks for none. */
function securityOf(spec: Json, operation: Json) {
  if (Array.isArray(operation.security) && !operation.security.length) return { noSecurity: true };
  const requirements = asArray(operation.security ?? spec.security).map(asRecord);
  return defined({ security: [...new Set(requirements.flatMap((requirement) => Object.keys(requirement)))] });
}

/** One operation with its parameters, request body, responses and the security schemes it asks for. */
export function operationDetail(spec: Json, endpoint: Endpoint) {
  const { operation, pathItem } = endpoint;
  const parameters = parametersOf(spec, endpoint);
  const servers = operation.servers ?? pathItem.servers;
  return defined({
    ...endpointOf(endpoint), description: text(operation.description, 4000),
    parameters: parameters.filter((parameter) => parameter.in !== 'body').map(parameterOf),
    requestBody: requestBodyOf(spec, endpoint, parameters), responses: responsesOf(spec, operation),
    ...securityOf(spec, operation), ...(servers === undefined || isSwagger2(spec) ? {} : serversOf(spec, servers)),
  });
}
