import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getError, getErrors } from './error-operations.js';
import { exalateToolSchemas as schemas } from './schemas.js';
import { getConnections, getIssueSyncStatus, getSyncQueue, getTriggers } from './sync-operations.js';

const ADMIN = 'Exalate answers it to Jira administrators only.';

function registerTroubleshootingTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('exalate_getErrors', {
    description: `List Exalate's sync errors in the ${context.instanceType}, newest first: each error's type, what it was raised on, when, its details, the local and remote issue keys, the connection and the trigger. Filter by connection, local issue or remote issue. Read one in full with exalate_getError. ${ADMIN}`,
    inputSchema: z.object(schemas.getErrors),
  }, async (args) => respond(() => getErrors(args), 'Error listing Exalate errors'));

  tools.registerTool('exalate_getError', {
    description: `Read one Exalate sync error in the ${context.instanceType}: its type, details, issues, connection and trigger, and optionally its stack trace. Find it with exalate_getErrors. ${ADMIN}`,
    inputSchema: z.object(schemas.getError),
  }, async ({ errorId, withStackTrace }) => respond(() => getError(errorId, withStackTrace), 'Error reading Exalate error'));

  tools.registerTool('exalate_getSyncQueue', {
    description: `Read Exalate's sync queue in the ${context.instanceType}: outgoing changes here waiting to be sent, and incoming changes from the other side waiting to be applied, with each one's status, issue, connection and any error. Filter by connection or issue to see why a change hasn't arrived. ${ADMIN}`,
    inputSchema: z.object(schemas.getSyncQueue),
  }, async ({ direction, ...filters }) => respond(() => getSyncQueue(direction ?? 'both', filters), 'Error reading Exalate\'s sync queue'));
}

export function registerExalateReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerTroubleshootingTools(tools, context);

  tools.registerTool('exalate_getIssueSyncStatus', {
    description: `Check whether a Jira issue is synced by Exalate in the ${context.instanceType}, and how: for each connection, the sync status (synchronized, in progress, waiting for remote, error and so on) and the twin issue on the other side with its key, summary and link. Anyone who may browse the issue can ask.`,
    inputSchema: z.object(schemas.getIssueSyncStatus),
  }, async ({ issueKey }) => respond(() => getIssueSyncStatus(issueKey), 'Error reading Exalate sync status'));

  tools.registerTool('exalate_getConnections', {
    description: `List Exalate's connections in the ${context.instanceType}: each one's name, status, the remote side's type and address, how many issues, comments and attachments it has under sync, whether it has errors, and the last issue synced. Never its credentials. ${ADMIN}`,
    inputSchema: z.object(schemas.getConnections),
  }, async ({ offset, limit }) => respond(() => getConnections(offset, limit), 'Error listing Exalate connections'));

  tools.registerTool('exalate_getTriggers', {
    description: `List Exalate's triggers in the ${context.instanceType}: the JQL that puts issues under sync for each connection, and whether each is active. ${ADMIN}`,
    inputSchema: z.object(schemas.getTriggers),
  }, async ({ connectionId, status }) => respond(() => getTriggers(connectionId, status), 'Error listing Exalate triggers'));
}
