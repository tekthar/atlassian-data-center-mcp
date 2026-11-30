import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * Email This Issue's toolset is off by default and offered through the tool search once the app is found. It only
 * reads: the emails sent from and received on an issue, and the templates and sender addresses that apply to it.
 * Sending email stays out, since it reaches people outside Jira.
 */
const TOOLSET = 'jeti_emails';

export const JETI_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Email This Issue: the emails sent from and received on an issue, with their subjects, recipients and text, how many there are, and the templates and sender addresses that apply to the issue',
      default: false,
    },
  },
  tools: {
    jeti_getIssueEmails: { toolset: TOOLSET, access: 'read' },
    jeti_countIssueEmails: { toolset: TOOLSET, access: 'read' },
    jeti_getEmailTemplates: { toolset: TOOLSET, access: 'read' },
    jeti_getFromAddresses: { toolset: TOOLSET, access: 'read' },
  },
};
