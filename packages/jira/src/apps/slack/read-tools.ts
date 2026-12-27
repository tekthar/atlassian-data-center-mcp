import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getIssueChannel, getIssueMentions, listWorkspaces } from './operations.js';
import { slackToolSchemas as schemas } from './schemas.js';

const APP = 'Slack for Jira Data Center';
const LINKED = 'Only channels Slack shows your own Slack account are read, so link your Slack account in Jira (your profile, Slack) to see any.';

export function registerSlackReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('slack_getIssueMentions', {
    description: `Read the Slack messages that mention a Jira issue in the ${context.instanceType}, as ${APP} records them, newest first: each message's workspace, channel (or that it is a direct message), whether the channel is private, its author by Slack display name, when it was posted and its text. ${LINKED} Only for an issue you may browse.`,
    inputSchema: z.object(schemas.getIssueMentions),
  }, async (args) => respond(() => getIssueMentions(args), 'Error reading the Slack mentions'));

  tools.registerTool('slack_getIssueChannel', {
    description: `Read the Slack channel dedicated to a Jira issue in the ${context.instanceType} with ${APP}: its workspace and name, whether it is private and whether your own Slack account can open it. A private channel's name is given only when it can. Also names the linked workspaces where you haven't linked your own Slack account. Only for an issue you may browse.`,
    inputSchema: z.object(schemas.getIssueChannel),
  }, async (args) => respond(() => getIssueChannel(args), 'Error reading the issue\'s Slack channel'));

  tools.registerTool('slack_listWorkspaces', {
    description: `List the Slack workspaces linked to the ${context.instanceType} with ${APP}: each one's name and any error connecting to it.`,
    inputSchema: z.object(schemas.listWorkspaces),
  }, async () => respond(() => listWorkspaces(), 'Error listing the Slack workspaces'));
}
