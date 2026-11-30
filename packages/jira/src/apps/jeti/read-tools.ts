import { z } from 'zod';
import { formatToolResponse, respond, type PolicyRegistrar } from '@atlassian-dc-mcp/common';
import type { JiraToolContext } from '../../tools/context.js';
import { getEmailTemplates, getFromAddresses } from './context-operations.js';
import { countIssueEmails, getIssueEmails } from './email-operations.js';
import { jetiToolSchemas as schemas } from './schemas.js';

const refuse = (error: string) => formatToolResponse({ success: false, error });

function registerEmailTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  tools.registerTool('jeti_getIssueEmails', {
    description: `Read the emails sent from and received on a Jira issue with Email This Issue in the ${context.instanceType}: each email's kind, how it was sent, date, from, to, cc, subject, text and attachments, to answer whether a customer was emailed and what they replied. Optionally only one kind, one way of sending, or a date range.`,
    inputSchema: z.object(schemas.getIssueEmails),
  }, async (args) => {
    if (args.from && args.to && args.from > args.to) return refuse('from is after to.');
    return respond(() => getIssueEmails(args), 'Error reading Email This Issue emails');
  });

  tools.registerTool('jeti_countIssueEmails', {
    description: `Count the emails Email This Issue logged on a Jira issue in the ${context.instanceType}, sent and received, without reading them.`,
    inputSchema: z.object(schemas.issueKeyOnly),
  }, async ({ issueKey }) => respond(() => countIssueEmails(issueKey), 'Error counting Email This Issue emails'));
}

export function registerJetiReadTools(tools: PolicyRegistrar, context: JiraToolContext): void {
  registerEmailTools(tools, context);

  tools.registerTool('jeti_getEmailTemplates', {
    description: `List the Email This Issue templates that apply when emailing from a Jira issue in the ${context.instanceType}: names, descriptions, subjects and labels, the issue's primary template first.`,
    inputSchema: z.object(schemas.issueKeyOnly),
  }, async ({ issueKey }) => respond(() => getEmailTemplates(issueKey), 'Error listing Email This Issue templates'));

  tools.registerTool('jeti_getFromAddresses', {
    description: `List the sender addresses Email This Issue offers when emailing from a Jira issue in the ${context.instanceType}, which one it picks, where each is configured, and whether an outgoing mail connection is available.`,
    inputSchema: z.object(schemas.issueKeyOnly),
  }, async ({ issueKey }) => respond(() => getFromAddresses(issueKey), 'Error listing Email This Issue sender addresses'));
}
