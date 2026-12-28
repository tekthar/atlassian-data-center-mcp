import { withTimeout } from '@mcp-dc/common';
import { startAppRequest } from '../request.js';

/*
 * Excel-like Tables for Confluence (`com.ricksoft-inc.plugins.excel-like-tables-for-confluence`), by Ricksoft, adds
 * the `excel-like-tables` macro, and `excel-like-tables-read-only` for a read-only copy, each showing a spreadsheet
 * built with SpreadJS. Read from version 2.1.0: the app's editor saves each table as a JSON file attached to the page
 * its macro is on, through Confluence's own attachment API, and keeps the table's title in a content property of that
 * page. Its REST API serves the tables of page templates, which it keeps in its own storage, its settings and an
 * attachment clean-up page, so the tools read pages, their attachments and their properties through Confluence.
 */
const PLUGIN_KEY = 'com.ricksoft-inc.plugins.excel-like-tables-for-confluence';

/**
 * GET the app's logo, a download resource it declares, which Confluence serves to anyone and answers 404 for when the
 * app isn't installed. It changes nothing.
 */
export const probeExcelLikeTables = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(`/download/resources/${PLUGIN_KEY}`, { method: 'GET', url: '/logo.png' }), timeoutMs);
