import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Excel-like Tables' toolset is off by default and offered through the tool search once the app is found. It only
 * reads: the pages that show a table, a page's tables, and a sheet's cells as of the table's last save. None saves,
 * imports or exports a table, reads a page template's table, or reaches the app's attachment clean-up.
 */
const TOOLSET = 'excelliketables_tables';

export const EXCEL_LIKE_TABLES_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Excel-like Tables for Confluence: find the pages that show a spreadsheet table, list a page\'s tables with their titles and who last saved them, and read a sheet\'s cells, formulas and links as of the last save',
      default: false,
    },
  },
  tools: {
    excelliketables_findPages: { toolset: TOOLSET, access: 'read' },
    excelliketables_listPageTables: { toolset: TOOLSET, access: 'read' },
    excelliketables_getTable: { toolset: TOOLSET, access: 'read' },
  },
};
