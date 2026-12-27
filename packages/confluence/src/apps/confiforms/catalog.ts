import type { ToolCatalog } from '@mcp-dc/common';

/*
 * ConfiForms' toolset is off by default and offered through the tool search once the app is found. It only reads:
 * the pages that hold a form, a page's forms, a form's fields, and its entries. None saves, changes or deletes an
 * entry, and none reads a form's files, passwords or attachments.
 */
const TOOLSET = 'confiforms_forms';

export const CONFIFORMS_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'ConfiForms for Confluence: find the pages that hold a form, list a page\'s forms with their access settings, read a form\'s fields, and search and read its entries as the form shows them to you',
      default: false,
    },
  },
  tools: {
    confiforms_findPages: { toolset: TOOLSET, access: 'read' },
    confiforms_listPageForms: { toolset: TOOLSET, access: 'read' },
    confiforms_getFormFields: { toolset: TOOLSET, access: 'read' },
    confiforms_searchEntries: { toolset: TOOLSET, access: 'read' },
    confiforms_getEntry: { toolset: TOOLSET, access: 'read' },
  },
};
