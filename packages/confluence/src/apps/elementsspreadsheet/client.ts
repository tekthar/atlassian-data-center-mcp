import { withTimeout } from '@mcp-dc/common';
import { callApp, startAppRequest } from '../request.js';

/*
 * Elements Spreadsheet (`com.valiantys.spreadsheets`), by Elements, keeps each spreadsheet as a file attached to the
 * page or blog post its macro was added to, and serves the REST API its own editor and viewer call at
 * /rest/spreadsheets/internal/0. Elements doesn't publish it, so paths, parameters and beans were read from version
 * 5.0.9. The workbook route acts as the signed-in Confluence user, so a personal access token works, and checks that
 * the user may view the page the file is attached to, for a page or a blog post.
 */
const BASE_PATH = '/rest/spreadsheets/internal/0';

export type ContainerType = 'page' | 'blogpost';

const INSTALLED = 'Check that its file is still attached to the page, and that Elements Spreadsheet is installed.';

const refused = (status: number) =>
  `Elements Spreadsheet refused this (${status}): it shows a spreadsheet to those who may view the page it is kept on.`;

/** GET /workbook/{containerId}/{documentId}: the spreadsheet a page keeps as the attachment `documentId`. */
export function readWorkbook(containerId: string, containerType: ContainerType, documentId: string, subject: string) {
  return callApp<unknown>(BASE_PATH, {
    method: 'GET',
    url: '/workbook/{containerId}/{documentId}',
    path: { containerId, documentId },
    query: { containerType, isNew: false },
  }, { notFound: `${subject} was not found (404). ${INSTALLED}`, forbidden: refused });
}

/** GET /license/valid answers whether the app's licence is valid, to anyone, and changes nothing. */
export const probeElementsSpreadsheet = (timeoutMs: number): Promise<unknown> =>
  withTimeout(startAppRequest(BASE_PATH, { method: 'GET', url: '/license/valid' }), timeoutMs);
