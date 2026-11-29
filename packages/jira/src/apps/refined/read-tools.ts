import { z } from 'zod';
import { invalidInput, respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import { findInPortal, type PortalSearch } from './find-operations.js';
import * as refined from './operations.js';
import { refinedToolSchemas as schemas } from './schemas.js';

const CRITERIA: (keyof PortalSearch)[] = ['requestType', 'requestTypeId', 'serviceDeskId', 'projectKey', 'name'];

const criteriaGiven = (search: PortalSearch) => CRITERIA.filter((criterion) => search[criterion] !== undefined);

function registerListTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('refined_getSites', {
    description: `List the Refined for Jira Service Management portal sites you may view in the ${context.instanceType}: name, key and portal path. The default site is where Refined puts service desks nobody has placed.`,
    inputSchema: z.object({}),
  }, async () => respond(() => refined.getSites(), 'Error fetching Refined sites'));

  tools.registerTool('refined_getCategories', {
    description: `List the Refined for Jira Service Management portal categories you may view in the ${context.instanceType}: name, key, portal path and the siteId of the site that holds each. refined_getSiteStructure shows what is in them.`,
    inputSchema: z.object({}),
  }, async () => respond(() => refined.getCategories(), 'Error fetching Refined categories'));
}

export function registerRefinedReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerListTools(tools, context);

  tools.registerTool('refined_getSiteStructure', {
    description: `Show how a Refined for Jira Service Management portal site is organized in the ${context.instanceType}: its categories and the service desks, Jira projects and links in each, as customers see them. Leave out site for every site you may view.`,
    inputSchema: z.object(schemas.getSiteStructure),
  }, async ({ site }) => respond(() => refined.getSiteStructure(site), 'Error fetching the Refined site structure'));

  tools.registerTool('refined_findInPortal', {
    description: `Find where something appears in the Refined for Jira Service Management portal in the ${context.instanceType}: which site and category hold a request type ("where do I ask for a new laptop?"), a service desk, a Jira project, or anything by name. Give exactly one of requestType, requestTypeId, serviceDeskId, projectKey or name.`,
    inputSchema: z.object(schemas.findInPortal),
  }, async (search) => {
    const given = criteriaGiven(search);
    if (given.length !== 1) {
      return invalidInput(`Give exactly one of ${CRITERIA.join(', ')}${given.length ? `, not ${given.join(' and ')}` : ''}.`);
    }
    return respond(() => findInPortal(search), 'Error searching the Refined portal');
  });
}
