import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getAuditLog, getAuditLogEntry } from './audit-operations.js';
import { cmjToolSchemas as schemas } from './schemas.js';
import { getDeploymentStatus, getSnapshots } from './snapshot-operations.js';

const ADMIN = 'Configuration Manager for Jira answers Jira administrators only.';

function registerAuditTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('cmj_getAuditLog', {
    description: `Read Configuration Manager for Jira's audit log in the ${context.instanceType}: each snapshot created and each snapshot deployed (system, project or project with issues), when, by whom, whether it succeeded or warned or failed, and its message. Newest first, a page at a time; sort by severity to see failures first. Read one entry's details with cmj_getAuditLogEntry. ${ADMIN}`,
    inputSchema: z.object(schemas.getAuditLog),
  }, async (args) => respond(() => getAuditLog(args), 'Error reading Configuration Manager\'s audit log'));

  tools.registerTool('cmj_getAuditLogEntry', {
    description: `Read one Configuration Manager for Jira audit log entry in the ${context.instanceType} with its details: the steps of a snapshot creation or deployment, each with its severity and message, such as which workflows, fields or schemes a deployment added or changed. Search the details' messages for an object's name. Find the entry with cmj_getAuditLog. ${ADMIN}`,
    inputSchema: z.object(schemas.getAuditLogEntry),
  }, async (args) => respond(() => getAuditLogEntry(args), 'Error reading Configuration Manager audit log entry'));
}

export function registerCmjReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerAuditTools(tools, context);

  tools.registerTool('cmj_getSnapshots', {
    description: `List Configuration Manager for Jira's configuration snapshots in the ${context.instanceType}, newest first: each snapshot's id, name, type (system, project or project with issues), status, when it was made, on which Jira version, its projects and issue filter, how many objects and issues it holds, and what it includes. Filter by project, type or name. ${ADMIN}`,
    inputSchema: z.object(schemas.getSnapshots),
  }, async (args) => respond(() => getSnapshots(args), 'Error listing Configuration Manager snapshots'));

  tools.registerTool('cmj_getDeploymentStatus', {
    description: `Check a Configuration Manager for Jira deployment in the ${context.instanceType} by the operation id CMJ answered when it was started through its API: running, succeeded or failed, with the reason it failed. For deployments made in CMJ's pages, read cmj_getAuditLog instead. ${ADMIN}`,
    inputSchema: z.object(schemas.getDeploymentStatus),
  }, async ({ deploymentId }) => respond(() => getDeploymentStatus(deploymentId), 'Error reading Configuration Manager deployment'));
}
