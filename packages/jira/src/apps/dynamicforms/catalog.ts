import type { ToolCatalog } from '@mcp-dc/common';
import { JIRA_ADMIN_PERMISSIONS as ADMINISTRATORS } from '../../permissions.js';

/*
 * Dynamic Forms' toolset is off by default and offered through the tool search once the app is found. It only reads:
 * which fields are Dynamic Forms fields, and, for Jira administrators, the rules that show, hide and require fields and
 * tabs when an option is picked, how those rules chain, and the rules the app's own check finds broken. It never
 * changes a rule. The rules tools check that the caller is a Jira administrator when run, as the app shows rules on its
 * administration pages only, so the permission filter hides them from anyone else.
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
    dynamicforms_getVisibilityRules: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    dynamicforms_getTabRules: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    dynamicforms_getRuleGraph: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
    dynamicforms_getRuleProblems: { toolset: TOOLSET, access: 'read', anyOfPermissions: ADMINISTRATORS },
  },
};
