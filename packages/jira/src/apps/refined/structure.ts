import { asArray, asRecord } from '../../tools/context.js';

/*
 * Refined keeps the portal as one tree of Structure beans: SITE at the top, SECTION for categories, which may nest,
 * and ITEM for what customers open, by itemType: JSD for a service desk (dataId is the service desk id and key its
 * portal id), JIRA for a project (key is the project key) and LINK for a link (url is its target). Sites, categories,
 * service desks and projects get a portal path such as /plugins/servlet/desk/site/{key}.
 */

export type NodeKind = 'site' | 'category' | 'serviceDesk' | 'project' | 'link';

export interface PortalNode {
  kind: NodeKind | string;
  name?: string;
  key?: string;
  serviceDeskId?: string;
  portalId?: string;
  projectKey?: string;
  url?: string;
  default?: true;
  empty?: true;
  children?: PortalNode[];
}

export interface PortalPlace extends Omit<PortalNode, 'children'> {
  /** The site and categories that hold it, outermost first, joined with " > ". */
  location: string;
}

const ITEM_KINDS: Record<string, NodeKind> = { JSD: 'serviceDesk', JIRA: 'project', LINK: 'link' };
export const text = (value: unknown) => (value === undefined || value === null || value === '' ? undefined : String(value));

export const withoutEmpty = <T extends object>(value: T): T =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined)) as T;

function kindOf(node: Record<string, unknown>): string {
  if (node.type === 'SITE') return 'site';
  if (node.type === 'SECTION') return 'category';
  if (node.type === 'ITEM' || typeof node.itemType === 'string') return ITEM_KINDS[String(node.itemType)] ?? String(node.itemType ?? 'item').toLowerCase();
  return String(node.type ?? 'unknown').toLowerCase();
}

/** One node of Refined's tree, with its children, keeping only what says what and where it is. */
export function describeNode(value: unknown): PortalNode {
  const node = asRecord(value);
  const kind = kindOf(node);
  const children = asArray(node.children).map(describeNode);
  return withoutEmpty({
    kind,
    name: text(node.name),
    key: kind === 'site' || kind === 'category' ? text(node.key) : undefined,
    serviceDeskId: kind === 'serviceDesk' ? text(node.dataId) : undefined,
    portalId: kind === 'serviceDesk' ? text(node.key) : undefined,
    projectKey: kind === 'project' ? text(node.key) : undefined,
    url: text(node.url),
    default: kind === 'site' && node.globalJsdSite === true ? true as const : undefined,
    empty: kind === 'category' && node.isEmpty === true ? true as const : undefined,
    children: children.length ? children : undefined,
  });
}

/** Every node below a site that `matches`, with the site and categories that hold it. */
export function findPlaces(sites: PortalNode[], matches: (node: PortalNode) => boolean): PortalPlace[] {
  const places: PortalPlace[] = [];
  const visit = (node: PortalNode, trail: string[]) => {
    const { children, ...here } = node;
    if (node.kind !== 'site' && matches(node)) places.push({ ...here, location: trail.join(' > ') });
    for (const child of children ?? []) visit(child, [...trail, node.name ?? '?']);
  };
  for (const site of sites) visit(site, []);
  return places;
}
