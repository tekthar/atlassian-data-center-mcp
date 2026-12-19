import type { ToolCatalog } from '@mcp-dc/common';

/*
 * Elements Spreadsheet's toolset is off by default and offered through the tool search once the app is found. It
 * only reads: the pages that show a spreadsheet, a page's spreadsheets, and a sheet's rows. None saves, imports or
 * exports a spreadsheet, and none reads a page template's.
 */
const TOOLSET = 'elementsspreadsheet_sheets';

export const ELEMENTS_SPREADSHEET_CATALOG: ToolCatalog = {
  toolsets: {
    [TOOLSET]: {
      description: 'Elements Spreadsheet: find the pages that show a spreadsheet, list a page\'s spreadsheets, and read a sheet\'s rows as the page shows them or as stored cells and formulas',
      default: false,
    },
  },
  tools: {
    elementsspreadsheet_findPages: { toolset: TOOLSET, access: 'read' },
    elementsspreadsheet_listPageSpreadsheets: { toolset: TOOLSET, access: 'read' },
    elementsspreadsheet_getSpreadsheet: { toolset: TOOLSET, access: 'read' },
  },
};
