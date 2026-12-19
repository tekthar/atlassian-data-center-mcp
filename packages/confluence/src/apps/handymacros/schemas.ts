import { z } from 'zod';

const pageId = z.string().regex(/^\d{1,19}$/, 'Expected a page id such as 98765');
const spaceKey = z.string().regex(/^~?[A-Za-z0-9_-]{1,255}$/, 'Expected a space key such as DOCS');
const statusName = z.string().trim().min(1).max(255);

export const handyMacrosToolSchemas = {
  findPages: {
    pageStatus: statusName.optional().describe('Pages whose page status contains this text, e.g. "Approved"'),
    status: statusName.optional()
      .describe('Pages with a Handy Status macro whose value contains this text, e.g. "In progress"'),
    spaceKey: spaceKey.optional().describe('Only pages in this space, e.g. "DOCS"'),
    limit: z.number().int().min(1).max(100).optional().describe('Most pages to return (default: the server page size)'),
    start: z.number().int().min(0).optional().describe('How many pages to skip, for the next page of results'),
  },
  getPageStatuses: {
    pageId: pageId.describe('The page or blog post whose statuses to read'),
  },
  getStatusHistory: {
    pageId: pageId.describe('The page or blog post'),
    macroId: z.number().int().min(1).optional()
      .describe('A Handy Status macro on the page, by the macroId handymacros_getPageStatuses gives '
        + '(default: the page status)'),
  },
  listStatusSets: {
    spaceKey: spaceKey.optional().describe('Also list the sets kept for this space, e.g. "DOCS"'),
  },
};
