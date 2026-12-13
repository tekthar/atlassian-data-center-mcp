import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Dynamic Forms' toolset is off by default and offered through the tool search once the app is found. It only reads:
 * which fields are Dynamic Forms fields, and, for Jira administrators, the rules that show, hide and require fields and
 * tabs when an option is picked, how those rules chain, and the rules the app's own check finds broken. It never
 * changes a rule. The rules tools check that the caller is a Jira administrator when run.
 */
const TOOLSET = 'dynamicforms_rules';

export const DYNAMIC_FORMS_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Dynamic Forms for Jira: its fields, and, for administrators, the rules that show, hide and require fields and tabs when an option is picked',
      default: false,
    },
  },
  tools: {
    dynamicforms_getFields: { toolset: TOOLSET, access: 'read' },
    dynamicforms_getVisibilityRules: { toolset: TOOLSET, access: 'read' },
    dynamicforms_getTabRules: { toolset: TOOLSET, access: 'read' },
    dynamicforms_getRuleGraph: { toolset: TOOLSET, access: 'read' },
    dynamicforms_getRuleProblems: { toolset: TOOLSET, access: 'read' },
  },
};
