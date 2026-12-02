import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * Extension for JSM's toolset is off by default and offered through the tool search once the app is found. It only
 * reads the portal settings the app keeps: which groups see each portal and request type, the fields shown only to
 * some groups, the dynamic form rules, and which SLAs customers see.
 */
const TOOLSET = 'jsdext_portal';

export const JSD_EXTENSION_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Extension for Jira Service Management: who sees each customer portal and request type, the fields shown only to some groups, the dynamic form rules that show fields when an option is chosen, and the SLAs customers see',
      default: false,
    },
  },
  tools: {
    jsdext_getRequestTypeVisibility: { toolset: TOOLSET, access: 'read' },
    jsdext_getPortalVisibility: { toolset: TOOLSET, access: 'read' },
    jsdext_getFieldVisibility: { toolset: TOOLSET, access: 'read' },
    jsdext_getDynamicForms: { toolset: TOOLSET, access: 'read' },
    jsdext_getSlaVisibility: { toolset: TOOLSET, access: 'read' },
  },
};
