import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { ConfluenceToolContext } from '../../tools/context.js';
import { getPageStatuses, getStatusHistory } from './operations.js';
import { handyMacrosToolSchemas as schemas } from './schemas.js';
import { findPages, listStatusSets } from './search.js';

export function registerHandyMacrosReadTools(tools: PolicyRegistrar, context: ConfluenceToolContext): void {
  tools.registerTool('handymacros_findPages', {
    description: `Find the pages and blog posts in the ${context.instanceType} by their Handy Macros page status, by the value of a Handy Status macro on them, or both, newest change first, optionally in one space. Only pages you may see are found. List the statuses to search for with handymacros_listStatusSets.`,
    inputSchema: z.object(schemas.findPages),
  }, async (search) =>
    respond(() => findPages(search, context.getPageSize()), 'Error finding pages by Handy Macros status'));

  tools.registerTool('handymacros_getPageStatuses', {
    description: `Read a page or blog post's Handy Macros statuses in the ${context.instanceType}: its page status, and the current value of each Handy Status macro on it in page order, which readers change on the page as they view it, so the page's own text doesn't hold it. Needs permission to see the page.`,
    inputSchema: z.object(schemas.getPageStatuses),
  }, async ({ pageId }) =>
    respond(() => getPageStatuses(pageId), 'Error reading the page\'s Handy Macros statuses'));

  tools.registerTool('handymacros_getStatusHistory', {
    description: `Read the history of a page or blog post's Handy Macros page status in the ${context.instanceType}, or of one Handy Status macro on it: each change from one status to another, by whom (display name) and when. Name the macro by the macroId handymacros_getPageStatuses gives. Needs permission to see the page.`,
    inputSchema: z.object(schemas.getStatusHistory),
  }, async (args) =>
    respond(() => getStatusHistory(args), 'Error reading the Handy Macros status history'));

  tools.registerTool('handymacros_listStatusSets', {
    description: `List the Handy Macros status sets in the ${context.instanceType} that page statuses and Handy Status macros choose from, with their statuses: those kept for everyone, your own, and a space's when you name one you may see.`,
    inputSchema: z.object(schemas.listStatusSets),
  }, async (args) =>
    respond(() => listStatusSets(args), 'Error listing the Handy Macros status sets'));
}
