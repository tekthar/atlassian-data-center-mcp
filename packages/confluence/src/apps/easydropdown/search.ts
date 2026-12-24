import { SearchService } from '../../confluence-client/services/SearchService.js';
import { escapeSearchTextForCql } from '../../confluence-service.js';
import { asArray, asRecord } from '../../tools/context.js';
import { defined, scalar } from '../shape.js';

/*
 * Pages are found by Confluence's own search, as the caller, through the CQL fields the app adds: `EdmDropdown` for
 * an option chosen in a dropdown menu and `EdmStatus` for a status menu's option, each matched by its exact name. The
 * app indexes the menus of pages only, not blog posts, and reads " and " or "&&" in a name as joining names that must
 * all be chosen.
 */
export interface PageSearch {
  dropdownOption?: string;
  statusOption?: string;
  spaceKey?: string;
  limit?: number;
  start?: number;
}

/** CQL for the pages with the options asked for, newest change first. */
export function optionCql({ dropdownOption, statusOption, spaceKey }: PageSearch): string {
  if (!dropdownOption && !statusOption) throw new Error('Name a dropdown option, a status option, or both.');
  const conditions = ['type = page'];
  if (dropdownOption) conditions.push(`EdmDropdown = "${escapeSearchTextForCql(dropdownOption)}"`);
  if (statusOption) conditions.push(`EdmStatus = "${escapeSearchTextForCql(statusOption)}"`);
  if (spaceKey) conditions.push(`space = "${escapeSearchTextForCql(spaceKey)}"`);
  return `${conditions.join(' AND ')} order by lastmodified desc`;
}

export async function findPages(search: PageSearch, pageSize: number) {
  const cql = optionCql(search);
  const start = search.start ?? 0;
  const found = asRecord(await SearchService.search1(
    undefined, 'content.space', undefined, String(search.limit ?? pageSize), String(start), 'none', cql,
  ));
  const pages = asArray(found.results).map(asRecord).map((result) => {
    const content = asRecord(result.content);
    return defined({
      pageId: scalar(content.id), title: scalar(content.title ?? result.title),
      space: scalar(asRecord(content.space).key), lastModified: scalar(result.lastModified),
    });
  });
  return defined({ cql, start, total: scalar(found.totalSize), pages });
}
