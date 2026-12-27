import { parse as parseYaml } from 'yaml';
import { asArray, asRecord } from '../../tools/context.js';
import { defined, scalar, text } from '../shape.js';

/*
 * A description is OpenAPI 3 (`openapi`) or Swagger 2 (`swagger`), written as JSON or YAML in the macro's body. The
 * tools give what describes the API: its title, version, description, servers' hosts, tags and security schemes by
 * name and type. Contact details, examples, server URLs beyond their host, and the URLs and flows of security schemes
 * are left out, as a description can carry an address, a person's email or a sample token. YAML is read with YAML
 * 1.2's core schema, so a tag such as `!!js/function` stays text, and with at most 100 aliases, so a short body can't
 * expand into a huge one.
 */
export type Json = Record<string, unknown>;

const MAX_SPEC_LENGTH = 10_000_000;
const MAX_TAGS = 200;
const SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i;
const YAML_OPTIONS = { schema: 'core', maxAliasCount: 100, prettyErrors: false, logLevel: 'error' } as const;

export const isRecord = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The body as JSON when it starts with `{`, otherwise as YAML, or why it can't be read. */
function parsedBody(body: string, written: string): { value?: unknown; unreadable?: string } {
  const json = written.startsWith('{');
  try {
    return { value: json ? JSON.parse(written) : parseYaml(body, YAML_OPTIONS) };
  } catch (error) {
    const reason = String((error as Error).message).split('\n', 1)[0].slice(0, 200);
    return { unreadable: `Its ${json ? 'JSON' : 'YAML'} can't be read: ${reason}` };
  }
}

/** The description in a macro's body, or why it can't be read. */
export function parseSpec(body: string | undefined): { spec?: Json; unreadable?: string } {
  const written = (body ?? '').trim();
  if (!written) return { unreadable: 'It holds no description.' };
  if (written.length > MAX_SPEC_LENGTH) return { unreadable: 'It is too long to read here.' };
  const { value: parsed, unreadable } = parsedBody(body ?? '', written);
  if (unreadable) return { unreadable };
  if (!isRecord(parsed) || (typeof parsed.openapi !== 'string' && parsed.swagger === undefined)) {
    return { unreadable: 'It isn\'t an OpenAPI or Swagger description.' };
  }
  return { spec: parsed };
}

export const isSwagger2 = (spec: Json) => spec.openapi === undefined;

/** The host of an absolute URL, without the user name or password it may carry; nothing for a relative one. */
export function hostOf(url: string): string | undefined {
  const trimmed = url.trim();
  const afterScheme = SCHEME.exec(trimmed);
  let rest: string | undefined;
  if (afterScheme) rest = trimmed.slice(afterScheme[0].length);
  else if (trimmed.startsWith('//')) rest = trimmed.slice(2);
  if (rest === undefined) return undefined;
  const authority = rest.split(/[/?#]/, 1)[0];
  return authority.slice(authority.lastIndexOf('@') + 1) || undefined;
}

/** The hosts of a description's servers, each once, and how many servers are relative to where it is served. */
export function serversOf(spec: Json, servers?: unknown) {
  const urls = servers !== undefined || !isSwagger2(spec)
    ? asArray(servers ?? spec.servers).map((server) => String(scalar(asRecord(server).url) ?? ''))
    : [typeof spec.host === 'string' && spec.host ? `//${spec.host}` : ''];
  const hosts = urls.map(hostOf);
  const named = [...new Set(hosts.filter((host): host is string => Boolean(host)))];
  const relative = hosts.length - hosts.filter(Boolean).length;
  return defined({ serverHosts: named, relativeServers: relative || undefined });
}

const versionOf = (value: unknown) => (scalar(value) === undefined ? undefined : String(scalar(value)));

/** What the description says about the API: its kind, title, version and description. */
export function infoOf(spec: Json, maxDescription = 4000) {
  const info = asRecord(spec.info);
  return defined({
    specVersion: isSwagger2(spec) ? `Swagger ${versionOf(spec.swagger)}` : `OpenAPI ${versionOf(spec.openapi)}`,
    title: text(info.title, 300),
    version: text(versionOf(info.version), 100),
    description: text(info.description, maxDescription),
    license: text(asRecord(info.license).name, 200),
  });
}

/** The description's tags with their descriptions. */
export const tagsOf = (spec: Json) => asArray(spec.tags).slice(0, MAX_TAGS).map(asRecord)
  .map((tag) => defined({ name: text(tag.name, 200), description: text(tag.description, 500) }))
  .filter((tag) => tag.name);

/** The security schemes by name and type, without their URLs, flows or values. */
export function securitySchemesOf(spec: Json) {
  const schemes = isSwagger2(spec)
    ? asRecord(spec.securityDefinitions) : asRecord(asRecord(spec.components).securitySchemes);
  return Object.entries(schemes).map(([name, value]) => {
    const scheme = asRecord(value);
    return defined({
      name, type: text(scheme.type, 50), scheme: text(scheme.scheme, 50), in: text(scheme.in, 50),
    });
  });
}

/** The value a local reference (`#/components/schemas/Pet`) points to, or nothing for one it can't follow. */
function pointed(spec: Json, ref: string): Json | undefined {
  if (!ref.startsWith('#/')) return undefined;
  let node: unknown = spec;
  for (const part of ref.slice(2).split('/')) {
    const key = part.replace(/~1/g, '/').replace(/~0/g, '~');
    if (!isRecord(node) || !Object.hasOwn(node, key)) return undefined;
    node = node[key];
  }
  return isRecord(node) ? node : undefined;
}

/** A parameter, request body or response, following local references; another file's are left as they are. */
export function resolved(spec: Json, value: unknown): Json {
  let node = asRecord(value);
  for (let depth = 0; depth < 10 && typeof node.$ref === 'string'; depth += 1) {
    const target = pointed(spec, node.$ref);
    if (!target) break;
    node = target;
  }
  return node;
}
