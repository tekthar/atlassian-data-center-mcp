import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { ConfluenceToolContext } from '../../tools/context.js';
import { findPages, getSpreadsheet, listPageSpreadsheets } from './operations.js';
import { elementsSpreadsheetToolSchemas as schemas } from './schemas.js';

export function registerElementsSpreadsheetReadTools(tools: PolicyRegistrar, context: ConfluenceToolContext): void {
  tools.registerTool('elementsspreadsheet_findPages', {
    description: `Find the pages and blog posts in the ${context.instanceType} that show an Elements Spreadsheet spreadsheet, newest change first, optionally in one space or by title. Only pages you may see are found.`,
    inputSchema: z.object(schemas.findPages),
  }, async (search) =>
    respond(() => findPages(search, context.getPageSize()), 'Error finding pages with Elements spreadsheets'));

  tools.registerTool('elementsspreadsheet_listPageSpreadsheets', {
    description: `List the Elements Spreadsheet spreadsheets a page or blog post in the ${context.instanceType} shows, in page order: the file each is kept in, whether it is kept on another page, which sheets the page shows, and why one can't be read. Needs permission to see the page.`,
    inputSchema: z.object(schemas.listPageSpreadsheets),
  }, async ({ pageId }) =>
    respond(() => listPageSpreadsheets(pageId), 'Error listing the page\'s Elements spreadsheets'));

  tools.registerTool('elementsspreadsheet_getSpreadsheet', {
    description: `Read one sheet of an Elements Spreadsheet spreadsheet shown on a page or blog post in the ${context.instanceType}, a page of rows at a time: the rows as the page shows them, with formulas worked out as of the last save, or the stored cells by reference with formulas as written. Also lists the workbook's sheets and counts the sheet's comments. Mentions are given as display names. Needs permission to see the page, and the page the spreadsheet is kept on.`,
    inputSchema: z.object(schemas.getSpreadsheet),
  }, async ({ pageId, ...request }) =>
    respond(() => getSpreadsheet(pageId, request), 'Error reading the Elements spreadsheet'));
}
