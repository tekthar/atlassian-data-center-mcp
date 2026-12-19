import { z } from 'zod';

const pageId = z.string().regex(/^\d+$/, 'Expected a page id such as 98765');

export const elementsSpreadsheetToolSchemas = {
  findPages: {
    spaceKey: z.string().regex(/^~?[A-Za-z0-9_-]+$/, 'Expected a space key such as DOCS').optional()
      .describe('Only pages in this space, e.g. "DOCS"'),
    title: z.string().min(1).optional().describe('Text in the page\'s title'),
    limit: z.number().int().min(1).max(100).optional().describe('Most pages to return (default: the server page size)'),
    start: z.number().int().min(0).optional().describe('How many pages to skip, for the next page of results'),
  },
  listPageSpreadsheets: {
    pageId: pageId.describe('The page or blog post whose spreadsheets to list'),
  },
  getSpreadsheet: {
    pageId: pageId.describe('The page or blog post that shows the spreadsheet'),
    spreadsheet: z.number().int().min(1).optional()
      .describe('Which of the page\'s spreadsheets, from 1 in page order (default: 1), as elementsspreadsheet_listPageSpreadsheets numbers them'),
    sheet: z.string().min(1).optional()
      .describe('The sheet\'s name or id (default: the first sheet the page shows)'),
    view: z.enum(['displayed', 'cells']).optional()
      .describe('displayed (default): the rows as the page shows them, formulas worked out, as of the last save. cells: the stored cells by reference such as B3, with formulas as {formula}'),
    startRow: z.number().int().min(1).optional().describe('The first row to return, from 1 (default: 1)'),
    maxRows: z.number().int().min(1).max(200).optional().describe('Most rows to return (default: 50)'),
  },
};
