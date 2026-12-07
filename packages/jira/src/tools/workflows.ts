import { z } from 'zod';
import { respond, type PolicyRegistrar, type ToolCatalog } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from './context.js';
import { getWorkflow } from './workflow-designer.js';
import { getProjectWorkflowScheme, getStatuses } from './workflow-operations.js';

const TOOLSET = 'jira_workflows';

export const WORKFLOWS_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Statuses and their categories, a project\'s workflow scheme, and a workflow\'s statuses and transitions',
      default: false,
    },
  },
  tools: {
    jira_getStatuses: { toolset: TOOLSET, access: 'read' },
    jira_getProjectWorkflowScheme: { toolset: TOOLSET, access: 'read' },
    jira_getWorkflow: { toolset: TOOLSET, access: 'read' },
  },
};

const projectKey = z.string().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'Expected a Jira project key such as SUP');

export const workflowSchemas = {
  getStatuses: {
    projectKey: projectKey.optional()
      .describe("Only this project's statuses, with the statuses each of its issue types uses (e.g. 'SUP'). Omit for every status"),
  },
  getProjectWorkflowScheme: { projectKey: projectKey.describe("Key of the project (e.g. 'SUP')") },
  getWorkflow: {
    workflowName: z.string().min(1).describe('Exact name of the workflow, as jira_getProjectWorkflowScheme lists it; names are case-sensitive'),
    draft: z.boolean().optional().describe('Read the unpublished draft of an active workflow instead of the published one, when it has one (default false)'),
  },
};

function registerStatusTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool(
    'jira_getStatuses',
    {
      description: `List the issue statuses of the ${context.instanceType} with their id, description and status category (To Do, In Progress or Done). With projectKey, only the statuses the project's workflows use, and which ones each issue type uses.`,
      inputSchema: z.object(workflowSchemas.getStatuses),
    },
    async (args) => respond(() => getStatuses(args.projectKey), 'Error fetching statuses'),
  );
}

function registerWorkflowTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool(
    'jira_getProjectWorkflowScheme',
    {
      description: `Get a project's workflow scheme in the ${context.instanceType}: which workflow each of its issue types uses, by name, for jira_getWorkflow. Needs a project administrator of the project or a Jira administrator; anyone else gets the statuses each issue type uses, with a note saying so.`,
      inputSchema: z.object(workflowSchemas.getProjectWorkflowScheme),
    },
    async (args) => respond(() => getProjectWorkflowScheme(args.projectKey), 'Error fetching the project workflow scheme'),
  );

  tools.registerTool(
    'jira_getWorkflow',
    {
      description: `Get a workflow of the ${context.instanceType} as its diagram shows it: its statuses with their categories, and every transition with its id, name, the statuses it leaves from, the status it goes to and its screen. kind marks initial transitions (creating the issue), global ones (from any status) and looped ones (from any status back to itself). Uses the workflow designer's undocumented REST API; needs a Jira administrator, or a project administrator of a project that uses the workflow.`,
      inputSchema: z.object(workflowSchemas.getWorkflow),
    },
    async (args) => respond(() => getWorkflow(args.workflowName, args.draft ?? false), 'Error fetching the workflow'),
  );
}

export function registerWorkflowsTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerStatusTools(tools, context);
  registerWorkflowTools(tools, context);
}
