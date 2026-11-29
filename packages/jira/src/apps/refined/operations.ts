import { asArray, asRecord } from '../../tools/context.js';
import { callRefined } from './client.js';
import { describeNode, text, withoutEmpty, type PortalNode } from './structure.js';

/*
 * GET /site and GET /category answer the sites and categories the signed-in user may view (Refined administrators get
 * every category). GET /structure/full answers the same sites as a tree, each with its categories and items, again
 * only what the user may view. Each bean also carries its theme, layout and view and admin permissions, which are
 * left out.
 */

function describeSite(value: unknown) {
  const site = asRecord(value);
  return withoutEmpty({
    name: text(site.name),
    key: text(site.key),
    siteId: text(site.siteId),
    url: text(site.url),
    default: site.globalJsdSite === true ? true : undefined,
  });
}

function describeCategory(value: unknown) {
  const category = asRecord(value);
  return withoutEmpty({
    name: text(category.name),
    key: text(category.key),
    siteId: text(category.siteId),
    url: text(category.url),
    empty: category.isEmpty === true ? true : undefined,
  });
}

/** The portal sites you may view. */
export async function getSites() {
  const sites = asArray(await callRefined({ method: 'GET', url: '/site' }, 'Refined\'s sites'));
  return { total: sites.length, sites: sites.map(describeSite) };
}

/** The portal categories you may view. */
export async function getCategories() {
  const categories = asArray(await callRefined({ method: 'GET', url: '/category' }, 'Refined\'s categories'));
  return { total: categories.length, categories: categories.map(describeCategory) };
}

/** Every site you may view, as a tree of categories, service desks, projects and links. */
export async function getPortalTree(): Promise<PortalNode[]> {
  return asArray(await callRefined({ method: 'GET', url: '/structure/full' }, 'Refined\'s structure')).map(describeNode);
}

const sameText = (left: string | undefined, right: string) => left?.toLowerCase() === right.toLowerCase();

/** One site's tree, chosen by key or name, or every site's. */
export async function getSiteStructure(site?: string) {
  const sites = await getPortalTree();
  if (!site) return { sites };
  const chosen = sites.filter((node) => sameText(node.key, site) || sameText(node.name, site));
  if (!chosen.length) {
    const known = sites.map((node) => `${node.name} (${node.key})`).join(', ') || 'none';
    throw new Error(`No site "${site}" that you may view. Your sites: ${known}.`);
  }
  return { sites: chosen };
}
