import { elementText, unwrapCdata, xmlTags } from '@mcp-dc/common';

/*
 * Apps place their content on a page with macros in its storage format. The storage format is read with the
 * common one-pass tag scanner, since page bodies are written by other people.
 */

export interface StructuredMacro {
  name: string;
  params: Map<string, string>;
}

/** A macro with the text of its plain-text body, when it has one. */
export interface MacroWithBody extends StructuredMacro {
  body?: string;
}

/** Where a macro's plain-text body sits in the storage format, between its tags, so the body alone can be replaced. */
export interface Span {
  start: number;
  end: number;
}

/** A macro with where its closing tag starts and where its plain-text body's text sits, when it has one. */
export interface PlacedMacro extends MacroWithBody {
  closeAt: number;
  bodyAt?: Span;
}

type Open = MacroWithBody & { order: number; bodyAt?: Span };

/** The page's macros with one of these names, with their parameters, bodies and places, in the page's order. */
export function placedMacros(storage: string, names: Set<string>): PlacedMacro[] {
  const found: Array<Open & { closeAt: number }> = [];
  const open: Open[] = [];
  let parameter: { name: string; start: number } | undefined;
  let body: number | undefined;
  for (const tag of xmlTags(storage)) {
    const innermost = open[open.length - 1];
    if (tag.name === 'ac:structured-macro' && !tag.selfClosing) {
      if (!tag.closing) open.push({ name: tag.attributes['ac:name'] ?? '', order: tag.start, params: new Map() });
      const closed = tag.closing ? open.pop() : undefined;
      if (closed && names.has(closed.name)) found.push({ ...closed, closeAt: tag.start });
    } else if (tag.name === 'ac:parameter' && !tag.selfClosing) {
      if (!tag.closing) parameter = { name: tag.attributes['ac:name'] ?? '', start: tag.end };
      else if (parameter && innermost) {
        innermost.params.set(parameter.name, unwrapCdata(storage.slice(parameter.start, tag.start)));
      }
      if (tag.closing) parameter = undefined;
    } else if (tag.name === 'ac:plain-text-body' && !tag.selfClosing) {
      if (tag.closing && body !== undefined && innermost) {
        innermost.body = elementText(storage.slice(body, tag.start));
        innermost.bodyAt = { start: body, end: tag.start };
      }
      body = tag.closing ? undefined : tag.end;
    }
  }
  return found.sort((a, b) => a.order - b.order).map(({ order: _order, ...macro }) => macro);
}

/** The page's macros with one of these names, with their parameters and plain-text bodies, in the page's order. */
export const macrosWithBodies = (storage: string, names: Set<string>): MacroWithBody[] =>
  placedMacros(storage, names)
    .map(({ name, params, body: text }) => (text === undefined ? { name, params } : { name, params, body: text }));

/** The page's macros with one of these names, with their parameters, in the order the page places them. */
export const structuredMacros = (storage: string, names: Set<string>): StructuredMacro[] =>
  macrosWithBodies(storage, names).map(({ name, params }) => ({ name, params }));
