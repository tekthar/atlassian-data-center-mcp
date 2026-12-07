import { z } from 'zod';
import { respond, type PolicyRegistrar, type ToolCatalog } from '@atlassian-dc-mcp/common';
import { OpenAPI } from '../jira-client/core/OpenAPI.js';
import { MyselfService } from '../jira-client/index.js';
import { JIRA_ADMIN_PERMISSIONS as ADMIN } from '../permissions.js';
import { asRecord, type JiraToolContext } from '../tools/context.js';
import { openInBrowser } from './open-browser.js';
import { AdminSession, readAdminSettings, type AdminStatus } from './session.js';
import { WorkflowAdmin, type RuleKind } from './workflows.js';

/*
 * Jira administration that needs Jira's admin pages, which a token can't open: they ask for the administrator's
 * password ("Administrator Access") first. The tools are elevated: run one without a session and it asks the person
 * for one itself, opening a one-time approval page in their browser where they type their password; the agent never
 * sees it. They are offered through the tool search to Jira administrators, and never to sandboxed code.
 */

const WORKFLOWS = 'jira_admin_workflows';
const elevated = (access: 'read' | 'write' | 'destructive', anyOfPermissions: readonly string[] = ADMIN) => ({ toolset: WORKFLOWS, access, anyOfPermissions, elevated: true });

export const ADMIN_CATALOG: ToolCatalog = {
  toolsets: {
    jira_admin: { description: 'The short administrator session that elevated tools ask a person to approve: ask for it up front, check it, end it', default: false },
    [WORKFLOWS]: { description: 'Workflows and their transitions\' conditions, validators and post functions, through Jira\'s admin pages (elevated: needs a Jira administrator\'s approval)', default: false },
  },
  tools: {
    jira_requestAdminAccess: { toolset: 'jira_admin', access: 'write', anyOfPermissions: ADMIN },
    jira_getAdminAccess: { toolset: 'jira_admin', access: 'read' },
    jira_endAdminAccess: { toolset: 'jira_admin', access: 'write', anyOfPermissions: ADMIN },
    jira_getWorkflowDefinition: elevated('read'),
    jira_getWorkflowRuleTypes: elevated('read'),
    jira_addWorkflowRule: elevated('write'),
    // Rules live on inactive workflows only, and a deleted one can be added again, so this is an edit, not a loss.
    jira_deleteWorkflowRule: elevated('write'),
    jira_createWorkflow: elevated('write'),
    jira_copyWorkflow: elevated('write'),
    jira_updateWorkflow: elevated('write'),
    jira_importWorkflowXml: elevated('write', ['SYSTEM_ADMIN']),
    jira_deleteWorkflow: elevated('destructive'),
  },
};

/** How long an elevated tool waits for the person inside one call; clients usually allow a call 60 seconds. */
export const APPROVAL_WAIT_MS = 40_000;

const ELEVATED = 'Elevated: needs Jira administrator access. Without a session it asks the person for one (the approval page opens in their browser) and waits up to 40 seconds; if they haven\'t approved by then, it says so: tell them the code, then call it again with the same arguments.';
const RULE_KINDS = ['condition', 'validator', 'postFunction'] as const;

/** The site's address: the REST base without its /rest suffix. */
const siteBase = () => OpenAPI.BASE.replace(/\/+$/, '').replace(/\/rest$/, '');

let account: string | undefined;
async function tokenAccount(): Promise<string> {
  account ??= String(asRecord(await MyselfService.getUser()).name ?? '');
  if (!account) throw new Error('Jira didn\'t say which account the token belongs to.');
  return account;
}

function waitingStep(status: AdminStatus): string {
  const where = status.openedInBrowser ? 'The approval page is open in their browser' : `Give them the link ${status.approvalUrl}`;
  return `${where}. Tell them the code ${status.code} and what you need administrator access for; they check the code and type their Jira password there, which never reaches you.`;
}

function nextStep(status: AdminStatus): string {
  switch (status.state) {
    case 'waiting': return `${waitingStep(status)} Then call jira_getAdminAccess with waitSeconds, or the admin tool again.`;
    case 'active': return `Admin tools work until ${status.activeUntil}. End it with jira_endAdminAccess as soon as the task is done.`;
    case 'ended': return 'No session. Elevated tools ask for a new one when they run.';
    default: return 'No session yet. Elevated tools ask for one when they run.';
  }
}

const withNext = (status: AdminStatus) => ({ ...status, next: nextStep(status) });

/**
 * Runs an elevated action: at once in an active session, otherwise after asking the person for one and waiting a
 * while. When they haven't approved yet, nothing runs and the reply says how to carry on.
 */
