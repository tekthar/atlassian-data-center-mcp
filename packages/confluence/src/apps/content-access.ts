import { SearchService } from '../confluence-client/services/SearchService.js';
import { asArray, asRecord } from '../tools/context.js';
import { scalar } from './shape.js';

/*
 * Apps that keep things about many pages often answer them all to anyone who may see the space, whatever a page's
 * own restrictions say. The tools ask Confluence's search, as the caller, for the content by id, a chunk at a time:
 * it finds only what the caller may see. Content the index hasn't caught up with yet is not found either.
 */
const CONTENT_ID = /^\d{1,19}$/;
const CHUNK = 50;

/** A piece of content the caller may see, as Confluence's search names it. */
export interface ContentShown {
  id: string;
  type?: string;
  title?: string;
  space?: string;
}

async function chunkShown(ids: string[]): Promise<ContentShown[]> {
  const found = asRecord(await SearchService.search1(
    undefined, 'content.space', undefined, String(ids.length), '0', 'none', `id in (${ids.join(',')})`,
  ));
  return asArray(found.results).map(asRecord).map((result) => asRecord(result.content)).flatMap((content) => {
    const id = scalar(content.id);
    if (id === undefined) return [];
    return [{
      id: String(id), type: scalar(content.type)?.toString(), title: scalar(content.title)?.toString(),
      space: scalar(asRecord(content.space).key)?.toString(),
    }];
  });
}

/** The content among these ids that Confluence shows the caller, by id; an id that isn't one is never shown. */
export async function contentShown(ids: Iterable<string>): Promise<Map<string, ContentShown>> {
  const wanted = [...new Set([...ids].filter((id) => CONTENT_ID.test(id)))];
  const chunks = Array.from({ length: Math.ceil(wanted.length / CHUNK) },
    (_, index) => wanted.slice(index * CHUNK, (index + 1) * CHUNK));
  const shown = (await Promise.all(chunks.map(chunkShown))).flat();
  return new Map(shown.filter((content) => wanted.includes(content.id)).map((content) => [content.id, content]));
}
