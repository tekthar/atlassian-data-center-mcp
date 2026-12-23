import type { Page } from '../page-content.js';
import { macrosWithBodies, placedMacros, type MacroWithBody, type PlacedMacro } from '../page-macros.js';
import { defined, text } from '../shape.js';
import { endpointsOf } from './endpoints.js';
import { hostOf, infoOf, parseSpec, type Json } from './spec.js';

/*
 * A page shows a description with an `open-api` macro: written into the macro's body, or fetched by the reader's
 * browser from the URL in its `url` parameter, which then takes the place of the body. The tools read only the
 * descriptions in a page's own macros, by their place on the page, and never fetch a URL: they give its host at most,
 * since the URL may carry a token, and the browser may reach hosts this server can't, or shouldn't. The user name,
 * password and tokens a macro keeps to fetch its URL are never read.
 */
export const OPEN_API_MACRO = 'open-api';
const MAX_SPECS = 50;

export interface PageSpec {
  /** Its place among the page's descriptions, from 1. */
  spec: number;
  macro: MacroWithBody;
}

/** The page's `open-api` macros, in page order. */
export const pageSpecs = (page: Page): PageSpec[] =>
  macrosWithBodies(page.storage, new Set([OPEN_API_MACRO])).map((macro, index) => ({ spec: index + 1, macro }));

/** Where the macro takes its description from: its URL's host, or the page itself. */
function sourceOf(macro: MacroWithBody) {
  const url = macro.params.get('url')?.trim();
  if (!url) return { source: 'page' as const };
  const host = hostOf(url);
  return defined({ source: 'url' as const, host, onThisSite: host ? undefined : true });
}

/** The description a macro shows, or why the tools can't read it. */
export function specOf(macro: MacroWithBody): { spec?: Json; unreadable?: string } {
  const source = sourceOf(macro);
  if (source.source === 'url') {
    const where = source.host ? `from ${source.host}` : 'from this site';
    return { unreadable: `It is fetched by the reader's browser ${where}, which these tools don't do.` };
  }
  return parseSpec(macro.body);
}

/** A description as the list of a page's descriptions gives it. */
export function specEntry({ spec, macro }: PageSpec) {
  const read = specOf(macro);
  const info = read.spec ? infoOf(read.spec, 300) : {};
  return defined({
    spec, ...sourceOf(macro), filter: text(macro.params.get('filter'), 200), ...info,
    operations: read.spec ? endpointsOf(read.spec).length : undefined, unreadable: read.unreadable,
  });
}

/** The page's descriptions, at most the first 50, and how many more it has. */
export function listedSpecs(page: Page) {
  const specs = pageSpecs(page);
  return { specs: specs.slice(0, MAX_SPECS).map(specEntry), notListed: Math.max(specs.length - MAX_SPECS, 0) };
}

const noSuchSpec = (page: Page, spec: number, count: number) =>
  new Error(`Page ${page.id} has no OpenAPI description ${spec}. ${count ? `It has ${count}.` : 'It shows none.'}`);

/** The description at this place on the page, refusing one the page doesn't have or the tools can't read. */
export function requireSpec(page: Page, spec: number): Json {
  const specs = pageSpecs(page);
  const found = specs.find((entry) => entry.spec === spec);
  if (!found) throw noSuchSpec(page, spec, specs.length);
  const read = specOf(found.macro);
  if (!read.spec) {
    throw new Error(`Description ${spec} on page ${page.id} can't be read here. ${read.unreadable ?? ''}`.trim());
  }
  return read.spec;
}

/** The `open-api` macro at this place on the page, numbered as the read tools number them, with where its body sits. */
export function placedSpec(page: Page, spec: number): PlacedMacro {
  const macros = placedMacros(page.storage, new Set([OPEN_API_MACRO]));
  const found = macros[spec - 1];
  if (!found) throw noSuchSpec(page, spec, macros.length);
  return found;
}
