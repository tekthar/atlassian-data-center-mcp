import { z } from 'zod';

export const MAX_EVENTS = 500;
export const MAX_DAYS = 366;

const calendarId = z.number().int().min(1).describe('The calendar\'s id, from calendarforjira_getCalendars');
const day = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected a date such as 2026-12-01');

export const calendarForJiraToolSchemas = {
  getCalendars: {
    query: z.string().trim().max(255).optional().describe('Only calendars whose name contains this'),
    mine: z.boolean().optional().describe('Only the calendars in your own list (default: every calendar you may see)'),
    page: z.number().int().min(0).optional().describe('Which page of 50 calendars, from 0 (default 0)'),
  },
  getCalendar: { calendarId },
  getEvents: {
    calendarId,
    start: day.describe('The first day, e.g. 2026-12-01'),
    end: day.describe(`The last day, e.g. 2026-12-31, at most ${MAX_DAYS} days after the first`),
    maxResults: z.number().int().min(1).max(MAX_EVENTS).optional()
      .describe(`How many events to give, earliest first (default 200, up to ${MAX_EVENTS})`),
  },
  getIssueEvents: {
    issueKey: z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'Expected a Jira issue key such as PROJ-12')
      .describe('The issue, e.g. PROJ-12'),
  },
};
