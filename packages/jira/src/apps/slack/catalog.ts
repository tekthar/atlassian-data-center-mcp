import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Slack for Jira's toolset is off by default and offered through the tool search once the app is found. It only
 * reads: the Slack messages that mention an issue, the Slack channel dedicated to an issue, and the workspaces linked
 * to Jira. It never posts to Slack, never links or unlinks anything, and never changes notifications.
 */
const TOOLSET = 'slack_issues';

export const SLACK_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Slack for Jira Data Center: the Slack messages that mention an issue, in the channels Slack shows '
        + 'you, an issue\'s dedicated Slack channel, and the Slack workspaces linked to Jira',
      default: false,
    },
  },
  tools: {
    slack_getIssueMentions: { toolset: TOOLSET, access: 'read' },
    slack_getIssueChannel: { toolset: TOOLSET, access: 'read' },
    slack_listWorkspaces: { toolset: TOOLSET, access: 'read' },
  },
};
