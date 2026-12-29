import { SearchService } from '../confluence-client/services/SearchService.js';
import { escapeSearchTextForCql } from '../confluence-service.js';
import { asArray, asRecord } from '../tools/context.js';
import { defined, scalar } from './shape.js';

/* The pages and blog posts that hold an app's macro are found by Confluence's own search, as the caller. */

export interface PageSearch {
  spaceKey?: string;
  title?: string;
  limit?: number;
  start?: number;
}

/** The CQL condition for content that holds the macro, or one of the macros. */
function macroCondition(macro: string | readonly string[]): string {
  const names = (typeof macro === 'string' ? [macro] : macro).map((name) => `"${escapeSearchTextForCql(name)}"`);
  return names.length === 1 ? `macro = ${names[0]}` : `macro in (${names.join(', ')})`;
}

/** CQL for the pages and blog posts that hold the macro, or one of the macros, newest change first. */
export function macroPagesCql(macro: string | readonly string[], { spaceKey, title }: PageSearch): string {
  const conditions = [macroCondition(macro), 'type in (page, blogpost)'];
  if (spaceKey) conditions.push(`space = "${escapeSearchTextForCql(spaceKey)}"`);
  if (title) conditions.push(`title ~ "${escapeSearchTextForCql(title)}"`);
  return `${conditions.join(' AND ')} order by lastmodified desc`;
}

/** The pages and blog posts the caller may see that hold the macro, or one of them, found by Confluence's search. */
export async function findMacroPages(macro: string | readonly string[], search: PageSearch, pageSize: number) {
  const cql = macroPagesCql(macro, search);
  const start = search.start ?? 0;
  const limit = String(search.limit ?? pageSize);
  const found = asRecord(
    await SearchService.search1(undefined, 'content.space', undefined, limit, String(start), 'none', cql),
  );
  const pages = asArray(found.results).map(asRecord).map((result) => {
    const content = asRecord(result.content);
    return defined({
      pageId: scalar(content.id), type: scalar(content.type), title: scalar(content.title ?? result.title),
      space: scalar(asRecord(content.space).key), lastModified: scalar(result.lastModified),
    });
  });
  return defined({ cql, start, total: scalar(found.totalSize), pages });
}
