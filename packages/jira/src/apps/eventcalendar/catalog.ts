import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Event Calendar for Jira's toolset is off by default and offered through the tool search once the app is found. It
 * only reads: the calendars the caller can see and their events. It never creates, changes, subscribes to or deletes
 * a calendar or an event, or answers an invitation.
 */
const TOOLSET = 'eventcalendar_events';

export const EVENT_CALENDAR_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Event Calendar for Jira: team and personal calendars, and their events with their type, dates, owner and participants',
      default: false,
    },
  },
  tools: {
    eventcalendar_listCalendars: { toolset: TOOLSET, access: 'read' },
    eventcalendar_findEvents: { toolset: TOOLSET, access: 'read' },
    eventcalendar_getEvent: { toolset: TOOLSET, access: 'read' },
  },
};
