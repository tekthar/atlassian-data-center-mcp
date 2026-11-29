import { z } from 'zod';
import { formatToolResponse, respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import { openInbox } from './operations.js';
import { inboxToolSchemas as schemas } from './schemas.js';
import { deleteReminder, markRead, setReminder } from './write-operations.js';

const refuse = (error: string) => formatToolResponse({ success: false, error });

function registerReadStateTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('inbox_openInbox', {
    description: `Open your Inbox for Jira in the ${context.instanceType} and read what's new: 25 messages a page, each with who did what on which issue, plus starred messages, due reminders and pending approvals. Inbox marks every message read when it is opened, unless your Inbox setting keeps them unread; markedAllRead says which. To read without marking, use inbox_getIssueMessages for one issue.`,
    inputSchema: z.object(schemas.openInbox),
  }, async ({ page }) => respond(() => openInbox(page ?? 0), 'Error opening Inbox'));

  tools.registerTool('inbox_markRead', {
    description: `Mark Inbox for Jira messages read or unread in the ${context.instanceType}, by id, or every message read. Marking single messages also sets your Inbox to keep messages unread when opened, as Inbox's own menu does.`,
    inputSchema: z.object(schemas.markRead),
  }, async ({ messageIds, all, read }) => {
    if (Boolean(all) === Boolean(messageIds?.length)) return refuse('Give messageIds or all: true, not both.');
    if (all && read === false) return refuse('Inbox can mark every message read, but not every message unread.');
    return respond(() => markRead({ messageIds, all, read: read ?? true }), 'Error marking Inbox messages');
  });
}

function registerReminderTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('inbox_setReminder', {
    description: `Remind yourself about a Jira issue with Inbox for Jira in the ${context.instanceType}: in a while (30m, 2h, 3d, 1w, 1M) or at a date and time, with a note. Inbox puts the reminder in your inbox when it is due. Only you see it.`,
    inputSchema: z.object(schemas.setReminder),
  }, async (args) => {
    if (Boolean(args.in) === Boolean(args.at)) return refuse('Give in (such as 2h or 3d) or at (an ISO date and time), not both.');
    if (args.at && Date.parse(args.at) <= Date.now()) return refuse('at is in the past.');
    return respond(() => setReminder(args), 'Error setting Inbox reminder');
  });

  tools.registerTool('inbox_deleteReminder', {
    description: `Delete your pending Inbox for Jira reminder on an issue in the ${context.instanceType}.`,
    inputSchema: z.object(schemas.issueKeyOnly),
  }, async ({ issueKey }) => respond(() => deleteReminder(issueKey), 'Error deleting Inbox reminder'));
}

export function registerInboxWriteTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerReadStateTools(tools, context);
  registerReminderTools(tools, context);
}
