import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getRunHistory, getUpcomingRuns } from './run-operations.js';
import { getProjects, getScheduledIssue, getScheduledIssues } from './schedule-operations.js';
import { theSchedulerToolSchemas as schemas } from './schemas.js';

const ACCESS = 'A project\'s scheduled issues need The Scheduler switched on for it, access to The Scheduler there and permission to browse the project.';

function registerScheduleTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('thescheduler_getProjects', {
    description: `List the projects in the ${context.instanceType} whose scheduled issues you may browse in The Scheduler: each project's id, key and name.`,
    inputSchema: z.object(schemas.getProjects),
  }, async () => respond(() => getProjects(), 'Error listing The Scheduler\'s projects'));

  tools.registerTool('thescheduler_getScheduledIssues', {
    description: `List a project's scheduled issues in The Scheduler in the ${context.instanceType}, by name: the recurring issues it creates, each with its state (ACTIVE, INACTIVE, INVALID, EXPIRED, PENDING, CALENDAR_DAY_OFF or SKIPPING), the issue's type, summary, priority, assignee and reporter, its triggers (cron, interval, run once or a workflow transition), calendar, next and last run, run count, last result and any problems that stop it. Open one with thescheduler_getScheduledIssue. ${ACCESS}`,
    inputSchema: z.object(schemas.getScheduledIssues),
  }, async ({ projectKey, startAt, maxResults }) => respond(() => getScheduledIssues(projectKey, startAt, maxResults), 'Error listing scheduled issues'));

  tools.registerTool('thescheduler_getScheduledIssue', {
    description: `Read one of The Scheduler's scheduled issues in the ${context.instanceType} in full: everything thescheduler_getScheduledIssues gives, plus the issue's description, labels, initial status, due date rule, the field values it sets, whether it raises the priority of the last issue instead of creating a new one, how it links each new issue to the last, its calendar with the days off, who it is shared with, and who created and last changed it. ${ACCESS}`,
    inputSchema: z.object(schemas.getScheduledIssue),
  }, async ({ scheduledIssueId }) => respond(() => getScheduledIssue(scheduledIssueId), 'Error reading scheduled issue'));
}

export function registerTheSchedulerReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerScheduleTools(tools, context);

  tools.registerTool('thescheduler_getUpcomingRuns', {
    description: `See when The Scheduler will next run its scheduled issues in the ${context.instanceType}, soonest first: each run's time, scheduled issue, project, the issue's type, summary, priority, assignee and due date, and the expected result (CREATE_ISSUE, INCREASE_PRIORITY, CALENDAR_DAY_OFF or SKIPPED). For one scheduled issue, one project, or every project you may browse scheduled issues in; the next few, or up to a day. Only active scheduled issues are counted. ${ACCESS}`,
    inputSchema: z.object(schemas.getUpcomingRuns),
  }, async (args) => respond(() => getUpcomingRuns(args), 'Error reading upcoming runs'));

  tools.registerTool('thescheduler_getRunHistory', {
    description: `Read what The Scheduler's scheduled issues did when they ran in the ${context.instanceType}, newest first: each run's time, what triggered it (SCHEDULED, MANUAL, WORKFLOW or POST_FUNCTION) and who, its result (CREATE_ISSUE, INCREASE_PRIORITY, CALENDAR_DAY_OFF, SKIPPED, FAILED, INCOMPLETE and so on), the issue it created or updated with its status, any subtasks it created, and why it failed. For one scheduled issue or one project; every project's needs a Jira administrator. With a scheduled issue, failedOnly keeps the failures among its latest runs. ${ACCESS}`,
    inputSchema: z.object(schemas.getRunHistory),
  }, async (args) => respond(() => getRunHistory(args), 'Error reading run history'));
}
