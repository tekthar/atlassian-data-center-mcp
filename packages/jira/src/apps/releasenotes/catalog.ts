import type { ToolCatalog } from '@mcp-dc/common';

/*
 * The release notes toolset is off by default and offered through the tool search once the app is found. It only
 * reads a project's rules, templates and the log of what its rules did. It never runs a rule, never builds, sends or
 * publishes release notes, and never gives the addresses, endpoints, tokens or channels a rule sends to. The app
 * answers a project's managers, which no global permission tells apart, so the tools stay listed and the app checks.
 */
const TOOLSET = 'releasenotes_rules';

export const RELEASE_NOTES_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Automated Release Notes & Reports for Jira: a project\'s release note rules and what triggers '
        + 'them, their templates, and the log of what each rule built and sent, without recipients or credentials',
      default: false,
    },
  },
  tools: {
    releasenotes_listRules: { toolset: TOOLSET, access: 'read' },
    releasenotes_getRule: { toolset: TOOLSET, access: 'read' },
    releasenotes_listTemplates: { toolset: TOOLSET, access: 'read' },
    releasenotes_getTemplate: { toolset: TOOLSET, access: 'read' },
    releasenotes_listExecutions: { toolset: TOOLSET, access: 'read' },
  },
};
