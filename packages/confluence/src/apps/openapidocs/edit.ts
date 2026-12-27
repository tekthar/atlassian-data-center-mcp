import { ContentResourceService } from '../../confluence-client/services/ContentResourceService.js';
import { asRecord } from '../../tools/context.js';
import { pageOf, readPageToEdit, type EditablePage } from '../page-content.js';
import type { PlacedMacro } from '../page-macros.js';
import { defined } from '../shape.js';
import { endpointsOf } from './endpoints.js';
import { placedSpec } from './page.js';
import { infoOf, parseSpec, type Json } from './spec.js';

/*
 * A description is replaced in the page's storage format and saved as the page's next version through Confluence's
 * content API as the caller, so Confluence decides who may edit the page. Only the text of the one macro's plain-text
 * body changes: every other byte of the page stays as it was, the macro's own parameters included, among them the
 * user name, password and tokens it may keep to fetch a URL, which are neither read nor changed. No URL is fetched,
 * and a macro that shows a URL, not its body, is refused. The new description must read as the read tools read one.
 */
const NOT_IN_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/;
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

export interface UpdateSpecArgs {
  pageId: string;
  spec: number;
  description: string;
  pageVersion?: number;
  versionMessage?: string;
}

/** The text as a CDATA section, split wherever it holds `]]>`, which would end the section early. */
export const asCdata = (text: string) => `<![CDATA[${text.split(']]>').join(']]]]><![CDATA[>')}]]>`;

/** The new description, once it reads as the read tools read one and a page can keep it. */
function checkedDescription(description: string): Json {
  if (NOT_IN_XML.test(description) || LONE_SURROGATE.test(description)) {
    throw new Error('The new description holds characters a Confluence page can\'t keep, such as control characters.');
  }
  const { spec, unreadable } = parseSpec(description);
  if (!spec) throw new Error(`The new description can't be saved. ${unreadable ?? ''}`.trim());
  return spec;
}

/** The storage format with only this macro's plain-text body replaced, or one added just before its closing tag. */
export function withBody(storage: string, macro: PlacedMacro, description: string): string {
  const { bodyAt } = macro;
  if (bodyAt) return storage.slice(0, bodyAt.start) + asCdata(description) + storage.slice(bodyAt.end);
  const body = `<ac:plain-text-body>${asCdata(description)}</ac:plain-text-body>`;
  return storage.slice(0, macro.closeAt) + body + storage.slice(macro.closeAt);
}

/** The macro at this place, refusing one that shows a URL instead of its body. */
function editableMacro(page: EditablePage, spec: number): PlacedMacro {
  const macro = placedSpec(page, spec);
  if (macro.params.get('url')?.trim()) {
    throw new Error(`Description ${spec} on page ${page.id} is fetched by the reader's browser from a URL the macro `
      + 'names, so a description in its body wouldn\'t be shown. Change it where the URL points, or remove the URL '
      + 'from the macro in Confluence\'s editor first.');
  }
  return macro;
}

/** A refusal Confluence gave for the update, explained. */
function explained(error: unknown, pageId: string): unknown {
  const status = asRecord(error).status;
  if (status === 409) {
    return new Error(`Page ${pageId} changed since it was read (409). Read it again, then replace the description.`);
  }
  if (status === 403) return new Error(`You may not edit page ${pageId} (403), so its description wasn't replaced.`);
  return error;
}

/** Saves the new storage format as the page's next version, keeping its title, type, space and status. */
async function save(page: EditablePage, storage: string, message?: string): Promise<Record<string, unknown>> {
  if (!page.title || !page.space) throw new Error(`Confluence gave no title or space for page ${page.id}.`);
  const content = defined({
    id: page.id, type: page.type, title: page.title, space: { key: page.space }, status: page.status,
    body: { storage: { value: storage, representation: 'storage' } },
    version: defined({ number: page.version + 1, message }),
  });
  try {
    return asRecord(await ContentResourceService.update2(page.id, content));
  } catch (error) {
    throw explained(error, page.id);
  }
}

/** Replaces the description an `open-api` macro holds, by its place on the page, saving the page's next version. */
export async function updateSpec(args: UpdateSpecArgs) {
  const spec = checkedDescription(args.description);
  const page = await readPageToEdit(args.pageId);
  if (args.pageVersion !== undefined && args.pageVersion !== page.version) {
    throw new Error(`Page ${page.id} is at version ${page.version}, not ${args.pageVersion}: it changed since you `
      + 'read it. Read it again before replacing the description.');
  }
  const macro = editableMacro(page, args.spec);
  const saved = await save(page, withBody(page.storage, macro, args.description), args.versionMessage);
  const version = asRecord(saved.version).number;
  return defined({
    ...pageOf(page), pageVersion: typeof version === 'number' ? version : page.version + 1, spec: args.spec,
    specSummary: { ...infoOf(spec, 300), operations: endpointsOf(spec).length },
  });
}
