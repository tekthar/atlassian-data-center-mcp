import { z } from 'zod';

/** Inbox's own time expression for reminders: a number and a unit, m(inutes), h(ours), d(ays), w(eeks) or M(onths). */
export const REMINDER_DELAY = /^\d+\s?[mhdwM]$/;
export const MAX_MESSAGE_IDS = 50;

const issueKey = z.string().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'Expected a Jira issue key such as PROJ-12').describe('The issue, e.g. PROJ-12');

export const inboxToolSchemas = {
  issueKeyOnly: { issueKey },
  openInbox: {
    page: z.number().int().min(0).optional().describe('Page of 25 messages, from 0 (default 0)'),
  },
  markRead: {
    messageIds: z.array(z.number().int().positive()).min(1).max(MAX_MESSAGE_IDS).optional()
      .describe('Ids of the messages to mark, from inbox_openInbox or inbox_getIssueMessages'),
    all: z.boolean().optional().describe('true marks every message read instead'),
    read: z.boolean().optional().describe('false marks the messages unread (default true). Not with all'),
  },
  setReminder: {
    issueKey,
    in: z.string().regex(REMINDER_DELAY, 'Expected a number and m, h, d, w or M, such as 30m, 2h, 3d, 1w or 1M').optional()
      .describe('When, from now: 30m, 2h, 3d, 1w or 1M (minutes, hours, days, weeks, months)'),
    at: z.string().datetime({ offset: true }).optional()
      .describe('When, as an ISO date and time with its offset, e.g. 2026-12-01T09:00:00+01:00. Give in or at'),
    text: z.string().max(1000).optional().describe('What to be reminded of'),
  },
};
