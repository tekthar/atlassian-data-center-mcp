import { z } from 'zod';
import { respond, type PolicyRegistrar, type ToolCatalog } from '@mcp-dc/common';
import type { JiraToolContext } from './context.js';
import { CONSTANT_KINDS, getIssueConstants } from './issue-constant-operations.js';

/*
 * Statuses, resolutions and priorities. Reading them needs only the token; adding, changing and deleting them are
 * elevated tools in this toolset (admin/constant-tools.ts).
 */

export const ISSUE_CONSTANTS_TOOLSET = 'jira_admin_issue_constants';

export const ISSUE_CONSTANTS_CATALOG: ToolCatalog = {
  toolsets: {
    [ISSUE_CONSTANTS_TOOLSET]: {
      description: 'Statuses, resolutions and priorities: list them, and add, change or delete them (elevated: needs a Jira administrator\'s approval)',
      default: false,
    },
  },
  tools: {
    jira_getIssueConstants: { toolset: ISSUE_CONSTANTS_TOOLSET, access: 'read' },
  },
};

export const issueConstantKind = z.enum(CONSTANT_KINDS).describe('status, resolution or priority');

export function registerIssueConstantTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('jira_getIssueConstants', {
    description: `List the statuses (with their category: To Do, In Progress or Done), resolutions or priorities (with their icon) of the ${context.instanceType}, with their ids.`,
    inputSchema: z.object({ kind: issueConstantKind }),
  }, async ({ kind }) => respond(async () => ({ kind, items: await getIssueConstants(kind) }), 'Error listing them'));
}