export function gated<T>(session: AdminSession, purpose: string, action: () => Promise<T>, waitMs = APPROVAL_WAIT_MS) {
  return async () => {
    const status = await session.ready(`Workflow administration, starting with: ${purpose}`, waitMs);
    if (status.state === 'active') return action();
    const next = status.state === 'waiting'
      ? `Nothing was done yet: the person hasn't approved. ${waitingStep(status)} Then call this tool again with the same arguments.`
      : `Nothing was done: ${status.endReason ?? 'no session.'} Calling this tool again asks the person once more.`;
    return { done: false, approvalRequired: true, state: status.state, code: status.code, approvalUrl: status.approvalUrl, openedInBrowser: status.openedInBrowser, approveBy: status.approveBy, next };
  };
}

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
  const settings = readAdminSettings();
  const session = new AdminSession({ siteBase, account: tokenAccount, settings, openBrowser: (url) => openInBrowser(url) });
  const workflows = new WorkflowAdmin(session, { allowScriptedRules: settings.allowScriptedRules });
  registerSessionTools(tools, context, session);
  registerWorkflowReadTools(tools, context, session, workflows);
  registerWorkflowRuleTools(tools, context, session, workflows);
  registerWorkflowChangeTools(tools, context, session, workflows);
}

function registerSessionTools(tools: PolicyRegistrar, context: JiraToolContext, session: AdminSession): void {
  tools.registerTool('jira_requestAdminAccess', {
    description: `Ask the person up front for a short Jira administrator session on the ${context.instanceType}, for Jira's admin pages, which a token can't open. Elevated tools ask for one themselves when they run, so call this only to ask for a longer session before a series of changes, or to say what the whole task is for. Opens a one-time approval page in the person's browser and returns its link and a code: tell them the code. They type their own Jira password there; it never reaches you. The session is the token's own account and lasts at most the minutes asked for.`,
    inputSchema: z.object(adminSchemas.request),
  }, async ({ purpose, minutes }) => respond(async () => withNext(await session.request(purpose, minutes)), 'Error asking for administrator access'));

  tools.registerTool('jira_getAdminAccess', {
    description: `The administrator session's state on the ${context.instanceType}: waiting for the person, active until when and how many minutes are left, or ended and why. With checkJira, asks Jira whether its admin pages still open, since Jira can end the session on its own.`,
    inputSchema: z.object(adminSchemas.status),
  }, async (options) => respond(async () => withNext(await session.status(options)), 'Error reading the administrator session'));

  tools.registerTool('jira_endAdminAccess', {
    description: `End the administrator session on the ${context.instanceType} now: drops "Administrator Access", signs the session out and closes the approval page. Call it as soon as the admin task is done.`,
    inputSchema: z.object({}),
  }, async () => respond(async () => withNext(await session.end('Ended on request.')), 'Error ending the administrator session'));
}

function registerWorkflowReadTools(tools: PolicyRegistrar, context: JiraToolContext, session: AdminSession, workflows: WorkflowAdmin): void {
  tools.registerTool('jira_getWorkflowDefinition', {
    description: `Read a workflow on the ${context.instanceType} from its XML export: steps with their status ids, and every transition with its conditions, validators and post functions, by type and settings. Rule indexes are what jira_deleteWorkflowRule takes. With includeXml, also the OSWorkflow XML itself. For statuses and transitions alone, jira_getWorkflow needs no approval. ${ELEVATED}`,
    inputSchema: z.object({ ...adminSchemas.workflow, includeXml: z.boolean().optional().describe('Also return the workflow\'s XML') }),
  }, async ({ workflowName, includeXml }) => respond(gated(session, `read the workflow "${workflowName}"`, async () => ({
    ...(await workflows.describe(workflowName)), ...(includeXml ? { xml: await workflows.exportXml(workflowName) } : {}),
  })), 'Error reading the workflow'));

  tools.registerTool('jira_getWorkflowRuleTypes', {
    description: `List the condition, validator or post function types Jira offers for a transition on the ${context.instanceType}: Jira's own and those of installed apps such as ScriptRunner and JMWE, each with the type key jira_addWorkflowRule takes. ${ELEVATED}`,
    inputSchema: z.object(adminSchemas.transition),
  }, async ({ kind, ...ref }) => respond(gated(session, `list the ${kind} types of "${ref.workflowName}"`, () => workflows.ruleTypes(kind as RuleKind, ref)), 'Error listing rule types'));
}

