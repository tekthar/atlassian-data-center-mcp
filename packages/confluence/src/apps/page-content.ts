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

/** The page or blog post, as Confluence shows it to the caller, with its storage format. */
export async function readPage(pageId: string): Promise<Page> {
  let content: Record<string, unknown>;
  try {
    content = asRecord(await ContentResourceService.getContentById(pageId, 'body.storage,space'));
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

/** The page as the tools name it. */
export const pageOf = (page: Page) => ({ pageId: page.id, title: page.title, type: page.type, space: page.space });
