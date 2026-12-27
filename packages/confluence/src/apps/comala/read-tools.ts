import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { ConfluenceToolContext } from '../../tools/context.js';
import * as comala from './operations.js';
import { comalaToolSchemas as schemas } from './schemas.js';

export function registerComalaReadTools(tools: PolicyRegistrar, context: ConfluenceToolContext): void {
  tools.registerTool('comala_searchDocuments', {
    description: `Find pages in the ${context.instanceType} by their Comala workflow state, workflow, space, who must approve them, or more CQL, with each page's state, approvals, last approved version and read confirmations. Then read one with comala_getDocumentStatus.`,
    inputSchema: z.object(schemas.searchDocuments),
  }, async (search) => respond(() => comala.searchDocuments(search, context.getPageSize()), 'Error searching Comala documents'));

  tools.registerTool('comala_getDocumentStatus', {
    description: `Read a page's Comala workflow in the ${context.instanceType}: its current state and due date, each approval with every approver's vote and comment, its tasks and parameters, what you may do next, and the workflow's states and transitions.`,
    inputSchema: z.object(schemas.getDocumentStatus),
  }, async ({ pageId }) => respond(() => comala.getDocumentStatus(pageId), 'Error reading the Comala document status'));

  tools.registerTool('comala_getDocumentActivity', {
    description: `Read the history of a page's Comala workflow in the ${context.instanceType}, or of every page in a space: state changes, approvals, rejections, assignments and tasks, with who did each and when.`,
    inputSchema: z.object(schemas.getDocumentActivity),
  }, async (request) => respond(() => comala.getDocumentActivity(request, context.getPageSize()), 'Error reading Comala document activity'));

  tools.registerTool('comala_getReadConfirmations', {
    description: `Read who Comala asks to confirm they read a page in the ${context.instanceType}, who has and when, who hasn't, and the due date.`,
    inputSchema: z.object(schemas.getReadConfirmations),
  }, async ({ pageId }) => respond(() => comala.getReadConfirmations(pageId), 'Error reading Comala read confirmations'));

  tools.registerTool('comala_getSpaceWorkflows', {
    description: `List the Comala workflows of a space in the ${context.instanceType}, with whether each is active, the labels that start it, its states, approvals, approvers and transitions. Needs space administrator permission.`,
    inputSchema: z.object(schemas.getSpaceWorkflows),
  }, async ({ spaceKey }) => respond(() => comala.getSpaceWorkflows(spaceKey), 'Error listing Comala space workflows'));
}
