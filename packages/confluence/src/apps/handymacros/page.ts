import { ContentResourceService } from '../../confluence-client/services/ContentResourceService.js';
import { asRecord } from '../../tools/context.js';
import { structuredMacros } from '../page-macros.js';
import { scalar } from '../shape.js';

/*
 * A page is read first through Confluence's own content API as the caller, which answers 404 for a page they may not
 * see, so the app is never asked about one. A Handy Status macro names the value the app keeps by `id`; an older,
 * fixed one names its status by `statusId`. Only the macros the page itself holds are read, so an id written into a
 * page or an issue can't lead the tools to another page's statuses.
 */
const CONTAINER_TYPES = new Set(['page', 'blogpost']);
const STATUS_MACRO = 'status-handy';
const FIXED_STATUS_MACRO = 'handy-status-macro';
const POSITIVE_ID = /^[1-9]\d{0,9}$/;

export interface Page {
  id: string;
  type: string;
  title?: string;
  space?: string;
  storage: string;
}

export type PageMacro = { macroId: number } | { statusId: number };

/** The page or blog post, as Confluence shows it to the caller, with its storage format when asked for. */
export async function readPage(pageId: string, withBody: boolean): Promise<Page> {
  let content: Record<string, unknown>;
  try {
    content = asRecord(await ContentResourceService.getContentById(pageId, withBody ? 'body.storage,space' : 'space'));
  } catch (error) {
    if (asRecord(error).status === 404) throw new Error(`Page ${pageId} was not found (404), or you may not see it.`);
    throw error;
  }
  const type = String(content.type ?? '');
  if (!CONTAINER_TYPES.has(type)) throw new Error(`Page ${pageId} is not a page or blog post.`);
  const storage = scalar(asRecord(asRecord(content.body).storage).value);
  return {
    id: String(content.id ?? pageId), type, title: scalar(content.title)?.toString(),
    space: scalar(asRecord(content.space).key)?.toString(), storage: typeof storage === 'string' ? storage : '',
  };
}

const positive = (value: string | undefined) =>
  (value && POSITIVE_ID.test(value.trim()) ? Number(value.trim()) : undefined);

/** The page's Handy Status macros in page order, by the id of the value the app keeps or the fixed status they show. */
export function statusMacros(storage: string): PageMacro[] {
  return structuredMacros(storage, new Set([STATUS_MACRO, FIXED_STATUS_MACRO])).flatMap((found): PageMacro[] => {
    const id = positive(found.params.get(found.name === STATUS_MACRO ? 'id' : 'statusId'));
    if (id === undefined) return [];
    return found.name === STATUS_MACRO ? [{ macroId: id }] : [{ statusId: id }];
  });
}
