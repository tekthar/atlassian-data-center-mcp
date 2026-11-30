import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getCalendars } from './calendar-operations.js';
import { getSlaDefinitions } from './configuration-operations.js';
import { getIssueSlaHistory } from './history-operations.js';
import { findIssueSlas, getIssueSlas } from './operations.js';
import { timeToSlaToolSchemas as schemas } from './schemas.js';

function registerIssueSlaTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('tts_getIssueSlas', {
    description: `Check a Jira issue's SLAs from Time to SLA in the ${context.instanceType}: is this issue about to breach (at risk), already breached, met, paused or still running, with each SLA's goal, working time elapsed and remaining, time overdue, deadline and business calendar.`,
    inputSchema: z.object(schemas.getIssueSlas),
  }, async ({ issueKey, slaId }) => respond(() => getIssueSlas(issueKey, slaId), 'Error fetching Time to SLA issue SLAs'));

  tools.registerTool('tts_findIssueSlas', {
    description: `Report SLAs across the issues a JQL search finds, from Time to SLA in the ${context.instanceType}: which issues breached their SLA or are about to breach, are paused, running or met, with counts by state, up to 100 issues a page. Optionally only one SLA or some states.`,
    inputSchema: z.object(schemas.findIssueSlas),
  }, async (search) => respond(() => findIssueSlas(search), 'Error searching Time to SLA issue SLAs'));

  tools.registerTool('tts_getIssueSlaHistory', {
    description: `Explain one SLA on a Jira issue from Time to SLA in the ${context.instanceType}: why its clock started, paused, stopped or breached, with its start and stop conditions, goal, and a timeline of events with who and when. Find SLA ids with tts_getIssueSlas.`,
    inputSchema: z.object(schemas.getIssueSlaHistory),
  }, async ({ issueKey, slaId }) => respond(() => getIssueSlaHistory(issueKey, slaId), 'Error fetching Time to SLA history'));
}

function registerConfigurationTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('tts_getSlaDefinitions', {
    description: `List the SLA definitions of Time to SLA in the ${context.instanceType}, or get one: each SLA's goals and their business calendars, the date fields, comments or field changes that start, pause, stop and reset its clock, its projects, JQL, and when it counts as at risk.`,
    inputSchema: z.object(schemas.getSlaDefinitions),
  }, async ({ slaId, name }) => respond(() => getSlaDefinitions(slaId, name), 'Error fetching Time to SLA definitions'));

  tools.registerTool('tts_getCalendars', {
    description: `List Time to SLA's business calendars in the ${context.instanceType}, or get one: time zone, working hours by day of the week, business day length, and holidays (whole and half days, yearly or one-off, shared ones included).`,
    inputSchema: z.object(schemas.getCalendars),
  }, async ({ calendarId }) => respond(() => getCalendars(calendarId), 'Error fetching Time to SLA calendars'));
}

export function registerTimeToSlaReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerIssueSlaTools(tools, context);
  registerConfigurationTools(tools, context);
}
