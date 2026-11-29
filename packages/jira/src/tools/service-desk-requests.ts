import { z } from 'zod';
import { formatToolResponse, handleApiOperation, type PolicyRegistrar, type ToolCatalog } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from './context.js';
import { MAX_PAGE_SIZE, numericId, pagingSchema } from './service-desk.js';
import {
  addRequestComment, answerApproval, getCustomerTransitions, getOrganizations, getRequestApprovals, getRequestComments,
  getRequestParticipants, getRequestSlas, OWNERSHIP_FILTERS, performCustomerTransition, searchCustomerRequests,
  STATUS_FILTERS, updateRequestParticipants, type Page,
} from './service-desk-request-operations.js';

const TOOLSET = 'jira_service_desk_requests';

export const SERVICE_DESK_REQUESTS_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Jira Service Management requests: search, SLAs, comments, approvals, participants, customer transitions and organizations',
      default: false,
      gateway: false,
    },
  },
  tools: {
    jira_searchCustomerRequests: { toolset: TOOLSET, access: 'read' },
    jira_getRequestSlas: { toolset: TOOLSET, access: 'read' },
    jira_getRequestComments: { toolset: TOOLSET, access: 'read' },
    jira_getRequestApprovals: { toolset: TOOLSET, access: 'read' },
    jira_getRequestParticipants: { toolset: TOOLSET, access: 'read' },
    jira_getCustomerTransitions: { toolset: TOOLSET, access: 'read' },
    jira_getOrganizations: { toolset: TOOLSET, access: 'read' },
    jira_addRequestComment: { toolset: TOOLSET, access: 'write' },
    jira_answerApproval: { toolset: TOOLSET, access: 'write' },
    jira_performCustomerTransition: { toolset: TOOLSET, access: 'write' },
    jira_updateRequestParticipants: { toolset: TOOLSET, access: 'write' },
  },
};

const issueKey = z.string().regex(/^[A-Za-z][A-Za-z0-9_]*-\d+$/, 'Expected an issue key such as SUP-12')
  .describe("Key of the customer request's issue (e.g. 'SUP-12')");
const usernames = (description: string) => z.array(z.string().min(1)).max(50).optional().describe(description);

export const serviceDeskRequestSchemas = {
  searchCustomerRequests: {
    searchTerm: z.string().min(1).optional().describe('Text to look for in the requests'),
    status: z.enum(Object.keys(STATUS_FILTERS) as [keyof typeof STATUS_FILTERS]).optional().describe('open, closed or all (default all)'),
    ownership: z.enum(Object.keys(OWNERSHIP_FILTERS) as [keyof typeof OWNERSHIP_FILTERS]).optional()
      .describe('owned: raised by you; participated: you are a participant; all: both, plus requests you can see as an agent'),
    serviceDeskId: numericId('Only requests in this service desk (its numeric id, from jira_getServiceDeskForProject)').optional(),
    requestTypeId: numericId('Only requests of this request type; needs serviceDeskId').optional(),
    ...pagingSchema,
  },
  issueKeyOnly: { issueKey },
  getRequestComments: {
    issueKey,
    visibility: z.enum(['public', 'internal', 'all']).optional()
      .describe('public: replies the customer sees; internal: agent-only notes; all (default)'),
    ...pagingSchema,
  },
  getOrganizations: {
    serviceDeskId: numericId("Only this service desk's organizations").optional(),
    organizationId: numericId("List this organization's customers instead").optional(),
    ...pagingSchema,
  },
  addRequestComment: {
    issueKey,
    body: z.string().min(1).describe('The comment text, in Jira wiki markup'),
    public: z.boolean().describe('true sends a reply the customer sees; false adds an internal note only agents see. There is no default'),
  },
  answerApproval: {
    issueKey,
    approvalId: numericId('Id of the pending approval, from jira_getRequestApprovals'),
    decision: z.enum(['approve', 'decline']).describe('Your decision as one of its approvers'),
  },
  performCustomerTransition: {
    issueKey,
    transitionId: numericId('Id of the customer transition, from jira_getCustomerTransitions'),
    comment: z.string().min(1).optional().describe('A comment to add with it; the customer sees it'),
  },
  updateRequestParticipants: {
    issueKey,
    add: usernames('Usernames to add as participants'),
    remove: usernames('Usernames to remove from the participants'),
  },
};

const respond = async <T>(operation: () => Promise<T>, errorPrefix: string) =>
  formatToolResponse(await handleApiOperation(operation, errorPrefix));

const page = (context: JiraToolContext, args: { start?: number; limit?: number }): Page =>
  ({ start: args.start ?? 0, limit: args.limit ?? Math.min(context.getPageSize(), MAX_PAGE_SIZE) });

const refuse = (error: string) => formatToolResponse({ success: false, error });

function registerSearchAndSlaTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool(
    'jira_searchCustomerRequests',
    {
      description: `Search the Jira Service Management customer requests you raised, take part in or can see as an agent in the ${context.instanceType}, by text, open or closed status, service desk and request type.`,
      inputSchema: z.object(serviceDeskRequestSchemas.searchCustomerRequests),
    },
    async (args) => {
      if (args.requestTypeId && !args.serviceDeskId) return refuse('requestTypeId needs serviceDeskId as well.');
      return respond(() => searchCustomerRequests({ ...args, ...page(context, args) }), 'Error searching customer requests');
    },
  );

  tools.registerTool(
    'jira_getRequestSlas',
    {
      description: `Get a Jira Service Management request's SLAs in the ${context.instanceType}: each goal such as Time to first response, whether it is breached or paused, and the time elapsed and remaining. Agents only.`,
      inputSchema: z.object(serviceDeskRequestSchemas.issueKeyOnly),
    },
    async ({ issueKey: key }) => respond(() => getRequestSlas(key), 'Error fetching request SLAs'),
  );
}

function registerConversationTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool(
    'jira_getRequestComments',
    {
      description: `List a Jira Service Management request's comments in the ${context.instanceType}, each marked public (the customer sees it) or internal (agents only).`,
      inputSchema: z.object(serviceDeskRequestSchemas.getRequestComments),
    },
    async (args) => respond(() => getRequestComments(args.issueKey, args.visibility ?? 'all', page(context, args)), 'Error fetching request comments'),
  );

  tools.registerTool(
    'jira_addRequestComment',
    {
      description: `Comment on a Jira Service Management request in the ${context.instanceType}, as a public reply the customer sees or an internal note for agents. Say which with public.`,
      inputSchema: z.object(serviceDeskRequestSchemas.addRequestComment),
    },
    async (args) => respond(() => addRequestComment(args.issueKey, args.body, args.public), 'Error adding request comment'),
  );
}

function registerApprovalTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool(
    'jira_getRequestApprovals',
    {
      description: `List a Jira Service Management request's approvals in the ${context.instanceType}, with each approver's decision and whether you can answer.`,
      inputSchema: z.object(serviceDeskRequestSchemas.issueKeyOnly),
    },
    async ({ issueKey: key }) => respond(() => getRequestApprovals(key), 'Error fetching request approvals'),
  );

  tools.registerTool(
    'jira_answerApproval',
    {
      description: `Approve or decline a pending Jira Service Management approval in the ${context.instanceType}, as one of its approvers. The request moves on once the approval's condition is met.`,
      inputSchema: z.object(serviceDeskRequestSchemas.answerApproval),
    },
    async (args) => respond(() => answerApproval(args.issueKey, args.approvalId, args.decision), 'Error answering approval'),
  );
}

function registerParticipantTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool(
    'jira_getRequestParticipants',
    {
      description: `List the participants of a Jira Service Management request in the ${context.instanceType}.`,
      inputSchema: z.object(serviceDeskRequestSchemas.issueKeyOnly),
    },
    async ({ issueKey: key }) => respond(() => getRequestParticipants(key), 'Error fetching request participants'),
  );

  tools.registerTool(
    'jira_updateRequestParticipants',
    {
      description: `Add or remove participants on a Jira Service Management request in the ${context.instanceType}, by username.`,
      inputSchema: z.object(serviceDeskRequestSchemas.updateRequestParticipants),
    },
    async ({ issueKey: key, add = [], remove = [] }) => {
      if (!add.length && !remove.length) return refuse('Name at least one username to add or remove.');
      return respond(() => updateRequestParticipants(key, add, remove), 'Error updating request participants');
    },
  );
}

function registerCustomerTransitionTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool(
    'jira_getCustomerTransitions',
    {
      description: `List the transitions a customer can take on a Jira Service Management request in the ${context.instanceType}, such as resolving or cancelling it from the portal.`,
      inputSchema: z.object(serviceDeskRequestSchemas.issueKeyOnly),
    },
    async ({ issueKey: key }) => respond(() => getCustomerTransitions(key), 'Error fetching customer transitions'),
  );

  tools.registerTool(
    'jira_performCustomerTransition',
    {
      description: `Take a customer transition on a Jira Service Management request in the ${context.instanceType}, as the portal does, with an optional comment.`,
      inputSchema: z.object(serviceDeskRequestSchemas.performCustomerTransition),
    },
    async (args) => respond(() => performCustomerTransition(args.issueKey, args.transitionId, args.comment), 'Error performing customer transition'),
  );
}

function registerOrganizationTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool(
    'jira_getOrganizations',
    {
      description: `List Jira Service Management customer organizations in the ${context.instanceType}, all of them or one service desk's, or one organization's customers.`,
      inputSchema: z.object(serviceDeskRequestSchemas.getOrganizations),
    },
    async (args) => respond(() => getOrganizations(args.serviceDeskId, args.organizationId, page(context, args)), 'Error fetching organizations'),
  );
}

export function registerServiceDeskRequestTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerSearchAndSlaTools(tools, context);
  registerConversationTools(tools, context);
  registerApprovalTools(tools, context);
  registerParticipantTools(tools, context);
  registerCustomerTransitionTools(tools, context);
  registerOrganizationTools(tools, context);
}
