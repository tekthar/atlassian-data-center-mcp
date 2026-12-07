import { z } from 'zod';
import { respond, type PolicyRegistrar, type ToolCatalog } from '@atlassian-dc-mcp/common';
import { JIRA_ADMIN_PERMISSIONS } from '../permissions.js';
import type { JiraToolContext } from './context.js';
import {
  addWorkflowStatus, discardWorkflowDraft, publishWorkflowDraft, removeWorkflowStatus, STATUS_CATEGORIES, updateStatus,
} from './workflow-edit-statuses.js';
import { addWorkflowTransition, deleteWorkflowTransition, updateWorkflowTransition } from './workflow-edit-transitions.js';

/*
 * Editing a workflow's statuses and transitions, and an active workflow's draft, with the token through Jira's
 * workflow designer: no administrator session needed. Conditions, validators and post functions are only on Jira's
 * admin pages, so they are in jira_admin_workflows, whose tools ask a person to approve an administrator session.
 */

const TOOLSET = 'jira_admin_workflow_designer';
const admin = (access: 'write' | 'destructive') => ({ toolset: TOOLSET, access, anyOfPermissions: JIRA_ADMIN_PERMISSIONS });

export const WORKFLOW_EDITOR_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Edit a workflow\'s statuses and transitions, and publish or discard an active workflow\'s draft, with your own token through Jira\'s workflow designer (Jira administrators). Conditions, validators and post functions are in jira_admin_workflows',
      default: false,
    },
  },
  tools: {
    jira_addWorkflowStatus: admin('write'),
    jira_updateStatus: admin('write'),
    jira_removeWorkflowStatus: admin('destructive'),
    jira_addWorkflowTransition: admin('write'),
    jira_updateWorkflowTransition: admin('write'),
    jira_deleteWorkflowTransition: admin('destructive'),
    // Jira keeps no copy of the published workflow it replaces, so publishing can't be undone.
    jira_publishWorkflowDraft: admin('destructive'),
    jira_discardWorkflowDraft: admin('destructive'),
  },
};

const workflowName = z.string().min(1).describe('Exact name of the workflow, as jira_getProjectWorkflowScheme lists it; names are case-sensitive');
const status = (what: string) => z.string().min(1).describe(`${what}: a status id, or its name as jira_getWorkflow lists it`);
const transitionId = z.number().int().min(1).describe('The transition\'s id, from jira_getWorkflow');
const category = z.enum(STATUS_CATEGORIES);
const screenId = z.number().int().min(1).describe('Id of the screen the transition shows, from Jira\'s screens administration');

export const workflowEditorSchemas = {
  addStatus: {
    workflowName,
    status: status('An existing status to add').optional(),
    newStatus: z.object({
      name: z.string().min(1).max(60),
      description: z.string().max(1000).optional(),
      category: category.describe('To Do, In Progress or Done'),
    }).optional().describe('A status to create, for every workflow to use, and add here. Give this or status, not both'),
    globalTransition: z.boolean().optional().describe('Also add a transition that every status can take to this one (default false)'),
  },
  updateStatus: {
    workflowName,
    status: status('The status to change'),
    name: z.string().min(1).max(60).optional(),
    description: z.string().max(1000).optional(),
    category: category.optional(),
  },
  removeStatus: { workflowName, status: status('The status to remove') },
  addTransition: {
    workflowName,
    kind: z.enum(['normal', 'global', 'looped']).describe('normal: from one status to another; global: from every status to one; looped: from any status back to itself'),
    name: z.string().min(1).max(255),
    description: z.string().max(1000).optional(),
    from: status('For a normal transition, the status it leaves from').optional(),
    to: status('For a normal or global transition, the status it goes to').optional(),
    screenId: screenId.optional(),
  },
  updateTransition: {
    workflowName,
    transitionId,
    name: z.string().min(1).max(255).optional(),
    description: z.string().max(1000).optional(),
    screenId: screenId.nullable().optional().describe('The screen to show, or null for none; left out, the screen stays'),
    to: status('For a normal transition, the new status it goes to').optional(),
    addFrom: status('For a normal transition, another status it also leaves from').optional(),
    moveFrom: z.object({ from: status('The status it leaves from now'), to: status('The status it should leave from instead') })
      .optional().describe('For a normal transition, move one of the statuses it leaves from'),
  },
  deleteTransition: {
    workflowName,
    transitionId,
    from: status('For a normal transition that leaves from several statuses, the one to remove it from').optional(),
  },
  publishDraft: {
    workflowName,
    ignoreProblems: z.boolean().optional().describe('Publish even when the designer finds a critical problem (default false)'),
  },
  discardDraft: { workflowName },
};

