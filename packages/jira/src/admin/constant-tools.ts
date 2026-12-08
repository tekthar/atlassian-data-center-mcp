import { z } from 'zod';
import { respond, type PolicyRegistrar, type ToolCatalog } from '@mcp-dc/common';
import type { JiraToolContext } from '../tools/context.js';
import { ISSUE_CONSTANTS_TOOLSET, issueConstantKind } from '../tools/issue-constants.js';
import { PROJECTS_TOOLSET } from '../tools/project-schemes.js';
import { ELEVATED, elevated, gated } from './gate.js';
import { IssueConstantsAdmin } from './issue-constants.js';
import type { AdminPages } from './pages.js';
import { ProjectSchemeAdmin } from './project-schemes.js';
import type { AdminSession } from './session.js';

/*
 * Elevated tools for statuses, resolutions and priorities, and for the two schemes a project picks on its own admin
 * pages. Their toolsets are declared with the token tools beside them (tools/issue-constants.ts, tools/project-schemes.ts).
 */

export const CONSTANT_TOOLS_CATALOG: ToolCatalog = {
  toolsets: {},
  tools: {
    jira_createIssueConstant: elevated(ISSUE_CONSTANTS_TOOLSET, 'write'),
    jira_updateIssueConstant: elevated(ISSUE_CONSTANTS_TOOLSET, 'write'),
    // Issues with a deleted resolution move to another; a deleted priority or status can't be brought back.
    jira_deleteIssueConstant: elevated(ISSUE_CONSTANTS_TOOLSET, 'destructive'),
    jira_getProjectScreenAndFieldSchemes: elevated(PROJECTS_TOOLSET, 'read'),
    jira_setProjectScreenAndFieldSchemes: elevated(PROJECTS_TOOLSET, 'write'),
    jira_setProjectWorkflowScheme: elevated(PROJECTS_TOOLSET, 'write'),
  },
};

const idOrName = z.string().min(1).describe('Its id or exact name, from jira_getIssueConstants');
const values = {
  description: z.string().max(1000).optional(),
  category: z.enum(['To Do', 'In Progress', 'Done']).optional().describe('Statuses only: the category, which sets its colour and how boards count it (default To Do)'),
  iconUrl: z.string().min(1).max(500).optional().describe('Priorities only: the icon\'s address, e.g. /images/icons/priorities/high.svg (default: medium)'),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().describe('Priorities only: the colour, e.g. #ff7452 (default grey)'),
};
const target = z.union([z.string().min(1), z.number().int()]);

export const constantSchemas = {
  create: { kind: issueConstantKind, name: z.string().min(1).max(60).describe('The new name'), ...values },
  update: { kind: issueConstantKind, idOrName, name: z.string().min(1).max(60).optional().describe('A new name'), ...values },
  remove: {
    kind: issueConstantKind,
    idOrName,
    replaceWith: z.string().min(1).optional().describe('Resolutions and priorities: the one its issues get instead (id or name), when Jira asks for it'),
  },
  project: { projectKey: z.string().min(1).describe('The project\'s key, e.g. ACS') },
  setProject: {
    projectKey: z.string().min(1).describe('The project\'s key, e.g. ACS'),
    issueTypeScreenScheme: target.optional().describe('The issue type screen scheme to use, by id or exact name'),
    fieldConfigurationScheme: target.optional().describe('The field configuration scheme to use, by id or exact name; "default" for the system default'),
  },
  setWorkflowScheme: {
    projectKey: z.string().min(1).describe('The project\'s key, e.g. ACS'),
    workflowScheme: target.describe('The workflow scheme to use, by id or exact name; "default" for Jira\'s default workflow scheme'),
  },
};

function registerConstantTools(tools: PolicyRegistrar, context: JiraToolContext, session: AdminSession, constants: IssueConstantsAdmin): void {
  tools.registerTool('jira_createIssueConstant', {
    description: `Add a status, resolution or priority to the ${context.instanceType}. A new status appears in workflows only once a workflow uses it. The result is read back from Jira. ${ELEVATED}`,
    inputSchema: z.object(constantSchemas.create),
  }, async ({ kind, ...given }) => respond(gated(session, `add the ${kind} "${given.name}"`, () => constants.create(kind, given)), `Error adding the ${kind}`));

  tools.registerTool('jira_updateIssueConstant', {
    description: `Rename a status, resolution or priority on the ${context.instanceType}, or change its description, a status's category or a priority's icon or colour. Every project sees the change. ${ELEVATED}`,
    inputSchema: z.object(constantSchemas.update),
  }, async ({ kind, idOrName: which, ...given }) => respond(gated(session, `change the ${kind} "${which}"`, () => constants.update(kind, which, given)), `Error changing the ${kind}`));

  tools.registerTool('jira_deleteIssueConstant', {
    description: `Delete a status, resolution or priority on the ${context.instanceType}. Issues with a resolution or priority being deleted move to the one given as replaceWith, when Jira asks for one. Jira deletes a status only when no workflow uses it. Nothing undoes it. ${ELEVATED}`,
    inputSchema: z.object(constantSchemas.remove),
  }, async ({ kind, idOrName: which, replaceWith }) => respond(gated(session, `delete the ${kind} "${which}"`, () => constants.remove(kind, which, replaceWith)), `Error deleting the ${kind}`));
}

function registerProjectTools(tools: PolicyRegistrar, context: JiraToolContext, session: AdminSession, projects: ProjectSchemeAdmin): void {
  tools.registerTool('jira_getProjectScreenAndFieldSchemes', {
    description: `The issue type screen scheme and the field configuration scheme a project uses on the ${context.instanceType}, and the ones it could use. Its other schemes: jira_getProjectSchemes. ${ELEVATED}`,
    inputSchema: z.object(constantSchemas.project),
  }, async ({ projectKey }) => respond(gated(session, `read the screen and field schemes of ${projectKey}`, () => projects.get(projectKey)), 'Error reading the project\'s schemes'));

  tools.registerTool('jira_setProjectScreenAndFieldSchemes', {
    description: `Choose the issue type screen scheme or the field configuration scheme of a project on the ${context.instanceType}, by id or name. Takes effect at once for every issue in the project. The choice is read back before the tool answers. ${ELEVATED}`,
    inputSchema: z.object(constantSchemas.setProject),
  }, async ({ projectKey, ...wanted }) => respond(gated(session, `choose the screen and field schemes of ${projectKey}`, () => projects.set(projectKey, wanted)), 'Error choosing the project\'s schemes'));

  tools.registerTool('jira_setProjectWorkflowScheme', {
    description: `Choose the workflow scheme of a project with no issues on the ${context.instanceType}, by id or name, e.g. for a new project. A project with issues is refused, since Jira would move each issue to its new workflow: that takes Jira's own Switch scheme page. The scheme is read back before the tool answers. ${ELEVATED}`,
    inputSchema: z.object(constantSchemas.setWorkflowScheme),
  }, async ({ projectKey, workflowScheme }) => respond(gated(session, `choose the workflow scheme of ${projectKey}`, () => projects.setWorkflowScheme(projectKey, workflowScheme)), 'Error choosing the project\'s workflow scheme'));
}

export function registerConstantAndProjectTools(tools: PolicyRegistrar, context: JiraToolContext, session: AdminSession, pages: AdminPages, projectPages: AdminPages): void {
  registerConstantTools(tools, context, session, new IssueConstantsAdmin(pages));
  registerProjectTools(tools, context, session, new ProjectSchemeAdmin(projectPages));
}
