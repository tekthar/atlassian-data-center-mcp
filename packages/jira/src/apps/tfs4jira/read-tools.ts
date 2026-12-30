import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getIssueCheckins, listProjectCheckins } from './checkin-operations.js';
import { DEFAULT_CHECKINS, LISTED_FILES, tfs4jiraToolSchemas as schemas } from './schemas.js';
import { getSynchronizerSetup } from './setup-operations.js';

const CHECKIN = 'its id (a TFVC changeset number or a Git commit hash), whether it is a TFVC changeset or a Git commit, '
  + 'when it was made, its author as Azure DevOps or TFS gives it, its comment, a link to it, its TFVC check-in notes, '
  + `how many files it changed and the first ${LISTED_FILES} with their change (added, edited, renamed, deleted, `
  + 'branched, merged or copied), and the issues its comment names, by key and summary';
const HIDDEN = 'Issues Jira\'s search doesn\'t find for you are counted in issuesNotFound, not named. Mail addresses '
  + 'are replaced. Nothing is synced or rescanned.';
const PERMISSION = 'TFS4JIRA answers only people with the View Development Tools permission in the project, and only '
  + 'once its Synchronizer is set up in Jira.';

export function registerTfs4JiraReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('tfs4jira_getIssueCheckins', {
    description: `List the Azure DevOps and Team Foundation Server check-ins TFS4JIRA links to an issue in the ${context.instanceType}, newest first (${DEFAULT_CHECKINS} unless you say), as its Synchronizer gives them: those whose comment names the issue and those of the work items synced with it, each once with what found it (comment, work item or both), and optionally those of the issue's sub-tasks. Each gives ${CHECKIN}. The issue is read only when Jira shows it to you. ${PERMISSION} ${HIDDEN}`,
    inputSchema: z.object(schemas.getIssueCheckins),
  }, async (args) => respond(() => getIssueCheckins(args), 'Error reading the TFS4JIRA check-ins'));

  tools.registerTool('tfs4jira_listProjectCheckins', {
    description: `List a project's newest Azure DevOps and Team Foundation Server check-ins in the ${context.instanceType} as TFS4JIRA's Synchronizer gives them (${DEFAULT_CHECKINS} unless you say). Each gives ${CHECKIN}. Only for a project you may browse; a check-in is given only when its comment names an issue of the project Jira's search finds for you, and the rest are counted in checkinsHidden. ${PERMISSION} ${HIDDEN}`,
    inputSchema: z.object(schemas.listProjectCheckins),
  }, async (args) => respond(() => listProjectCheckins(args), 'Error listing the TFS4JIRA check-ins'));

  tools.registerTool('tfs4jira_getSynchronizerSetup', {
    description: `Read how TFS4JIRA is set up in the ${context.instanceType}, for Jira administrators: whether the address of its Synchronizer is set, whether the check-ins panel is turned off for every issue, and the projects whose issues show the panel, by key and name; a project you may not browse is counted, not named. The Synchronizer's address and key are never given. Nothing is synced, tested or changed.`,
    inputSchema: z.object(schemas.getSynchronizerSetup),
  }, async () => respond(() => getSynchronizerSetup(), 'Error reading the TFS4JIRA setup'));
}
