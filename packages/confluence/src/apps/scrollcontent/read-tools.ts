import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { ConfluenceToolContext } from '../../tools/context.js';
import * as scroll from './operations.js';
import { scrollContentToolSchemas as schemas } from './schemas.js';

export function registerScrollContentReadTools(tools: PolicyRegistrar, context: ConfluenceToolContext): void {
  tools.registerTool('scrollcontent_getDocuments', {
    description: `List the Scroll Content Manager documents in a space of the ${context.instanceType}: each one's title, summary, labels, owners and workflow with its approvers, and the versions, variants, languages and attributes it is managed in, with which version each was based on and which is the working version. Needs permission to see the space.`,
    inputSchema: z.object(schemas.getDocuments),
  }, async ({ spaceKey, ...page }) => respond(() => scroll.getDocuments(spaceKey, page, context.getPageSize()), 'Error listing Scroll Content Manager documents'));

  tools.registerTool('scrollcontent_getPageStatus', {
    description: `Read a page's Scroll Content Manager workflow state in the ${context.instanceType}, such as Draft, Under review or Approved, who must approve it, and its Scroll page id, which stays the same across a document's versions. Needs permission to see the page.`,
    inputSchema: z.object(schemas.getPageStatus),
  }, async ({ pageId }) => respond(() => scroll.getPageStatus(pageId), 'Error reading the Scroll Content Manager page status'));

  tools.registerTool('scrollcontent_getReadRequests', {
    description: `List the Scroll Content Manager read requests in a space of the ${context.instanceType}: who asked whom to read which document, the deadline, whether it is closed, who confirmed and when, and which named readers haven't confirmed yet. Then page through one request's confirmations with scrollcontent_getReadConfirmations. Needs permission to see the space.`,
    inputSchema: z.object(schemas.getReadRequests),
  }, async ({ spaceKey, ...page }) => respond(() => scroll.getReadRequests(spaceKey, page, context.getPageSize()), 'Error listing Scroll Content Manager read requests'));

  tools.registerTool('scrollcontent_getReadConfirmations', {
    description: `Page through the confirmations of a Scroll Content Manager read request in the ${context.instanceType}: who confirmed they read the document, when, and their message.`,
    inputSchema: z.object(schemas.getReadConfirmations),
  }, async ({ readRequestId, ...page }) => respond(() => scroll.getReadConfirmations(readRequestId, page, context.getPageSize()), 'Error reading Scroll Content Manager read confirmations'));
}
