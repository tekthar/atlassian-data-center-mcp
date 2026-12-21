import { z } from 'zod';
import { respond, type PolicyRegistrar } from '@mcp-dc/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getSumUp, listHierarchy } from './operations.js';
import { esuToolSchemas as schemas } from './schemas.js';

export function registerEsuReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('esu_getSumUp', {
    description: `Read what ESU - Progress Bars, Budget & Hierarchy Sum-Up sums up an issue's hierarchy in the ${context.instanceType}, such as an epic's, for each field its panel shows for the issue's type: time spent and estimated, story points or other number fields split into resolved and unresolved issues, budgets, issues counted by status category or fix version, progress bars, and counts of attachments, comments and links. Each sum-up names its field, the budget field it is measured against, and whether epics and sub-tasks are included. Sums cover only the issues you may see. Only reads; it never changes a value.`,
    inputSchema: z.object(schemas.getSumUp),
  }, async (args) => respond(() => getSumUp(args), 'Error reading the ESU sum-up'));

  tools.registerTool('esu_listHierarchy', {
    description: `List the issues ESU - Progress Bars, Budget & Hierarchy Sum-Up finds below an issue in the ${context.instanceType}, the hierarchy its sums cover, as the app is set up: an epic's issues, sub-tasks, Advanced Roadmaps children or issues linked as containers, at every level, in rank order. Each issue has its key, summary, ESU's node type when it has one, such as epic or container, and the keys of its parents in the hierarchy. issuesHidden counts issues on the page that Jira doesn't show you, without naming them.`,
    inputSchema: z.object(schemas.listHierarchy),
  }, async (args) => respond(() => listHierarchy(args), 'Error listing the ESU hierarchy'));
}
