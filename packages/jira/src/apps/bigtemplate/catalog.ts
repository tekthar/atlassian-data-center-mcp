import type { ToolCatalog } from '@atlassian-dc-mcp/common';

/*
 * BigTemplate's toolset is off by default and offered through the tool search once the app is found. Every tool
 * reads; uploading, changing, deleting and copying templates, and exporting to a document, are left out.
 */
export const BIGTEMPLATE_CATALOG: ToolCatalog = {
  toolsets: {
    bigtemplate_templates: { description: 'BigTemplate: the Word, Excel, MS Project and CSV templates BigPicture exports views and issues with, globally, for a Jira project or for a program box, and which modules and projects use them', default: false },
  },
  tools: {
    bigtemplate_getTemplates: { toolset: 'bigtemplate_templates', access: 'read' },
    bigtemplate_getTemplate: { toolset: 'bigtemplate_templates', access: 'read' },
    bigtemplate_getConfiguration: { toolset: 'bigtemplate_templates', access: 'read' },
  },
};
