import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { ConfluenceToolContext } from '../../tools/context.js';
import { getPageAnalytics } from './page-analytics.js';
import { viewtrackerToolSchemas as schemas } from './schemas.js';
import { getSpaceStatus, getSpaceTimeline, getSpaceTopPages } from './space-status.js';

const PERIOD = 'The period defaults to the last 90 days up to today.';

export function registerViewtrackerReadTools(tools: PolicyRegistrar, context: ConfluenceToolContext): void {
  tools.registerTool('viewtracker_getPageAnalytics', {
    description: `Read Viewtracker's analytics for a page or blog post in the ${context.instanceType}: how many times it was viewed and by how many people, when it was first viewed, how often it was edited and by how many contributors, its comments, likes and watches, and the average time spent on it when time tracking is on. Counts only: it does not name viewers. ${PERIOD} Needs permission to see the page.`,
    inputSchema: z.object(schemas.getPageAnalytics),
  }, async ({ pageId, ...period }) => respond(() => getPageAnalytics(pageId, period), 'Error reading Viewtracker page analytics'));

  tools.registerTool('viewtracker_getSpaceStatus', {
    description: `Read Viewtracker's status report for a space in the ${context.instanceType}: its pages and blog posts, attachments and attachment storage now, and for the period how many user accounts there were and were active, and how many pages, blog posts and attachments there were and were active. ${PERIOD} Needs Viewtracker's space report permission.`,
    inputSchema: z.object(schemas.getSpaceStatus),
  }, async ({ spaceKey, ...period }) => respond(() => getSpaceStatus(spaceKey, period), 'Error reading the Viewtracker space status'));

  tools.registerTool('viewtracker_getSpaceTopPages', {
    description: `List a space's ten busiest pages in the ${context.instanceType} according to Viewtracker, ranked by the people active on them, the attachments added or the attachment storage added, with their titles. Pages you may not see are left out and counted. ${PERIOD} Needs Viewtracker's space report permission.`,
    inputSchema: z.object(schemas.getSpaceTopPages),
  }, async ({ spaceKey, metric, ...period }) => respond(() => getSpaceTopPages(spaceKey, metric ?? 'activeUsers', period), 'Error listing the Viewtracker busiest pages'));

  tools.registerTool('viewtracker_getSpaceTimeline', {
    description: `Read how a space in the ${context.instanceType} changed over time according to Viewtracker: its pages and blog posts, active users, attachments or attachment storage, one point per day, week, month or year. ${PERIOD} Needs Viewtracker's space report permission.`,
    inputSchema: z.object(schemas.getSpaceTimeline),
  }, async ({ spaceKey, metric, timespan, ...period }) =>
    respond(() => getSpaceTimeline(spaceKey, metric ?? 'contentTotal', timespan ?? 'day', period), 'Error reading the Viewtracker space timeline'));
}
