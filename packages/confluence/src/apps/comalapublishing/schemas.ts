import { z } from 'zod';

const pageId = z.string().regex(/^\d{1,19}$/, 'Expected a page id such as 98765');
const spaceKey = z.string().regex(/^~?[A-Za-z0-9_-]{1,255}$/, 'Expected a space key such as ENG');
const limit = z.number().int().min(1).max(50).optional()
  .describe('Most pages to return, up to 50 (default: the server page size, at most 50)');

export const comalaPublishingToolSchemas = {
  getSpacePublishing: {
    spaceKey: spaceKey.describe('The space to read, e.g. "DRAFT"'),
  },
  getPagePublishing: {
    pageId: pageId.describe('The page or blog post to read, in a draft or a public space'),
  },
  listDraftChanges: {
    spaceKey: spaceKey.describe('The draft space, e.g. "DRAFT"'),
    start: z.number().int().min(0).optional()
      .describe('Where to go on checking the space\'s pages, as the last answer\'s nextStart gave it (default 0)'),
    limit,
  },
  listPublicSpaceChanges: {
    spaceKey: spaceKey.describe('The draft space whose public space to check, e.g. "DRAFT"'),
    start: z.number().int().min(0).optional().describe('Pages to skip, for the next page of results (default 0)'),
    limit,
  },
};
