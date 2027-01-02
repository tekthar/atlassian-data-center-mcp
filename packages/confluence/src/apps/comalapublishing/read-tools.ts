import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { ConfluenceToolContext } from '../../tools/context.js';
import { getPagePublishing, getSpacePublishing } from './operations.js';
import { listDraftChanges, listPublicSpaceChanges } from './reports.js';
import { comalaPublishingToolSchemas as schemas } from './schemas.js';

export function registerComalaPublishingReadTools(tools: PolicyRegistrar, context: ConfluenceToolContext): void {
  tools.registerTool('comalapublishing_getSpacePublishing', {
    description: `Read whether a space in the ${context.instanceType} is a Comala Publishing draft space and, for those who may publish it (space administrators of it and its public space), the public space it publishes to, when it was last published as a whole, its sync label, the content properties it copies and which publishing options are on and off.`,
    inputSchema: z.object(schemas.getSpacePublishing),
  }, async ({ spaceKey }) => respond(() => getSpacePublishing(spaceKey), 'Error reading the Comala Publishing space'));

  tools.registerTool('comalapublishing_getPagePublishing', {
    description: `Read where a page in the ${context.instanceType} stands in Comala Publishing: whether it is a draft or a published copy, whether the two are in sync or it was never published, and the id and space of the other one, when you may see it. For a draft, also whether you may publish it.`,
    inputSchema: z.object(schemas.getPagePublishing),
  }, async ({ pageId }) => respond(() => getPagePublishing(pageId), 'Error reading the Comala Publishing page'));

  tools.registerTool('comalapublishing_listDraftChanges', {
    description: `List the pages and blog posts of a Comala Publishing draft space in the ${context.instanceType} that the next publish would copy or change: each with its id, version, and what changed (new, content, properties, labels, restrictions or attachments) with who made the last change and when, by display name. The space is checked in title order, up to 200 pages a call; go on from nextStart until done. Needs permission to publish the space (space administrator of it and its public space).`,
    inputSchema: z.object(schemas.listDraftChanges),
  }, async (request) => respond(() => listDraftChanges(request, context.getPageSize()),
    'Error listing the Comala Publishing draft changes'));

  tools.registerTool('comalapublishing_listPublicSpaceChanges', {
    description: `List the pages of a Comala Publishing draft space's public space in the ${context.instanceType} that are out of sync with the draft space, or that the next publish would delete when the space is set to delete public content that isn't in the draft space. Needs permission to publish the space (space administrator of it and its public space).`,
    inputSchema: z.object(schemas.listPublicSpaceChanges),
  }, async (request) => respond(() => listPublicSpaceChanges(request, context.getPageSize()),
    'Error listing the Comala Publishing public space changes'));
}
