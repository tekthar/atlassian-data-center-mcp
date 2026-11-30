import { asArray, asRecord } from '../../tools/context.js';
import { callRefined } from './client.js';
import { getPortalTree } from './operations.js';
import { DEFAULT_REQUEST_TYPES, MAX_REQUEST_TYPES } from './schemas.js';
import { findPlaces, text, withoutEmpty, type PortalNode } from './structure.js';

/*
 * GET /search/request-types is the portal's own request type search. It needs query, requestTypeIds or another id
 * filter, answers the request types the user may raise as { result: [{ searchScore, requestType }] }, and adds up to
 * maxSmartSearch matches from Jira Service Management's own search to the first maxPlainSearch name matches. Each
 * request type names its portal, and the tree holds a service desk under its portal id, so the two meet there.
 */

export interface PortalSearch {
  requestType?: string;
  requestTypeId?: string;
  serviceDeskId?: string;
  projectKey?: string;
  name?: string;
  limit?: number;
}

const SMART_SEARCH_LIMIT = 50;

async function searchRequestTypes({ requestType, requestTypeId, limit = DEFAULT_REQUEST_TYPES }: PortalSearch) {
  const found: unknown = await callRefined({
    method: 'GET',
    url: '/search/request-types',
    query: withoutEmpty({
      query: requestType,
      requestTypeIds: requestTypeId,
      maxPlainSearch: Math.min(limit, MAX_REQUEST_TYPES),
      maxSmartSearch: Math.min(limit, SMART_SEARCH_LIMIT),
    }),
  }, 'Refined\'s request type search');
  // Refined 4 answers a bare list of { searchScore, requestType }; older builds wrapped it in { result }.
  const hits = Array.isArray(found) ? found : asArray(asRecord(found).result);
  const byId = new Map<string, Record<string, unknown>>();
  for (const hit of hits) {
    const type = asRecord(asRecord(hit).requestType);
    if (!byId.has(String(type.id))) byId.set(String(type.id), type);
  }
  return [...byId.values()].slice(0, limit);
}

function describeRequestType(type: Record<string, unknown>, tree: PortalNode[]) {
  const portalId = text(type.portalId);
  const groups = asArray(type.groups).map((group) => text(asRecord(group).name)).filter(Boolean);
  return withoutEmpty({
    id: text(type.id),
    name: text(type.requestTypeName),
    description: text(type.description),
    serviceDesk: text(type.portalName),
    portalId,
    groups: groups.length ? groups : undefined,
    placedIn: findPlaces(tree, (node) => node.kind === 'serviceDesk' && node.portalId === portalId),
  });
}

function matcherFor({ serviceDeskId, projectKey, name }: PortalSearch): (node: PortalNode) => boolean {
  if (serviceDeskId) return (node) => node.kind === 'serviceDesk' && node.serviceDeskId === serviceDeskId;
  if (projectKey) return (node) => node.kind === 'project' && node.projectKey?.toUpperCase() === projectKey.toUpperCase();
  const wanted = (name ?? '').toLowerCase();
  return (node) => (node.name ?? '').toLowerCase().includes(wanted);
}

/** Where request types, a service desk, a project or anything by name appear in the portal's sites and categories. */
export async function findInPortal(search: PortalSearch) {
  if (search.requestType || search.requestTypeId) {
    const [types, tree] = await Promise.all([searchRequestTypes(search), getPortalTree()]);
    return { requestTypes: types.map((type) => describeRequestType(type, tree)) };
  }
  const places = findPlaces(await getPortalTree(), matcherFor(search));
  return { total: places.length, places };
}
