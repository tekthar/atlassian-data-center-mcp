import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import { searchAuditLog } from './audit-log-operations.js';
import { getConnections, getRemoteActions } from './connection-operations.js';
import { getAutomationRule, getAutomationRules } from './rule-operations.js';
import { jwtToolSchemas as schemas } from './schemas.js';

const ADMIN = 'Jira Workflow Toolbox answers Jira administrators only.';

function registerRuleTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('jwt_getAutomationRules', {
    description: `List Jira Workflow Toolbox's automation rules in the ${context.instanceType}, 20 a page: each rule's id, name, whether it is active, has errors or no actions, its trigger and event, and who created and last changed it. Filter by name, active or not, and trigger type. ${ADMIN}`,
    inputSchema: z.object(schemas.getAutomationRules),
  }, async (args) => respond(() => getAutomationRules(args), 'Error listing Jira Workflow Toolbox rules'));

  tools.registerTool('jwt_getAutomationRule', {
    description: `Read one Jira Workflow Toolbox automation rule in the ${context.instanceType}, as the app exports it: its trigger and settings, and its selectors, conditions and actions in order with their settings. Find the id with jwt_getAutomationRules. ${ADMIN}`,
    inputSchema: z.object(schemas.getAutomationRule),
  }, async ({ ruleId }) => respond(() => getAutomationRule(ruleId), 'Error reading Jira Workflow Toolbox rule'));
}

function registerConnectionTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('jwt_getConnections', {
    description: `List the web service connections Jira Workflow Toolbox's functions and rules call in the ${context.instanceType}: name, type, base URL, authentication method and who the calls run as, without tokens or header values. ${ADMIN}`,
    inputSchema: z.object(schemas.getConnections),
  }, async ({ name }) => respond(() => getConnections(name), 'Error listing Jira Workflow Toolbox connections'));

  tools.registerTool('jwt_getRemoteActions', {
    description: `List Jira Workflow Toolbox's remote actions in the ${context.instanceType}: which connection each calls, with which HTTP method, path and parameters. Find connections with jwt_getConnections. ${ADMIN}`,
    inputSchema: z.object(schemas.getRemoteActions),
  }, async ({ name }) => respond(() => getRemoteActions(name), 'Error listing Jira Workflow Toolbox remote actions'));
}

export function registerJwtReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerRuleTools(tools, context);
  registerConnectionTools(tools, context);

  tools.registerTool('jwt_searchAuditLog', {
    description: `Search Jira Workflow Toolbox's audit log in the ${context.instanceType}, newest first, to find out why one of its post-functions, conditions or validators failed or did something on an issue: each entry's time, status, function, issue, user and error, optionally with the expressions it ran and what they evaluated to. Search by issue key, username or function name, by kind, errors only, or dates. ${ADMIN}`,
    inputSchema: z.object(schemas.searchAuditLog),
  }, async (args) => respond(() => searchAuditLog(args), 'Error searching Jira Workflow Toolbox\'s audit log'));
}
