import { z } from 'zod';

const pageId = z.string().regex(/^\d{1,19}$/, 'Expected a page id such as 98765');
const formName = z.string().trim().min(1).max(255)
  .describe('The form\'s name, as confiforms_listPageForms gives it for the page');
const ENTRY_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SORT = /^[A-Za-z_][\w-]{0,99}(?:\s+(?:ASC|DESC))?(?:\s*,\s*[A-Za-z_][\w-]{0,99}(?:\s+(?:ASC|DESC))?){0,4}$/i;

export const confiFormsToolSchemas = {
  findPages: {
    spaceKey: z.string().regex(/^~?[A-Za-z0-9_-]{1,255}$/, 'Expected a space key such as DOCS').optional()
      .describe('Only pages in this space, e.g. "DOCS"'),
    title: z.string().min(1).max(255).optional().describe('Text in the page\'s title'),
    limit: z.number().int().min(1).max(100).optional().describe('Most pages to return (default: the server page size)'),
    start: z.number().int().min(0).optional().describe('How many pages to skip, for the next page of results'),
  },
  listPageForms: {
    pageId: pageId.describe('The page or blog post whose forms to list'),
  },
  getFormFields: {
    pageId: pageId.describe('The page or blog post that defines the form'),
    formName,
  },
  searchEntries: {
    pageId: pageId.describe('The page or blog post that defines the form'),
    formName,
    filter: z.string().trim().min(1).max(500).optional()
      .describe('Only entries that match, as ConfiForms filter terms field:value joined by AND, OR and NOT, e.g. status:Open AND priority:"High risk". Fields are those confiforms_getFormFields gives that aren\'t left out, and id, recordId, created, createdBy and ownedBy'),
    sort: z.string().trim().regex(SORT, 'Expected fields to sort by, such as "created DESC" or "status, created DESC"')
      .optional()
      .describe('Fields to sort by, each with ASC or DESC, e.g. "created DESC", from those the filter may use (default: as the form keeps them)'),
    limit: z.number().int().min(1).max(100).optional()
      .describe('Most entries to return (default: the server page size)'),
    startAt: z.number().int().min(0).optional().describe('How many entries to skip, for the next page of results'),
  },
  getEntry: {
    pageId: pageId.describe('The page or blog post that defines the form'),
    formName,
    entryId: z.string().regex(ENTRY_ID, 'Expected an entry id such as 0b6f1c2e-8d4a-4f3b-9c1d-2e5f6a7b8c9d')
      .describe('The entry\'s id, as confiforms_searchEntries gives it'),
  },
};
