import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { ConfluenceToolContext } from '../../tools/context.js';
import { listBaselines } from './baselines.js';
import { getRequirement, searchRequirements } from './requirements.js';
import { requirementYogiToolSchemas as schemas } from './schemas.js';

export function registerRequirementYogiReadTools(tools: PolicyRegistrar, context: ConfluenceToolContext): void {
  tools.registerTool('requirementyogi_searchRequirements', {
    description: `Search the Requirement Yogi requirements written on pages in a space of the ${context.instanceType}, with the app's own search syntax, now or as frozen in a baseline: each by key, status, description, properties and the page it is defined on. Only requirements on pages you may see are given; the rest are counted. Read one in full with requirementyogi_getRequirement.`,
    inputSchema: z.object(schemas.searchRequirements),
  }, async (search) =>
    respond(() => searchRequirements(search, context.getPageSize()), 'Error searching Requirement Yogi requirements'));

  tools.registerTool('requirementyogi_getRequirement', {
    description: `Read a Requirement Yogi requirement in the ${context.instanceType} by space and key, now or as frozen in a baseline: its status, description, properties and the page it is defined on, the pages that refer to it, the keys of the Jira issues linked to it, and the requirements it depends on and that depend on it. Pages and requirements you may not see are counted, not named; Jira issues are given by key only, unchecked.`,
    inputSchema: z.object(schemas.getRequirement),
  }, async (read) =>
    respond(() => getRequirement(read), 'Error reading the Requirement Yogi requirement'));

  tools.registerTool('requirementyogi_listBaselines', {
    description: `List the Requirement Yogi baselines of a space in the ${context.instanceType}, newest first, up to 100: each frozen set of requirements by number, name, status, how many requirements and pages it holds, when it was frozen, and the page it was frozen from when you may see it. Search a baseline with requirementyogi_searchRequirements.`,
    inputSchema: z.object(schemas.listBaselines),
  }, async (args) =>
    respond(() => listBaselines(args), 'Error listing the Requirement Yogi baselines'));
}
