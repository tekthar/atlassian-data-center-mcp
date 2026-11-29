import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * Inbox's toolset is off by default and offered through the tool search once the app is found. Opening the inbox is
 * a write: Inbox marks every message read when it is opened, unless the user's setting says to keep them unread.
 */
export const INBOX_CATALOG: ToolCatalog = {
  toolsets: {
    inbox_messages: { description: 'Inbox for Jira: your in-app notifications, unread count, read marks and issue reminders', default: false },
  },
  tools: {
    inbox_getUnreadCount: { toolset: 'inbox_messages', access: 'read' },
    inbox_getIssueMessages: { toolset: 'inbox_messages', access: 'read' },
    inbox_getReminder: { toolset: 'inbox_messages', access: 'read' },
    inbox_openInbox: { toolset: 'inbox_messages', access: 'write' },
    inbox_markRead: { toolset: 'inbox_messages', access: 'write' },
    inbox_setReminder: { toolset: 'inbox_messages', access: 'write' },
    inbox_deleteReminder: { toolset: 'inbox_messages', access: 'write' },
  },
};
