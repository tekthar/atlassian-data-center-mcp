import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { findWorklogs, getWorklog, getWorklogAttributes } from './operations.js';
import { timetrackerToolSchemas as schemas } from './schemas.js';

const SHOWN = 'Only worklogs Jira shows you are returned, with Jira\'s author, start, time spent and comment.';

export function registerTimetrackerReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('timetracker_findWorklogs', {
    description: `Find the work logged in the ${context.instanceType} between two days with Timetracker's reports, by person, group, project or issue, a page at a time: each worklog's issue, author, start, time spent in seconds, comment and the attributes Timetracker adds to it. Without people or groups, Timetracker returns everyone's work its settings let you see, which is only your own unless they let you see others'. ${SHOWN}`,
    inputSchema: z.object(schemas.findWorklogs),
  }, async (args) => respond(() => findWorklogs(args), 'Error searching Timetracker worklogs'));

  tools.registerTool('timetracker_getWorklog', {
    description: `Read a worklog in the ${context.instanceType} by id, with the attributes Timetracker adds to it. ${SHOWN}`,
    inputSchema: z.object(schemas.getWorklog),
  }, async ({ worklogId }) => respond(() => getWorklog(worklogId), 'Error reading the Timetracker worklog'));

  tools.registerTool('timetracker_getWorklogAttributes', {
    description: `List the worklog attributes Timetracker offers in the ${context.instanceType}, the categories people may pick when they log work, by id and name.`,
    inputSchema: z.object(schemas.getWorklogAttributes),
  }, async ({ query }) => respond(() => getWorklogAttributes(query), 'Error listing Timetracker worklog attributes'));
}
