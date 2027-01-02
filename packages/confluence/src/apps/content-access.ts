import { SearchService } from '../confluence-client/services/SearchService.js';
import { escapeSearchTextForCql } from '../confluence-service.js';
import { asArray, asRecord } from '../tools/context.js';
import { scalar } from './shape.js';

/*
 * Apps that keep things about many pages often answer them all to anyone who may see the space, whatever a page's
 * own restrictions say. The tools ask Confluence's search, as the caller, for the content by id, a chunk at a time:
 * it finds only what the caller may see. Content the index hasn't caught up with yet is not found either.
 */
const CONTENT_ID = /^\d{1,19}$/;
const CHUNK = 50;
const MAX_TITLES_CQL = 1500;

/** A piece of content the caller may see, as Confluence's search names it. */
export interface ContentShown {
  id: string;
  type?: string;
  title?: string;
  space?: string;
}

async function searchShown(cql: string, limit: number): Promise<ContentShown[]> {
  const found = asRecord(await SearchService.search1(
    undefined, 'content.space', undefined, String(limit), '0', 'none', cql,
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

const chunkShown = (ids: string[]) => searchShown(`id in (${ids.join(',')})`, ids.length);

/** The content among these ids that Confluence shows the caller, by id; an id that isn't one is never shown. */
export async function contentShown(ids: Iterable<string>): Promise<Map<string, ContentShown>> {
  const wanted = [...new Set([...ids].filter((id) => CONTENT_ID.test(id)))];
  const chunks = Array.from({ length: Math.ceil(wanted.length / CHUNK) },
    (_, index) => wanted.slice(index * CHUNK, (index + 1) * CHUNK));
  const shown = (await Promise.all(chunks.map(chunkShown))).flat();
  return new Map(shown.filter((content) => wanted.includes(content.id)).map((content) => [content.id, content]));
}

/** Quoted titles in groups whose CQL stays short enough for a request line. */
function titleGroups(titles: string[]): string[][] {
  const groups: string[][] = [];
  let length = MAX_TITLES_CQL;
  for (const quoted of titles.map((title) => `"${escapeSearchTextForCql(title)}"`)) {
    if (length + quoted.length > MAX_TITLES_CQL || groups[groups.length - 1].length >= CHUNK) {
      groups.push([]);
      length = 0;
    }
    groups[groups.length - 1].push(quoted);
    length += quoted.length + 2;
  }
  return groups;
}

/**
 * The pages and blog posts of one space with these titles that Confluence shows the caller, for apps that name content
 * by title only. A title is matched exactly, ignoring case, as Confluence keeps titles unique in a space that way.
 */
export async function titlesShown(spaceKey: string, titles: Iterable<string>): Promise<ContentShown[]> {
  const wanted = [...new Set([...titles].filter((title) => title.trim() !== ''))];
  const lower = new Set(wanted.map((title) => title.toLowerCase()));
  const space = `space = "${escapeSearchTextForCql(spaceKey)}" AND type in (page, blogpost)`;
  const found = await Promise.all(titleGroups(wanted).map((group) =>
    searchShown(`${space} AND title in (${group.join(', ')})`, group.length * 2)));
  return found.flat().filter((content) => content.space?.toLowerCase() === spaceKey.toLowerCase()
    && lower.has(content.title?.toLowerCase() ?? ''));
}
