import { z } from 'zod';
import { respond, type PolicyRegistrar, type ToolCatalog } from '@atlassian-dc-mcp/common';
import { OpenAPI } from '../jira-client/core/OpenAPI.js';
import { MyselfService } from '../jira-client/index.js';
import { asRecord, type JiraToolContext } from '../tools/context.js';
import { AdminSession, readAdminSettings, type AdminStatus } from './session.js';
import { WorkflowAdmin, type RuleKind } from './workflows.js';

/*
 * Jira administration that needs Jira's admin pages, which a token can't open: they ask for the administrator's
 * password ("Administrator Access") first. A person approves a short session with their password on a local page;
 * the agent never sees it. Both toolsets are off and stay out of the tool search until TOOLSETS names them.
 */

const ADMIN = ['ADMINISTER', 'SYSTEM_ADMIN'];

export const ADMIN_CATALOG: ToolCatalog = {
  toolsets: {
    jira_admin: { description: 'A short administrator session a person approves with their password, for Jira admin pages a token can\'t open', default: false, gateway: false },
    jira_admin_workflows: { description: 'Create, copy, edit, import, export and delete workflows, and their transitions\' conditions, validators and post functions, in an approved administrator session', default: false, gateway: false },
  },
  tools: {
    jira_requestAdminAccess: { toolset: 'jira_admin', access: 'write', anyOfPermissions: ADMIN },
    jira_getAdminAccess: { toolset: 'jira_admin', access: 'read' },
    jira_endAdminAccess: { toolset: 'jira_admin', access: 'write', anyOfPermissions: ADMIN },
    jira_getWorkflowDefinition: { toolset: 'jira_admin_workflows', access: 'read' },
    jira_getWorkflowRuleTypes: { toolset: 'jira_admin_workflows', access: 'read' },
    jira_addWorkflowRule: { toolset: 'jira_admin_workflows', access: 'write', anyOfPermissions: ADMIN },
    jira_deleteWorkflowRule: { toolset: 'jira_admin_workflows', access: 'destructive', anyOfPermissions: ADMIN },
    jira_createWorkflow: { toolset: 'jira_admin_workflows', access: 'write', anyOfPermissions: ADMIN },
    jira_copyWorkflow: { toolset: 'jira_admin_workflows', access: 'write', anyOfPermissions: ADMIN },
    jira_updateWorkflow: { toolset: 'jira_admin_workflows', access: 'write', anyOfPermissions: ADMIN },
    jira_importWorkflowXml: { toolset: 'jira_admin_workflows', access: 'write', anyOfPermissions: ['SYSTEM_ADMIN'] },
    jira_deleteWorkflow: { toolset: 'jira_admin_workflows', access: 'destructive', anyOfPermissions: ADMIN },
  },
};

const NEEDS_SESSION = 'Needs an approved administrator session: ask with jira_requestAdminAccess first.';
const RULE_KINDS = ['condition', 'validator', 'postFunction'] as const;

/** The site's address: the REST base without its /rest suffix. */
const siteBase = () => OpenAPI.BASE.replace(/\/+$/, '').replace(/\/rest$/, '');

let account: string | undefined;
async function tokenAccount(): Promise<string> {
  account ??= String(asRecord(await MyselfService.getUser()).name ?? '');
  if (!account) throw new Error('Jira didn\'t say which account the token belongs to.');
  return account;
}

function nextStep(status: AdminStatus): string {
  switch (status.state) {
    case 'waiting': return `Give the person the approval link and the code ${status.code}. They check the code, type their Jira password in their own browser and approve; the password never reaches you. Then call jira_getAdminAccess with waitSeconds to see when it's active.`;
    case 'active': return `Admin tools work until ${status.activeUntil}. End it with jira_endAdminAccess as soon as the task is done.`;
    case 'ended': return 'No session. Ask for a new one with jira_requestAdminAccess if the task needs it.';
    default: return 'No session yet. Ask for one with jira_requestAdminAccess.';
  }
}

const withNext = (status: AdminStatus) => ({ ...status, next: nextStep(status) });

