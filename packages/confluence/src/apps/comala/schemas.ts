import { z } from 'zod';

const pageId = z.string().regex(/^\d+$/, 'Expected a page id such as 98765');
const spaceKey = z.string().regex(/^~?[A-Za-z0-9_-]+$/, 'Expected a space key such as ENG');
const moment = z.string().refine((value) => !Number.isNaN(Date.parse(value)), 'Expected a date such as 2026-11-01 or 2026-11-01T09:00:00Z');
const limit = z.number().int().min(1).max(100).optional().describe('Most results to return (default: the server page size)');
const start = z.number().int().min(0).optional().describe('Results to skip, for the next page (default 0)');

export const comalaToolSchemas = {
  searchDocuments: {
    spaceKey: spaceKey.optional().describe('Only this space, e.g. "ENG"'),
    state: z.string().min(1).optional().describe('Only pages in this workflow state, e.g. "In Review"'),
    workflowName: z.string().min(1).optional().describe('Only pages under this workflow, e.g. "Document Approval"'),
    approvalAssignee: z.string().min(1).optional()
      .describe('Only pages with an approval assigned to this username, or "currentUser()" for yours'),
    cql: z.string().min(1).optional()
      .describe('More CQL, ANDed with the rest, e.g. lastmodified > now("-7d") or stateexpiry < now("+7d")'),
    limit,
    start,
  },
  getDocumentStatus: {
    pageId: pageId.describe('The page whose workflow to read'),
  },
  getDocumentActivity: {
    pageId: pageId.optional().describe('The page whose workflow history to read'),
    spaceKey: spaceKey.optional().describe('Instead of pageId: every page in this space (space administrators only)'),
    from: moment.optional().describe('Only actions on or after this date or time'),
    to: moment.optional().describe('Only actions before this date or time'),
    states: z.array(z.string().min(1)).min(1).optional().describe('Only actions taken in these workflow states'),
    order: z.enum(['newest', 'oldest']).optional().describe('newest first (default) or oldest first'),
    limit,
    start,
  },
  getReadConfirmations: {
    pageId: pageId.describe('The page whose read confirmations to read'),
  },
  getSpaceWorkflows: {
    spaceKey: spaceKey.describe('The space whose workflows to list, e.g. "ENG"'),
  },
};
