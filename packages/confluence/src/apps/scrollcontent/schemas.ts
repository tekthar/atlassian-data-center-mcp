import { z } from 'zod';

const spaceKey = z.string().regex(/^~?[A-Za-z0-9_-]+$/, 'Expected a space key such as DOCS');
const limit = z.number().int().min(1).max(200).optional().describe('Most results to return (default: the server page size)');
const start = z.number().int().min(0).optional().describe('Results to skip, for the next page (default 0)');

export const scrollContentToolSchemas = {
  getDocuments: {
    spaceKey: spaceKey.describe('The space whose documents to list, e.g. "DOCS"'),
    limit,
    start,
  },
  getPageStatus: {
    pageId: z.string().regex(/^\d+$/, 'Expected a page id such as 98765').describe('The page whose workflow state to read'),
  },
  getReadRequests: {
    spaceKey: spaceKey.describe('The space whose read requests to list, e.g. "DOCS"'),
    limit,
    start,
  },
  getReadConfirmations: {
    readRequestId: z.string().regex(/^\d+$/, 'Expected a read request id such as 4456').describe('The read request, from scrollcontent_getReadRequests'),
    limit,
    start,
  },
};