export const adminSchemas = {
  request: {
    purpose: z.string().min(10).max(300).describe('What the session is for, shown to the person on the approval page, e.g. "Add an Only Assignee condition to the Start transition of the Support workflow"'),
    minutes: z.number().int().min(1).max(480).optional().describe('How long the session may last. Capped by JIRA_ADMIN_ACCESS_MINUTES, which is also the default (10 unless set)'),
  },
  status: {
    waitSeconds: z.number().int().min(0).max(50).optional().describe('While the person hasn\'t approved yet, wait up to this long for them. Clients usually give a tool call 60 seconds, so ask again rather than wait longer'),
    checkJira: z.boolean().optional().describe('Ask Jira whether its admin pages still open for the session'),
  },
  workflow: { workflowName: z.string().min(1).describe('The workflow\'s name, as Jira lists it') },
  transition: {
    workflowName: z.string().min(1).describe('The workflow\'s name, as Jira lists it'),
    transitionId: z.number().int().min(1).describe('The transition\'s id, from jira_getWorkflowDefinition'),
    kind: z.enum(RULE_KINDS).describe('condition, validator or postFunction'),
  },
};

export function registerAdminTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  const session = new AdminSession({ siteBase, account: tokenAccount, settings: readAdminSettings() });
  registerSessionTools(tools, context, session);
  registerWorkflowReadTools(tools, context, new WorkflowAdmin(session));
  registerWorkflowRuleTools(tools, context, new WorkflowAdmin(session));
  registerWorkflowChangeTools(tools, context, new WorkflowAdmin(session));
}

function registerSessionTools(tools: PolicyRegistrar, context: JiraToolContext, session: AdminSession): void {
  tools.registerTool('jira_requestAdminAccess', {
    description: `Ask the person for a short Jira administrator session on the ${context.instanceType}, for admin pages a token can't open, such as workflow conditions. Returns a link to a one-time page on this computer and a code: give both to the person. They check the code and type their own Jira password there; it never reaches you. The session is the token's own account, lasts at most the minutes asked for, and ends sooner with jira_endAdminAccess. Ask once per task, and say what it is for.`,
    inputSchema: z.object(adminSchemas.request),
  }, async ({ purpose, minutes }) => respond(async () => withNext(await session.request(purpose, minutes)), 'Error asking for administrator access'));

  tools.registerTool('jira_getAdminAccess', {
    description: `The administrator session's state on the ${context.instanceType}: waiting for the person, active until when and how many minutes are left, or ended and why. With checkJira, asks Jira whether its admin pages still open, since Jira can end the session on its own.`,
    inputSchema: z.object(adminSchemas.status),
  }, async (options) => respond(async () => withNext(await session.status(options)), 'Error reading the administrator session'));

  tools.registerTool('jira_endAdminAccess', {
    description: `End the administrator session on the ${context.instanceType} now: drops "Administrator Access", signs the session out and closes the approval link. Call it as soon as the admin task is done.`,
    inputSchema: z.object({}),
  }, async () => respond(async () => withNext(await session.end('Ended on request.')), 'Error ending the administrator session'));
}

function registerWorkflowReadTools(tools: PolicyRegistrar, context: JiraToolContext, workflows: WorkflowAdmin): void {
  tools.registerTool('jira_getWorkflowDefinition', {
    description: `Read a workflow on the ${context.instanceType} from its XML export: steps with their status ids, and every transition with its conditions, validators and post functions, by type and settings. Rule indexes are what jira_deleteWorkflowRule takes. With includeXml, also the OSWorkflow XML itself. ${NEEDS_SESSION}`,
    inputSchema: z.object({ ...adminSchemas.workflow, includeXml: z.boolean().optional().describe('Also return the workflow\'s XML') }),
  }, async ({ workflowName, includeXml }) => respond(async () => ({
    ...(await workflows.describe(workflowName)), ...(includeXml ? { xml: await workflows.exportXml(workflowName) } : {}),
  }), 'Error reading the workflow'));

  tools.registerTool('jira_getWorkflowRuleTypes', {
    description: `List the condition, validator or post function types Jira offers for a transition on the ${context.instanceType}: Jira's own and those of installed apps such as ScriptRunner and JMWE, each with the type key jira_addWorkflowRule takes. ${NEEDS_SESSION}`,
    inputSchema: z.object(adminSchemas.transition),
  }, async ({ kind, ...ref }) => respond(() => workflows.ruleTypes(kind as RuleKind, ref), 'Error listing rule types'));
}

