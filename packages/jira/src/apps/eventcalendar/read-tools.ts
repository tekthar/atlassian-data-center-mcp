import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { findEvents, getEvent, listCalendars } from './operations.js';
import { eventCalendarToolSchemas as schemas } from './schemas.js';

const SHOWN = 'Only what the app shows you: your personal calendar, your restricted calendars and the open ones, and events you are invited to. People are named by display name only; those from outside Jira are only counted.';

export function registerEventCalendarReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('eventcalendar_listCalendars', {
    description: `List the Event Calendar for Jira calendars you can see in the ${context.instanceType}: each one's uuid, name, whether it is your personal calendar or a team one, who may see it, its time zone and owner. eventcalendar_findEvents reads their events.`,
    inputSchema: z.object(schemas.listCalendars),
  }, async (args) => respond(() => listCalendars(args), 'Error listing Event Calendar calendars'));

  tools.registerTool('eventcalendar_findEvents', {
    description: `Find Event Calendar for Jira events in the ${context.instanceType} between two days, in the calendars you can see or the ones named, by type or title, a page at a time and in order of start: each event's uuid, title, type (such as Out of office or Vacations), calendar, start and end, whether it lasts all day, owner, description, link and participants with their answers. ${SHOWN}`,
    inputSchema: z.object(schemas.findEvents),
  }, async (args) => respond(() => findEvents(args), 'Error finding Event Calendar events'));

  tools.registerTool('eventcalendar_getEvent', {
    description: `Read an Event Calendar for Jira event in the ${context.instanceType}, by uuid: its title, type, calendar, start and end, owner, description, link and participants with their answers. ${SHOWN}`,
    inputSchema: z.object(schemas.getEvent),
  }, async (args) => respond(() => getEvent(args), 'Error reading the Event Calendar event'));
}
