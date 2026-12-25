import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getOverview, listIssuePanels, listListeners, listLiveFields, listScheduledJobs } from './operations.js';
import { powerScriptsToolSchemas as schemas } from './schemas.js';
import { getWorkflowScripts } from './workflow.js';

const ADMINS = 'Power Scripts answers only Jira administrators. Scripts are named by their path on the Jira server, '
  + 'which silengine_getScriptFile reads; nothing is run or checked.';

export function registerPowerScriptsReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('powerscripts_getOverview', {
    description: `Sum up where Power Scripts runs SIL scripts in the ${context.instanceType}: how many listeners (and how many are enabled), scheduled jobs, issue panels and Live Fields it has, the scripts it runs when Jira starts and stops, and whether its issue panels show to people who aren't signed in. ${ADMINS}`,
    inputSchema: z.object(schemas.getOverview),
  }, async () => respond(() => getOverview(), 'Error reading the Power Scripts overview'));

  tools.registerTool('powerscripts_listListeners', {
    description: `List Power Scripts' listeners in the ${context.instanceType}, the SIL scripts it runs when Jira events happen, a page at a time: each with its script, the events it listens to, whether it is enabled, whether it runs synchronously or asynchronously, who it runs as by display name, and the projects (by key) and issue types it keeps to. Optionally only those on an event or running a script. ${ADMINS}`,
    inputSchema: z.object(schemas.listListeners),
  }, async (args) => respond(() => listListeners(args), 'Error listing the Power Scripts listeners'));

  tools.registerTool('powerscripts_listScheduledJobs', {
    description: `List the SIL scripts Power Scripts runs on a schedule in the ${context.instanceType}, a page at a time: each job with its script, its schedule as Jira describes it, when it next runs (server time), who it runs as by display name, and how many arguments it passes (their values are left out). With a job id, that job with its cron expression or interval and whether it runs only once. ${ADMINS}`,
    inputSchema: z.object(schemas.listScheduledJobs),
  }, async (args) => respond(() => listScheduledJobs(args), 'Error listing the Power Scripts scheduled jobs'));

  tools.registerTool('powerscripts_listIssuePanels', {
    description: `List Power Scripts' issue panels in the ${context.instanceType}, the panels a SIL script fills in on the issue view, a page at a time: each with its name, project (by key), issue types, script and side of the page, and whether the panels show to people who aren't signed in. Optionally only a project's, or those running a script. ${ADMINS}`,
    inputSchema: z.object(schemas.listIssuePanels),
  }, async (args) => respond(() => listIssuePanels(args), 'Error listing the Power Scripts issue panels'));

  tools.registerTool('powerscripts_listLiveFields', {
    description: `List Power Scripts' Live Fields in the ${context.instanceType}, the SIL scripts that change fields on issue screens as people fill them in, a page at a time: each with its name, description, script, the projects and project categories it applies in or whether it applies everywhere, and where it runs (Jira Core, the Service Desk Customer Portal). Optionally only those that apply in a project, or that run a script. ${ADMINS}`,
    inputSchema: z.object(schemas.listLiveFields),
  }, async (args) => respond(() => listLiveFields(args), 'Error listing the Power Scripts Live Fields'));

  tools.registerTool('powerscripts_getWorkflowScripts', {
    description: `Read the workflow a project uses for an issue type in the ${context.instanceType}, as Power Scripts' Workflow Viewer shows it: the workflow and scheme names and each transition with its from and to statuses, screen, conditions (groups of alternatives kept as such), validators and post functions, Jira's described in words and Power Scripts' SIL ones with their script, plus every SIL script the workflow runs. Optionally its draft, or only some transitions. ${ADMINS}`,
    inputSchema: z.object(schemas.getWorkflowScripts),
  }, async (args) => respond(() => getWorkflowScripts(args), 'Error reading the workflow\'s scripts'));
}