const DRAFTS = 'An active workflow is changed in its draft, which Jira creates on the first change; projects keep the published workflow until jira_publishWorkflowDraft. An inactive workflow is changed directly.';
const CONFIRMED = 'The change is read back from the workflow before the tool answers, with the problems Jira\'s diagram editor would show.';

function registerStatusTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('jira_addWorkflowStatus', {
    description: `Add a status to a workflow on the ${context.instanceType}: an existing one by id or name (see jira_getStatuses), or a new one created with newStatus. Add transitions to and from it with jira_addWorkflowTransition. ${DRAFTS} ${CONFIRMED}`,
    inputSchema: z.object(workflowEditorSchemas.addStatus),
  }, async ({ workflowName: name, ...options }) => respond(() => addWorkflowStatus(name, options), 'Error adding the status'));

  tools.registerTool('jira_updateStatus', {
    description: `Rename a status on the ${context.instanceType}, or change its description or category. Statuses are shared, so this changes it in every workflow that uses it; the workflow named is where to find it. ${CONFIRMED}`,
    inputSchema: z.object(workflowEditorSchemas.updateStatus),
  }, async ({ workflowName: name, status: target, ...changes }) => respond(() => updateStatus(name, target, changes), 'Error changing the status'));

  tools.registerTool('jira_removeWorkflowStatus', {
    description: `Remove a status from a workflow on the ${context.instanceType}, with the transitions to and from it. Jira refuses while issues are in the status (in the projects using the workflow) or when it is the status issues start in. ${DRAFTS} ${CONFIRMED}`,
    inputSchema: z.object(workflowEditorSchemas.removeStatus),
  }, async ({ workflowName: name, status: target }) => respond(() => removeWorkflowStatus(name, target), 'Error removing the status'));
}

function registerTransitionTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('jira_addWorkflowTransition', {
    description: `Add a transition to a workflow on the ${context.instanceType}: normal (from one status to another), global (every status can take it to one status) or looped (any status back to itself). Answers its new id. Add conditions, validators and post functions to it with jira_addWorkflowRule. ${DRAFTS} ${CONFIRMED}`,
    inputSchema: z.object(workflowEditorSchemas.addTransition),
  }, async ({ workflowName: name, ...transition }) => respond(() => addWorkflowTransition(name, transition), 'Error adding the transition'));

  tools.registerTool('jira_updateWorkflowTransition', {
    description: `Change a transition of a workflow on the ${context.instanceType}: its name, description or screen; for a normal transition also the status it goes to, another status it also leaves from (addFrom), or one status it leaves from swapped for another (moveFrom). Conditions, validators and post functions stay. ${DRAFTS} ${CONFIRMED}`,
    inputSchema: z.object(workflowEditorSchemas.updateTransition),
  }, async ({ workflowName: name, transitionId: id, ...changes }) => respond(() => updateWorkflowTransition(name, id, changes), 'Error changing the transition'));

  tools.registerTool('jira_deleteWorkflowTransition', {
    description: `Delete a transition from a workflow on the ${context.instanceType}, with its conditions, validators and post functions. For a normal transition that leaves from several statuses, give from to remove it from one of them. ${DRAFTS} ${CONFIRMED}`,
    inputSchema: z.object(workflowEditorSchemas.deleteTransition),
  }, async ({ workflowName: name, transitionId: id, from }) => respond(() => deleteWorkflowTransition(name, id, from), 'Error deleting the transition'));
}

function registerDraftTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('jira_publishWorkflowDraft', {
    description: `Publish an active workflow's draft on the ${context.instanceType}: every project that uses the workflow switches to it at once, and Jira keeps no copy of the version it replaces. Read the draft with jira_getWorkflow and draft true first. Nothing is published while the designer finds a critical problem, unless ignoreProblems is set.`,
    inputSchema: z.object(workflowEditorSchemas.publishDraft),
  }, async ({ workflowName: name, ignoreProblems }) => respond(() => publishWorkflowDraft(name, ignoreProblems), 'Error publishing the draft'));

  tools.registerTool('jira_discardWorkflowDraft', {
    description: `Throw away an active workflow's draft on the ${context.instanceType}, with every change in it. The published workflow stays as it is.`,
    inputSchema: z.object(workflowEditorSchemas.discardDraft),
  }, async ({ workflowName: name }) => respond(() => discardWorkflowDraft(name), 'Error discarding the draft'));
}

export function registerWorkflowEditorTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerStatusTools(tools, context);
  registerTransitionTools(tools, context);
  registerDraftTools(tools, context);
}