function registerWorkflowRuleTools(tools: PolicyRegistrar, context: JiraToolContext, session: AdminSession, workflows: WorkflowAdmin): void {
  tools.registerTool('jira_addWorkflowRule', {
    description: `Add a condition, validator or post function to a transition of an inactive workflow on the ${context.instanceType}, by type key from jira_getWorkflowRuleTypes. A type without settings is added at once. For a type with settings, call first without params: nothing is added (done: false), and the reply lists the settings fields; then call again with params naming each field. Returns the transition's rules of that kind afterwards. Types and settings that run scripts are refused unless an administrator allowed them. ${ELEVATED}`,
    inputSchema: z.object({
      ...adminSchemas.transition,
      type: z.string().min(3).describe('The type key, e.g. com.atlassian.jira.plugin.system.workflow:onlyassignee-condition'),
      params: z.record(z.string(), z.string()).optional().describe('The settings fields, by field name, for a type that has settings'),
    }),
  }, async ({ kind, type, params, ...ref }) => respond(gated(session, `add a ${kind} to "${ref.workflowName}"`, () => workflows.addRule(kind as RuleKind, ref, type, params)), 'Error adding the workflow rule'));

  tools.registerTool('jira_deleteWorkflowRule', {
    description: `Delete a condition, validator or post function from a transition of an inactive workflow on the ${context.instanceType}, by its index from jira_getWorkflowDefinition. Jira's own post functions that every transition needs can't be deleted. ${ELEVATED}`,
    inputSchema: z.object({ ...adminSchemas.transition, index: z.string().regex(/^\d+(\.\d+)*$/).describe('The rule\'s index, e.g. "1", or "2.1" for a condition inside a group') }),
  }, async ({ kind, index, ...ref }) => respond(gated(session, `delete a ${kind} from "${ref.workflowName}"`, () => workflows.deleteRule(kind as RuleKind, ref, index)), 'Error deleting the workflow rule'));
}

function registerWorkflowChangeTools(tools: PolicyRegistrar, context: JiraToolContext, session: AdminSession, workflows: WorkflowAdmin): void {
  tools.registerTool('jira_createWorkflow', {
    description: `Create an empty workflow on the ${context.instanceType}: one step and the create transition. Add statuses and transitions in Jira's workflow designer, or build the whole workflow as XML with jira_importWorkflowXml. ${ELEVATED}`,
    inputSchema: z.object({ name: z.string().min(1).max(255).describe('The new workflow\'s name; ASCII characters only'), description: z.string().max(1000).optional() }),
  }, async ({ name, description }) => respond(gated(session, `create the workflow "${name}"`, () => workflows.create(name, description)), 'Error creating the workflow'));

  tools.registerTool('jira_copyWorkflow', {
    description: `Copy a workflow on the ${context.instanceType} under a new name, with its steps, transitions and rules. The copy is inactive until a workflow scheme uses it, so it is the safe place to change an active workflow. ${ELEVATED}`,
    inputSchema: z.object({ ...adminSchemas.workflow, newName: z.string().min(1).max(255).describe('The copy\'s name'), description: z.string().max(1000).optional() }),
  }, async ({ workflowName, newName, description }) => respond(gated(session, `copy the workflow "${workflowName}"`, () => workflows.copy(workflowName, newName, description)), 'Error copying the workflow'));

  tools.registerTool('jira_updateWorkflow', {
    description: `Rename a workflow on the ${context.instanceType} or change its description. ${ELEVATED}`,
    inputSchema: z.object({ ...adminSchemas.workflow, newName: z.string().min(1).max(255).optional(), description: z.string().max(1000).optional() }),
  }, async ({ workflowName, newName, description }) => respond(gated(session, `update the workflow "${workflowName}"`, () => workflows.update(workflowName, { newName, description })), 'Error updating the workflow'));

  tools.registerTool('jira_importWorkflowXml', {
    description: `Create a workflow on the ${context.instanceType} from OSWorkflow XML, such as an export from jira_getWorkflowDefinition with includeXml that you changed. XML whose rules run inline code (script text, Groovy, BeanShell) is refused before anything is sent, unless an administrator allowed scripted rules. Jira lets only system administrators import. ${ELEVATED}`,
    inputSchema: z.object({ name: z.string().min(1).max(255).describe('The new workflow\'s name'), xml: z.string().min(20).describe('The workflow\'s OSWorkflow XML'), description: z.string().max(1000).optional() }),
  }, async ({ name, xml, description }) => respond(gated(session, `import the workflow "${name}"`, () => workflows.importXml(name, xml, description)), 'Error importing the workflow'));

  tools.registerTool('jira_deleteWorkflow', {
    description: `Delete a workflow on the ${context.instanceType}. Jira allows it only for an inactive workflow that no workflow scheme uses, and nothing undoes it: export it first with jira_getWorkflowDefinition and includeXml. ${ELEVATED}`,
    inputSchema: z.object(adminSchemas.workflow),
  }, async ({ workflowName }) => respond(gated(session, `delete the workflow "${workflowName}"`, () => workflows.remove(workflowName)), 'Error deleting the workflow'));
}
