import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getCheckins, getComments } from './activity-operations.js';
import { getElement, getIntervals, getWorkspaces, searchElements } from './operations.js';
import { oboardToolSchemas as schemas } from './schemas.js';

const ACCESS = 'Needs OKR in Jira\'s OBoard access global permission. OKR in Jira shows what your workspaces and roles let you read; a private objective appears only to those it is shared with, and an element linked to a Jira issue only when you may browse the issue.';

export function registerOboardReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('oboard_getWorkspaces', {
    description: `List the OKR in Jira workspaces in the ${context.instanceType}: each one's id, key, name and description, whether it is the default, and whether you are a member and its admin. Start here: the other OKR tools need a workspace id. ${ACCESS}`,
    inputSchema: z.object(schemas.getWorkspaces),
  }, async ({ query }) => respond(() => getWorkspaces(query), 'Error listing OKR in Jira workspaces'));

  tools.registerTool('oboard_getIntervals', {
    description: `List an OKR in Jira workspace's intervals in the ${context.instanceType}, the periods such as quarters that objectives are planned in: each one's id, name, start and end dates, whether it is open, and the backlog. ${ACCESS}`,
    inputSchema: z.object(schemas.getIntervals),
  }, async ({ workspaceId }) => respond(() => getIntervals(workspaceId), 'Error listing OKR in Jira intervals'));

  tools.registerTool('oboard_searchElements', {
    description: `Search the objectives and key results in an OKR in Jira workspace in the ${context.instanceType}, by interval, name, owner, group, level or label: each one's id, name, level, interval, dates, progress, status (ON_TRACK, BEHIND, AT_RISK, NOT_STARTED, CLOSED or ABANDONED), start, current and target values, owners, stakeholders, watchers, groups, labels, linked Jira issue and how many children it has. ${ACCESS} Those you may not see are counted as hidden.`,
    inputSchema: z.object(schemas.searchElements),
  }, async (args) => respond(() => searchElements(args), 'Error searching OKR in Jira objectives'));

  tools.registerTool('oboard_getElement', {
    description: `Read one OKR in Jira objective or key result in the ${context.instanceType}: its description, level, interval, dates, progress, status, values, people, groups, labels, linked Jira issue, last check-in and its children. ${ACCESS}`,
    inputSchema: z.object(schemas.getElement),
  }, async ({ workspaceId, elementId }) => respond(() => getElement(workspaceId, elementId), 'Error reading OKR in Jira objective'));

  tools.registerTool('oboard_getCheckins', {
    description: `Read the check-ins on an OKR in Jira objective or key result in the ${context.instanceType}: who checked in and when, how its value, progress and status changed, and the comments on each. ${ACCESS}`,
    inputSchema: z.object(schemas.getCheckins),
  }, async (args) => respond(() => getCheckins(args), 'Error reading OKR in Jira check-ins'));

  tools.registerTool('oboard_getComments', {
    description: `Read the comments on an OKR in Jira objective or key result in the ${context.instanceType}, each thread with its replies: who wrote it, when, and the text. ${ACCESS}`,
    inputSchema: z.object(schemas.getComments),
  }, async (args) => respond(() => getComments(args), 'Error reading OKR in Jira comments'));
}
