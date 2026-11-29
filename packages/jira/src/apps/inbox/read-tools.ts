import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import * as inbox from './operations.js';
import { inboxToolSchemas as schemas } from './schemas.js';
import { getReminder } from './write-operations.js';

export function registerInboxReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('inbox_getUnreadCount', {
    description: `Count your unread messages in Inbox for Jira in the ${context.instanceType}, without opening the inbox. Use inbox_openInbox to read them.`,
    inputSchema: z.object({}),
  }, async () => respond(() => inbox.getUnreadCount(), 'Error fetching Inbox unread count'));

  tools.registerTool('inbox_getIssueMessages', {
    description: `Read your Inbox for Jira messages about one issue in the ${context.instanceType}, read and unread, without marking them: who did what, when, and the text.`,
    inputSchema: z.object(schemas.issueKeyOnly),
  }, async ({ issueKey }) => respond(() => inbox.getIssueMessages(issueKey), 'Error fetching Inbox messages'));

  tools.registerTool('inbox_getReminder', {
    description: `Get your pending Inbox for Jira reminder on an issue in the ${context.instanceType}: when it is due and its text, or null.`,
    inputSchema: z.object(schemas.issueKeyOnly),
  }, async ({ issueKey }) => respond(() => getReminder(issueKey), 'Error fetching Inbox reminder'));
}
