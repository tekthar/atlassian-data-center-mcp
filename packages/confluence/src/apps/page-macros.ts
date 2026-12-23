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

type Open = MacroWithBody & { order: number };

/** The page's macros with one of these names, with their parameters and plain-text bodies, in the page's order. */
export function macrosWithBodies(storage: string, names: Set<string>): MacroWithBody[] {
  const found: Open[] = [];
  const open: Open[] = [];
  let parameter: { name: string; start: number } | undefined;
  let body: number | undefined;
  for (const tag of xmlTags(storage)) {
    const innermost = open[open.length - 1];
    if (tag.name === 'ac:structured-macro' && !tag.selfClosing) {
      if (!tag.closing) open.push({ name: tag.attributes['ac:name'] ?? '', order: tag.start, params: new Map() });
      const closed = tag.closing ? open.pop() : undefined;
      if (closed && names.has(closed.name)) found.push(closed);
    } else if (tag.name === 'ac:parameter' && !tag.selfClosing) {
      if (!tag.closing) parameter = { name: tag.attributes['ac:name'] ?? '', start: tag.end };
      else if (parameter && innermost) {
        innermost.params.set(parameter.name, unwrapCdata(storage.slice(parameter.start, tag.start)));
      }
      if (tag.closing) parameter = undefined;
    } else if (tag.name === 'ac:plain-text-body' && !tag.selfClosing) {
      if (tag.closing && body !== undefined && innermost) innermost.body = elementText(storage.slice(body, tag.start));
      body = tag.closing ? undefined : tag.end;
    }
  }
  return found.sort((a, b) => a.order - b.order)
    .map(({ name, params, body: text }) => (text === undefined ? { name, params } : { name, params, body: text }));
}

/** The page's macros with one of these names, with their parameters, in the order the page places them. */
export const structuredMacros = (storage: string, names: Set<string>): StructuredMacro[] =>
  macrosWithBodies(storage, names).map(({ name, params }) => ({ name, params }));
