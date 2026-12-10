import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getIssueSync, getSyncedIssues } from './pair-operations.js';
import { backboneToolSchemas as schemas } from './schemas.js';
import { getConflicts, getSynchronization, getSynchronizations } from './sync-operations.js';

const ACCESS = 'Backbone answers Jira administrators, and administrators of a synchronized project when Backbone\'s settings let their group use it.';

function registerSynchronizationTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('backbone_getSynchronizations', {
    description: `List Backbone Work Sync's synchronizations in the ${context.instanceType}, each pairing two Jira projects on this or another Jira: its key, name, description, whether it runs across two Jiras, and each side's connector, project, Jira address and last sync. Open one with backbone_getSynchronization for its status and settings. ${ACCESS} Project administrators must name their project.`,
    inputSchema: z.object(schemas.getSynchronizations),
  }, async ({ projectKey }) => respond(() => getSynchronizations(projectKey), 'Error listing Backbone synchronizations'));

  tools.registerTool('backbone_getSynchronization', {
    description: `Read one Backbone Work Sync synchronization in the ${context.instanceType}: everything backbone_getSynchronizations gives, its state (RUNNING, STOPPED, RESTART_REQUIRED, HANDSHAKE and so on), each side's incoming and outgoing route status, details and count of issue and message errors, and each side's settings: the JQL choosing the issues it sends, how often it sends and receives, how issue types are mapped, and which fields are sent, received or both. ${ACCESS}`,
    inputSchema: z.object(schemas.getSynchronization),
  }, async ({ synchronizationKey }) => respond(() => getSynchronization(synchronizationKey), 'Error reading Backbone synchronization'));

  tools.registerTool('backbone_getConflicts', {
    description: `Check a Backbone Work Sync synchronization's configuration in the ${context.instanceType} against both Jiras and list what is wrong: each conflict's level, where in the configuration it is, and the message, such as a field or issue type that no longer exists. ${ACCESS}`,
    inputSchema: z.object(schemas.getConflicts),
  }, async ({ synchronizationKey }) => respond(() => getConflicts(synchronizationKey), 'Error reading Backbone conflicts'));
}

export function registerBackboneReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerSynchronizationTools(tools, context);

  tools.registerTool('backbone_getIssueSync', {
    description: `See which issue a Jira issue in the ${context.instanceType} is synced with by Backbone Work Sync: for each synchronization of its project, the issue on the other side, that side's project and Jira, when they were first synced, and when changes last went out and came in. ${ACCESS}`,
    inputSchema: z.object(schemas.getIssueSync),
  }, async ({ issueKey }) => respond(() => getIssueSync(issueKey), 'Error reading Backbone issue sync'));

  tools.registerTool('backbone_getSyncedIssues', {
    description: `List the issue pairs of a Backbone Work Sync synchronization in the ${context.instanceType}, a page at a time: each issue on one side, its twin on the other, when they were first synced and when changes last went out and came in. Give remoteIssueKey to find the issue paired with one on the other side. Pairs whose issue you may not browse are left out and counted as hidden. ${ACCESS}`,
    inputSchema: z.object(schemas.getSyncedIssues),
  }, async (args) => respond(() => getSyncedIssues(args), 'Error listing Backbone synced issues'));
}
