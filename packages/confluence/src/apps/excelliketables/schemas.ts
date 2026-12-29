import { z } from 'zod';

const pageId = z.string().regex(/^\d{1,19}$/, 'Expected a page id such as 98765');

export const excelLikeTablesToolSchemas = {
  findPages: {
    spaceKey: z.string().regex(/^~?[A-Za-z0-9_-]{1,255}$/, 'Expected a space key such as DOCS').optional()
      .describe('Only pages in this space, e.g. "DOCS"'),
    title: z.string().min(1).max(255).optional().describe('Text in the page\'s title'),
    limit: z.number().int().min(1).max(100).optional().describe('Most pages to return (default: the server page size)'),
    start: z.number().int().min(0).optional().describe('How many pages to skip, for the next page of results'),
  },
  listPageTables: {
    pageId: pageId.describe('The page or blog post whose tables to list'),
  },
  getTable: {
    pageId: pageId.describe('The page or blog post that shows the table'),
    table: z.number().int().min(1).max(1000).optional()
      .describe('Which of the page\'s tables, from 1 in page order (default: 1), as excelliketables_listPageTables '
        + 'numbers them'),
    sheet: z.string().min(1).max(255).optional()
      .describe('The sheet\'s name (default: the sheet the table opens at)'),
    startRow: z.number().int().min(1).max(10_000_000).optional()
      .describe('The first row to return, from 1 (default: 1)'),
    maxRows: z.number().int().min(1).max(200).optional().describe('Most rows to return (default: 50)'),
  },
};
