import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getRule, getTemplate, listExecutions, listRules, listTemplates } from './operations.js';
import { releaseNotesToolSchemas as schemas } from './schemas.js';

const APP = 'Automated Release Notes & Reports';
const MANAGERS = 'The app answers people who may browse the project and hold its "Manage Automated release notes '
  + 'and reports" project permission or Administer Projects there.';
const UNSHOWN = 'Mail addresses, endpoints, tokens, webhook URLs and channel ids are never given.';

export function registerReleaseNotesReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  const pageSize = () => Math.min(context.getPageSize(), 100);

  tools.registerTool('releasenotes_listRules', {
    description: `List a project's ${APP} rules in the ${context.instanceType}, a page at a time: each rule's id, name, whether it is on, its trigger (manual, release, scheduled, cron, webhook, version created, sprint completed or started), how many actions it runs and of which kinds (email, Confluence, Slack, PDF and so on), when it last ran and was changed, and by whom (display name). Optionally only rules whose name contains some text, with one trigger, or on or off. Read one with releasenotes_getRule. ${MANAGERS}`,
    inputSchema: z.object(schemas.listRules),
  }, async (args) => respond(() => listRules(args, pageSize()), 'Error listing the release notes rules'));

  tools.registerTool('releasenotes_getRule', {
    description: `Read one of a project's ${APP} rules in the ${context.instanceType}: its trigger and schedule (version name pattern, cron expression, time, time zone, days before a release), whom it runs as and tells about its runs (display names), and each action in order with its template and attachments, the people, groups, project roles and issue roles an email goes to (people and outside addresses counted, not named), and the Confluence space, Slack, Microsoft Teams or Zendesk connection it publishes to, by name. ${UNSHOWN} ${MANAGERS}`,
    inputSchema: z.object(schemas.getRule),
  }, async (args) => respond(() => getRule(args), 'Error reading the release notes rule'));

  tools.registerTool('releasenotes_listTemplates', {
    description: `List the ${APP} templates a project can use in the ${context.instanceType}, a page at a time: the project's own and the global and cross-project ones, each with its id, name, type (email, Confluence, PDF, Markdown, Slack and so on), level, how many rule actions use it, and when it was last used and changed, and by whom (display name). Optionally only templates whose name contains some text, or of one type. Read one with releasenotes_getTemplate. ${MANAGERS}`,
    inputSchema: z.object(schemas.listTemplates),
  }, async (args) => respond(() => listTemplates(args, pageSize()), 'Error listing the release notes templates'));

  tools.registerTool('releasenotes_getTemplate', {
    description: `Read an ${APP} template a project can use in the ${context.instanceType}: its type, level, subject and body as text, with the app's variables as written (an HTML body turned into text, cut at 8000 characters), and whether it uses conditional JQL or highlights an issue. Nothing is built or sent. ${MANAGERS}`,
    inputSchema: z.object(schemas.getTemplate),
  }, async (args) => respond(() => getTemplate(args), 'Error reading the release notes template'));

  tools.registerTool('releasenotes_listExecutions', {
    description: `Read the log of what a project's ${APP} rules did in the ${context.instanceType}, newest first, a page at a time: each run's rule, action, trigger, template, versions or sprints, status (SUCCESS, FAILURE or IN_PROGRESS) and message, who started it (display name), when, and which outputs it made (email, Confluence page, PDF, Slack and so on), without links to them. A highlighted issue you may not browse is left out and marked hidden. Optionally only runs of rules whose name contains some text, with one status, or one trigger. ${MANAGERS}`,
    inputSchema: z.object(schemas.listExecutions),
  }, async (args) => respond(() => listExecutions(args, pageSize()), 'Error reading the release notes log'));
}
