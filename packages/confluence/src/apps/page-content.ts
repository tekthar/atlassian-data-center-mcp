import { ContentResourceService } from '../confluence-client/services/ContentResourceService.js';
import { asRecord } from '../tools/context.js';
import { scalar } from './shape.js';

/*
 * Apps that keep what they show in a page's macros are read from the page itself. The page is read through
 * Confluence's content API as the caller, which answers 404 for one they may not see, so nothing on a page they may
 * not see is read.
 */
const CONTAINER_TYPES = new Set(['page', 'blogpost']);

export interface Page {
  id: string;
  type: string;
  title?: string;
  space?: string;
  storage: string;
}

/** The content as Confluence shows it to the caller, with these expansions; a 404 says it may be hidden. */
async function readContent(pageId: string, expand: string): Promise<Record<string, unknown>> {
  let content: Record<string, unknown>;
  try {
    content = asRecord(await ContentResourceService.getContentById(pageId, expand));
  } catch (error) {
    if (asRecord(error).status === 404) throw new Error(`Page ${pageId} was not found (404), or you may not see it.`);
    throw error;
  }
  if (!CONTAINER_TYPES.has(String(content.type ?? ''))) throw new Error(`Page ${pageId} is not a page or blog post.`);
  return content;
}

function pageFrom(content: Record<string, unknown>, pageId: string): Page {
  const storage = scalar(asRecord(asRecord(content.body).storage).value);
  return {
    id: String(content.id ?? pageId), type: String(content.type), title: scalar(content.title)?.toString(),
    space: scalar(asRecord(content.space).key)?.toString(), storage: typeof storage === 'string' ? storage : '',
  };
}

/** The page or blog post, as Confluence shows it to the caller, with its storage format. */
export const readPage = async (pageId: string): Promise<Page> =>
  pageFrom(await readContent(pageId, 'body.storage,space'), pageId);

/** A page as it is about to be changed: its storage format, its current version number and its status. */
export interface EditablePage extends Page {
  version: number;
  status?: string;
}

/** The page or blog post with its current version, to change it, as Confluence shows it to the caller. */
export async function readPageToEdit(pageId: string): Promise<EditablePage> {
  const content = await readContent(pageId, 'body.storage,space,version');
  const version = asRecord(content.version).number;
  if (typeof version !== 'number' || !Number.isInteger(version)) {
    throw new Error(`Confluence gave no version number for page ${pageId}, so it can't be changed safely.`);
  }
  return { ...pageFrom(content, pageId), version, status: scalar(content.status)?.toString() };
}

/** The page as the tools name it. */
export const pageOf = (page: Page) => ({ pageId: page.id, title: page.title, type: page.type, space: page.space });
