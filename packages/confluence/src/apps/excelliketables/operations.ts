import { readPage, pageOf, type Page } from '../page-content.js';
import { defined } from '../shape.js';
import { findPageTables, type PageTable } from './page-tables.js';
import { findTableFile, findTableTitle, readWorkbook, type TableFile } from './table-files.js';
import { readTableSheet, type SheetRequest } from './workbook.js';

/*
 * So that the tools never show more than Confluence shows the caller, a page is read first through Confluence's content
 * API as the caller, which answers 404 for one they may not see, and only the files its own macros name, on that same
 * page, are read, through Confluence's attachment API and download as the caller. The app's own storage, which holds
 * page templates' tables, isn't read.
 */
const MAX_DESCRIBED = 50;
const NO_FILE = 'It has no file on this page yet, so the page shows an empty table, or one from the template the page '
  + 'was created from, which these tools don\'t read.';

const fileOf = (file: TableFile) => defined({ ...file });

async function describe(pageId: string, table: PageTable) {
  if (!table.name) return defined({ ...table });
  const [title, file] = await Promise.all([findTableTitle(pageId, table.name), findTableFile(pageId, table.name)]);
  return defined({
    table: table.table, name: table.name, title, readOnly: table.readOnly,
    file: file ? fileOf(file) : undefined, unreadable: file ? undefined : NO_FILE,
  });
}

/** The tables a page shows, each with its title and saved file, or why it can't be read. */
export async function listPageTables(pageId: string) {
  const page = await readPage(pageId);
  const tables = findPageTables(page.storage);
  const described = await Promise.all(tables.map((table) => (table.table <= MAX_DESCRIBED
    ? describe(page.id, table)
    : defined({ ...table }))));
  const note = tables.length > MAX_DESCRIBED
    ? `The page shows ${tables.length} tables; only the first ${MAX_DESCRIBED} are given with their titles and files.`
    : undefined;
  return defined({ ...pageOf(page), tables: described, note });
}

function pick(page: Page, wanted: number): PageTable {
  const tables = findPageTables(page.storage);
  if (!tables.length) throw new Error(`Page ${page.id} shows no Excel-like table.`);
  const found = tables[wanted - 1];
  if (!found) throw new Error(`Page ${page.id} shows ${tables.length} Excel-like table(s), not ${wanted}.`);
  return found;
}

export type TableRequest = SheetRequest & { table?: number };

/** One sheet of a table a page shows, as of the table's last save, a page of rows at a time. */
export async function getTable(pageId: string, request: TableRequest) {
  const page = await readPage(pageId);
  const table = pick(page, request.table ?? 1);
  const subject = `Table ${table.table} on page ${page.id}`;
  if (!table.name) throw new Error(`${subject} can't be read. ${table.unreadable ?? ''}`.trim());
  const [title, file] = await Promise.all([findTableTitle(page.id, table.name), findTableFile(page.id, table.name)]);
  if (!file) throw new Error(`${subject} can't be read. ${NO_FILE}`);
  const workbook = await readWorkbook(page.id, table.name, file);
  return defined({
    pageId: page.id, pageTitle: page.title, table: table.table, name: table.name, title, readOnly: table.readOnly,
    file: fileOf(file), ...readTableSheet(workbook, request),
  });
}
