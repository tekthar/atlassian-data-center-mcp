import { pageOf, readPage } from '../page-content.js';
import { defined } from '../shape.js';
import { endpointOf, endpointsOf, isTagged, operationDetail, type Method } from './endpoints.js';
import { listedSpecs, requireSpec } from './page.js';
import { MAX_SCHEMA_NAMES, namedSchemas, schemaDetail } from './schema-types.js';
import { infoOf, securitySchemesOf, serversOf, tagsOf } from './spec.js';

/*
 * Every read starts with the page, through Confluence's content API as the caller, and a description one of the page's
 * own `open-api` macros holds. The app itself is never asked: it keeps no descriptions.
 */
export interface SpecArgs {
  pageId: string;
  spec: number;
}

export interface SpecSearch extends SpecArgs {
  tag?: string;
  pathContains?: string;
  startAt?: number;
  maxResults?: number;
}

/** The OpenAPI descriptions a page shows, with where each comes from and what it describes. */
export async function listPageSpecs(pageId: string) {
  const page = await readPage(pageId);
  const { specs, notListed } = listedSpecs(page);
  return defined({ ...pageOf(page), specs, specsNotListed: notListed || undefined });
}

/** A description's summary and its operations, filtered by tag or path when asked, a page at a time. */
export async function getSpec(search: SpecSearch, pageSize: number) {
  const page = await readPage(search.pageId);
  const spec = requireSpec(page, search.spec);
  const startAt = search.startAt ?? 0;
  const maxResults = search.maxResults ?? pageSize;
  const pathText = search.pathContains?.toLowerCase();
  const matching = endpointsOf(spec)
    .filter((endpoint) => search.tag === undefined || isTagged(endpoint, search.tag))
    .filter((endpoint) => pathText === undefined || endpoint.path.toLowerCase().includes(pathText));
  const shown = matching.slice(startAt, startAt + maxResults);
  const schemaNames = Object.keys(namedSchemas(spec));
  return defined({
    ...pageOf(page), spec: search.spec, ...infoOf(spec), ...serversOf(spec), tags: tagsOf(spec),
    securitySchemes: securitySchemesOf(spec), schemas: schemaNames.slice(0, MAX_SCHEMA_NAMES),
    schemasNotListed: Math.max(schemaNames.length - MAX_SCHEMA_NAMES, 0) || undefined,
    total: matching.length, startAt, operations: shown.map(endpointOf),
    nextStartAt: startAt + shown.length < matching.length ? startAt + shown.length : undefined,
  });
}

/** One operation of a description, by its path and method. */
export async function getOperation({ pageId, spec, path, method }: SpecArgs & { path: string; method: Method }) {
  const page = await readPage(pageId);
  const document = requireSpec(page, spec);
  const endpoint = endpointsOf(document).find((entry) => entry.path === path && entry.method === method);
  if (!endpoint) {
    throw new Error(`Description ${spec} on page ${page.id} has no ${method.toUpperCase()} ${path}; `
      + 'list its operations with openapidocs_getSpec.');
  }
  return defined({ ...pageOf(page), spec, ...operationDetail(document, endpoint) });
}

/** One named schema of a description, with its properties. */
export async function getSchema({ pageId, spec, name }: SpecArgs & { name: string }) {
  const page = await readPage(pageId);
  const detail = schemaDetail(requireSpec(page, spec), name);
  if (!detail) {
    throw new Error(`Description ${spec} on page ${page.id} has no schema named "${name}"; `
      + 'openapidocs_getSpec lists them.');
  }
  return defined({ ...pageOf(page), spec, schema: detail });
}
