import { ContentResourceService } from '../../confluence-client/services/ContentResourceService.js';
import { SearchService } from '../../confluence-client/services/SearchService.js';
import { escapeSearchTextForCql } from '../../confluence-service.js';
import { asArray, asRecord } from '../../tools/context.js';
import { defined, scalar } from '../shape.js';
import { readWorkbook, type ContainerType } from './client.js';
import { findPageSpreadsheets, SPREADSHEET_MACRO, type PageSpreadsheet } from './page-spreadsheets.js';
import { readSheet, type SheetRequest } from './workbook.js';

/*
 * So that the tools never show more than Confluence shows the caller, a page is read first through Confluence's own
 * content API as the caller, and only the files its own macros name are read. When a macro keeps its file on another
 * page, that page is read the same way, must be a current page or blog post the caller may see, and is otherwise left
 * unnamed. The app is told the page's type as Confluence gives it, and never asked for a template's spreadsheet.
 */

const CONTAINER_TYPES = new Set(['page', 'blogpost']);
const MAX_CONTAINERS = 20;

interface Content {
  id: string;
  type: ContainerType;
  title?: string;
  space?: string;
  storage: string;
}

type Container = { content: Content } | { unreadable: string };

async function readContent(id: string, expand: string, subject: string): Promise<Content> {
  let content: Record<string, unknown>;
  try {
    content = asRecord(await ContentResourceService.getContentById(id, expand));
  } catch (error) {
    if (asRecord(error).status === 404) throw new Error(`${subject} was not found (404), or you may not see it.`);
    throw error;
  }
  const type = String(content.type ?? '');
  if (!CONTAINER_TYPES.has(type)) throw new Error(`${subject} is not a page or blog post.`);
  const storage = scalar(asRecord(asRecord(content.body).storage).value);
  return {
    id: String(content.id ?? id), type: type as ContainerType, title: scalar(content.title)?.toString(),
    space: scalar(asRecord(content.space).key)?.toString(), storage: typeof storage === 'string' ? storage : '',
  };
}

const readPage = (pageId: string) => readContent(pageId, 'body.storage,space', `Page ${pageId}`);

async function readContainer(containerId: string): Promise<Container> {
  try {
    return { content: await readContent(containerId, 'space', 'The page its file is kept on') };
  } catch (error) {
    return { unreadable: error instanceof Error ? error.message : String(error) };
  }
}

/** The page each spreadsheet's file is kept on, read once each, or why it can't be read. */
function containersOf(placed: PageSpreadsheet[], page: Content): Promise<Container[]> {
  const reads = new Map<string, Promise<Container>>();
  return Promise.all(placed.map(({ containerId, unreadable }) => {
    if (unreadable || !containerId) return { unreadable: unreadable ?? 'Its macro names no page it is kept on.' };
    if (containerId === page.id) return { content: page };
    if (!reads.has(containerId) && reads.size >= MAX_CONTAINERS) {
      return { unreadable: 'Its file is kept on another page, which was not checked; read it on its own.' };
    }
    if (!reads.has(containerId)) reads.set(containerId, readContainer(containerId));
    return reads.get(containerId) as Promise<Container>;
  }));
}

const keptOn = (container: Container, page: Content) => ('content' in container && container.content.id !== page.id
  ? defined({ pageId: container.content.id, title: container.content.title, space: container.content.space })
  : undefined);

const describe = (spreadsheet: PageSpreadsheet, container: Container, page: Content) => defined({
  spreadsheet: spreadsheet.spreadsheet,
  document: spreadsheet.document,
  display: spreadsheet.display,
  shownSheetIds: spreadsheet.shownSheetIds,
  keptOn: keptOn(container, page),
  unreadable: 'unreadable' in container ? container.unreadable : undefined,
});

/** The spreadsheets a page shows, where each is kept, and which the tools can't read. */
export async function listPageSpreadsheets(pageId: string) {
  const page = await readPage(pageId);
  const placed = findPageSpreadsheets(page.storage, page.id);
  const containers = await containersOf(placed, page);
  return defined({
    pageId: page.id, title: page.title, type: page.type, space: page.space,
    spreadsheets: placed.map((spreadsheet, index) => describe(spreadsheet, containers[index], page)),
  });
}

function pick(placed: PageSpreadsheet[], spreadsheet: number, pageId: string): PageSpreadsheet {
  if (!placed.length) throw new Error(`Page ${pageId} shows no Elements spreadsheet.`);
  const found = placed[spreadsheet - 1];
  if (!found) throw new Error(`Page ${pageId} shows ${placed.length} spreadsheet(s), not ${spreadsheet}.`);
  return found;
}

export type SpreadsheetRequest = SheetRequest & { spreadsheet?: number };

/** One sheet of a spreadsheet a page shows, a page of rows at a time. */
export async function getSpreadsheet(pageId: string, request: SpreadsheetRequest) {
  const page = await readPage(pageId);
  const placed = pick(findPageSpreadsheets(page.storage, page.id), request.spreadsheet ?? 1, page.id);
  const subject = `Spreadsheet ${placed.spreadsheet} on page ${page.id}`;
  const [container] = await containersOf([placed], page);
  if ('unreadable' in container || !placed.document) {
    throw new Error(`${subject} can't be read. ${'unreadable' in container ? container.unreadable : ''}`.trim());
  }
  const { content } = container;
  const answer = asRecord(await readWorkbook(content.id, content.type, placed.document, subject));
  return defined({
    pageId: page.id, title: page.title, spreadsheet: placed.spreadsheet, keptOn: keptOn(container, page),
    ...await readSheet(answer, placed.shownSheetIds, request),
  });
}

export interface PageSearch {
  spaceKey?: string;
  title?: string;
  limit?: number;
  start?: number;
}

/** CQL for the pages and blog posts that show a spreadsheet, newest change first. */
export function spreadsheetCql({ spaceKey, title }: PageSearch): string {
  const conditions = [`macro = "${SPREADSHEET_MACRO}"`, 'type in (page, blogpost)'];
  if (spaceKey) conditions.push(`space = "${escapeSearchTextForCql(spaceKey)}"`);
  if (title) conditions.push(`title ~ "${escapeSearchTextForCql(title)}"`);
  return `${conditions.join(' AND ')} order by lastmodified desc`;
}

/** The pages and blog posts the caller may see that show a spreadsheet, found by Confluence's search. */
export async function findPages(search: PageSearch, pageSize: number) {
  const cql = spreadsheetCql(search);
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
