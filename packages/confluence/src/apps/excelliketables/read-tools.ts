import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { ConfluenceToolContext } from '../../tools/context.js';
import { findMacroPages } from '../macro-pages.js';
import { getTable, listPageTables } from './operations.js';
import { TABLE_MACROS } from './page-tables.js';
import { excelLikeTablesToolSchemas as schemas } from './schemas.js';

export function registerExcelLikeTablesReadTools(tools: PolicyRegistrar, context: ConfluenceToolContext): void {
  tools.registerTool('excelliketables_findPages', {
    description: `Find the pages and blog posts in the ${context.instanceType} that show an Excel-like Tables table, or a read-only copy of one, newest change first, optionally in one space or by title. Only pages you may see are found. List a page's tables with excelliketables_listPageTables.`,
    inputSchema: z.object(schemas.findPages),
  }, async (search) => respond(() => findMacroPages(TABLE_MACROS, search, context.getPageSize()),
    'Error finding pages with Excel-like tables'));

  tools.registerTool('excelliketables_listPageTables', {
    description: `List the Excel-like Tables tables a page or blog post in the ${context.instanceType} shows, in page order: each table's title, whether it is a read-only copy, and its saved file's version and size and when and by whom it was last saved, by display name, or why it can't be read. Needs permission to see the page.`,
    inputSchema: z.object(schemas.listPageTables),
  }, async ({ pageId }) =>
    respond(() => listPageTables(pageId), 'Error listing the page\'s Excel-like tables'));

  tools.registerTool('excelliketables_getTable', {
    description: `Read one sheet of an Excel-like Tables table shown on a page or blog post in the ${context.instanceType}, as of its last save, a page of rows at a time: the cells that hold something, by reference such as B3, with formulas as written beside the values they last worked out to, links, merged ranges, and hidden rows and columns. Also lists the table's sheets with their sizes and counts the sheet's comments. Dates are given as ISO dates. Needs permission to see the page.`,
    inputSchema: z.object(schemas.getTable),
  }, async ({ pageId, ...request }) =>
    respond(() => getTable(pageId, request), 'Error reading the Excel-like table'));
}
