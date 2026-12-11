import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getCalendar, getCalendars, getEvents, getIssueEvents } from './operations.js';
import { calendarForJiraToolSchemas as schemas, MAX_DAYS } from './schemas.js';

const ACCESS = 'Calendar for Jira needs the Calendar Users global permission, and shows a calendar only to the people it is shared with and Jira administrators.';

export function registerCalendarForJiraReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('calendarforjira_getCalendars', {
    description: `List the Calendar for Jira calendars you may see in the ${context.instanceType}, 50 to a page: each one's id, name and type (BASIC, FILTER, JQL, PROJECT, BOARD, RELEASE or EXTERNAL), your role on it (USER sees it, ADMIN also manages it), whether it has events of its own, whether its source has a problem, and how many people have it in their list. Give mine to see only your own list. ${ACCESS}`,
    inputSchema: z.object(schemas.getCalendars),
  }, async (args) => respond(() => getCalendars(args), 'Error listing Calendar for Jira calendars'));

  tools.registerTool('calendarforjira_getCalendar', {
    description: `Read one Calendar for Jira calendar in the ${context.instanceType}: its name, type, your role on it, whether it has events of its own and whether you may manage them, whether its source has a problem, whether it is in your list, and how many people have it there. ${ACCESS}`,
    inputSchema: z.object(schemas.getCalendar),
  }, async ({ calendarId }) => respond(() => getCalendar(calendarId), 'Error reading Calendar for Jira calendar'));

  tools.registerTool('calendarforjira_getEvents', {
    description: `List what a Calendar for Jira calendar in the ${context.instanceType} shows between two days, up to ${MAX_DAYS} days, earliest first: issues placed by its date fields, its own events (type, location, description, participants, recurrence and linked issues), events from an external calendar it subscribes to, and sprints and versions. Issues come from Jira as you, so only those you may browse appear; a linked issue you may not browse is counted as hidden. ${ACCESS}`,
    inputSchema: z.object(schemas.getEvents),
  }, async (args) => respond(() => getEvents(args), 'Error reading Calendar for Jira events'));

  tools.registerTool('calendarforjira_getIssueEvents', {
    description: `See where a Jira issue in the ${context.instanceType} is on Calendar for Jira calendars, as its issue panel does: its own dates on each calendar you may see, and the calendar events linked to it, split into upcoming and past. ${ACCESS}`,
    inputSchema: z.object(schemas.getIssueEvents),
  }, async ({ issueKey }) => respond(() => getIssueEvents(issueKey), 'Error reading Calendar for Jira issue events'));
}
