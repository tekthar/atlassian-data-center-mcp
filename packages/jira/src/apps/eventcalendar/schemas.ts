import { z } from 'zod';

const uuid = z.string().trim().regex(/^[A-Za-z0-9-]{1,64}$/, 'An id such as 2f1c6d0e-8a5b-4c3e-9d7f-1a2b3c4d5e6f');
const day = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'A date such as 2026-12-24');

export const DEFAULT_EVENTS = 50;
export const MAX_EVENTS = 200;
/** How many days from `from` the events are found in when no `to` is given. */
export const DEFAULT_DAYS = 31;

/** The app's event types, fixed in the app. */
export const EVENT_TYPES = ['Regular event', 'Out of office', 'Holidays', 'Maternity leave', 'On-Duty', 'Vacations'] as const;

export const eventCalendarToolSchemas = {
  listCalendars: {
    search: z.string().trim().min(1).max(255).optional().describe('Only the calendars whose name contains this text'),
  },
  findEvents: {
    calendarUuids: z.array(uuid).min(1).max(50).optional()
      .describe('Only the events in these calendars, by uuid from eventcalendar_listCalendars; all you can see by default'),
    from: day.optional().describe('The first day to find events on, as YYYY-MM-DD; today by default'),
    to: day.optional().describe(`The last day to find events on, as YYYY-MM-DD; ${DEFAULT_DAYS} days after from by default`),
    types: z.array(z.enum(EVENT_TYPES)).max(EVENT_TYPES.length).optional().describe('Only the events of these types'),
    search: z.string().trim().min(1).max(255).optional().describe('Only the events whose title contains this text'),
    startAt: z.number().int().min(0).optional().describe('How many events to skip, for the next page'),
    maxResults: z.number().int().min(1).max(MAX_EVENTS).optional()
      .describe(`How many events to return, up to ${MAX_EVENTS}; ${DEFAULT_EVENTS} by default`),
  },
  getEvent: {
    uuid: uuid.describe('The event, by uuid from eventcalendar_findEvents'),
  },
};