function registerWorkflowRuleTools(tools: PolicyRegistrar, context: JiraToolContext, workflows: WorkflowAdmin): void {
  tools.registerTool('jira_addWorkflowRule', {
    description: `Add a condition, validator or post function to a transition of an inactive workflow on the ${context.instanceType}, by type key from jira_getWorkflowRuleTypes. A type without settings is added at once. For a type with settings, call first without params: nothing is added, and the reply lists the settings fields; then call again with params naming each field. Returns the transition's rules of that kind afterwards. ${NEEDS_SESSION}`,
    inputSchema: z.object({
      ...adminSchemas.transition,
      type: z.string().min(3).describe('The type key, e.g. com.atlassian.jira.plugin.system.workflow:onlyassignee-condition'),
      params: z.record(z.string(), z.string()).optional().describe('The settings fields, by field name, for a type that has settings'),
    }),
  }, async ({ kind, type, params, ...ref }) => respond(() => workflows.addRule(kind as RuleKind, ref, type, params), 'Error adding the workflow rule'));

  tools.registerTool('jira_deleteWorkflowRule', {
    description: `Delete a condition, validator or post function from a transition of an inactive workflow on the ${context.instanceType}, by its index from jira_getWorkflowDefinition. Jira's own post functions that every transition needs can't be deleted. ${NEEDS_SESSION}`,
    inputSchema: z.object({ ...adminSchemas.transition, index: z.string().regex(/^\d+(\.\d+)*$/).describe('The rule\'s index, e.g. "1", or "2.1" for a condition inside a group') }),
  }, async ({ kind, index, ...ref }) => respond(() => workflows.deleteRule(kind as RuleKind, ref, index), 'Error deleting the workflow rule'));
}

function registerWorkflowChangeTools(tools: PolicyRegistrar, context: JiraToolContext, workflows: WorkflowAdmin): void {
  tools.registerTool('jira_createWorkflow', {
    description: `Create an empty workflow on the ${context.instanceType}: one step and the create transition. Add statuses and transitions in Jira's workflow designer, or build the whole workflow as XML with jira_importWorkflowXml. ${NEEDS_SESSION}`,
    inputSchema: z.object({ name: z.string().min(1).max(255).describe('The new workflow\'s name; ASCII characters only'), description: z.string().max(1000).optional() }),
  }, async ({ name, description }) => respond(() => workflows.create(name, description), 'Error creating the workflow'));

  tools.registerTool('jira_copyWorkflow', {
    description: `Copy a workflow on the ${context.instanceType} under a new name, with its steps, transitions and rules. The copy is inactive until a workflow scheme uses it, so it is the safe place to change an active workflow. ${NEEDS_SESSION}`,
    inputSchema: z.object({ ...adminSchemas.workflow, newName: z.string().min(1).max(255).describe('The copy\'s name'), description: z.string().max(1000).optional() }),
  }, async ({ workflowName, newName, description }) => respond(() => workflows.copy(workflowName, newName, description), 'Error copying the workflow'));

  tools.registerTool('jira_updateWorkflow', {
    description: `Rename a workflow on the ${context.instanceType} or change its description. ${NEEDS_SESSION}`,
    inputSchema: z.object({ ...adminSchemas.workflow, newName: z.string().min(1).max(255).optional(), description: z.string().max(1000).optional() }),
  }, async ({ workflowName, newName, description }) => respond(() => workflows.update(workflowName, { newName, description }), 'Error updating the workflow'));

  tools.registerTool('jira_importWorkflowXml', {
    description: `Create a workflow on the ${context.instanceType} from OSWorkflow XML, such as an export from jira_getWorkflowDefinition with includeXml that you changed. XML whose rules run inline code (script text, Groovy, BeanShell) is refused before anything is sent. Jira lets only system administrators import. ${NEEDS_SESSION}`,
    inputSchema: z.object({ name: z.string().min(1).max(255).describe('The new workflow\'s name'), xml: z.string().min(20).describe('The workflow\'s OSWorkflow XML'), description: z.string().max(1000).optional() }),
  }, async ({ name, xml, description }) => respond(() => workflows.importXml(name, xml, description), 'Error importing the workflow'));

  tools.registerTool('jira_deleteWorkflow', {
    description: `Delete a workflow on the ${context.instanceType}. Jira allows it only for an inactive workflow that no workflow scheme uses, and nothing undoes it: export it first with jira_getWorkflowDefinition and includeXml. ${NEEDS_SESSION}`,
    inputSchema: z.object(adminSchemas.workflow),
  }, async ({ workflowName }) => respond(() => workflows.remove(workflowName), 'Error deleting the workflow'));
}
