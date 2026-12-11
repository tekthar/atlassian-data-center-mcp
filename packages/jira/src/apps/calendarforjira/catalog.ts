import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Calendar for Jira's toolset is off by default and offered through the tool search once the app is found. It only
 * reads the calendars the caller may see and the events on them; it never creates, moves or deletes an event or a
 * calendar, never adds a calendar to anyone's list, and never reads a calendar's export link.
 */
const TOOLSET = 'calendarforjira_calendars';

export const CALENDAR_FOR_JIRA_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Calendar for Jira: the calendars you may see, and the issues, events, sprints and versions on them in a date range or for one issue',
      default: false,
    },
  },
  tools: {
    calendarforjira_getCalendars: { toolset: TOOLSET, access: 'read' },
    calendarforjira_getCalendar: { toolset: TOOLSET, access: 'read' },
    calendarforjira_getEvents: { toolset: TOOLSET, access: 'read' },
    calendarforjira_getIssueEvents: { toolset: TOOLSET, access: 'read' },
  },
};
