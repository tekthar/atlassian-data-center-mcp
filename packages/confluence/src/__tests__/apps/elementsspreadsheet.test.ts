import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../confluence-client/core/request.js';
import { ELEMENTS_SPREADSHEET_CATALOG } from '../../apps/elementsspreadsheet/catalog.js';
import { registerElementsSpreadsheetReadTools } from '../../apps/elementsspreadsheet/read-tools.js';

jest.mock('../../confluence-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
}

const WORKBOOK = '/rest/spreadsheets/internal/0/workbook/{containerId}/{documentId}';
const CONTENT = '/rest/api/content/{id}';
const SEARCH = '/rest/api/search';
const USER = '/rest/api/user';

const failure = (status: number, statusText: string) => Object.assign(new Error(statusText), { status, statusText });

const macro = (params: Record<string, string>) => `<ac:structured-macro ac:name="spreadsheets" ac:schema-version="1">${
  Object.entries(params).map(([name, value]) => `<ac:parameter ac:name="${name}">${value}</ac:parameter>`).join('')
}</ac:structured-macro>`;

const STORAGE = [
  '<p>Costs</p>',
  macro({ documentId: 'budget.json', containerId: '555', containerType: 'page', tableDisplayMode: 'SELECTED-SHEETS', visibleSheetsIds: '["s2"]' }),
  macro({ storageId: 'legacy-sheet', displayMode: 'ICON' }),
  macro({ documentId: 'copy.json', containerId: '556', containerType: 'page' }),
  macro({ documentId: 'secret.json', containerId: '777', containerType: 'page' }),
  macro({ documentId: 'blank.json', containerId: '12', containerType: 'template', isNew: 'true' }),
  macro({ documentId: '../files/start', containerId: '555', containerType: 'page' }),
  '<ac:structured-macro ac:name="info"><ac:rich-text-body><p>Not a spreadsheet</p></ac:rich-text-body></ac:structured-macro>',
].join('');

const PAGES: Record<string, unknown> = {
  555: { id: '555', type: 'page', title: 'Budget 2027', space: { key: 'FIN' }, body: { storage: { value: STORAGE } } },
  556: { id: '556', type: 'blogpost', title: 'Budget draft', space: { key: 'FIN' } },
  558: { id: '558', type: 'page', title: 'No sheets', space: { key: 'FIN' }, body: { storage: { value: '<p>Nothing</p>' } } },
  900: { id: '900', type: 'comment', title: 'Re: Budget' },
};

const USERS: Record<string, unknown> = {
  'k-ana': { type: 'known', username: 'ana.lopez', userKey: 'k-ana', displayName: 'Ana Lopez', profilePicture: { path: '/avatar.png' } },
};

const slate = (...inlines: unknown[]) => JSON.stringify({ object: 'document', nodes: [{ object: 'block', type: 'paragraph', nodes: inlines }] });
const words = (text: string) => ({ object: 'text', leaves: [{ object: 'leaf', text }] });
const mention = (userKey: string) => ({ object: 'inline', type: 'usermention', data: { userKey } });

const SAVED_HTML = '<table class="confluenceTable"><tbody>'
  + '<tr><th>Item</th><th>Cost</th><th></th></tr>'
  + '<tr><td><usermention key="k-ana" /> owns this</td><td colspan="2">2,400.00</td><td>Done</td></tr>'
  + '<tr><td>Hardware <table><tr><td>inner</td></tr></table></td><td>1,200.00</td></tr>'
  + '<tr><td><usermention key="k-gone">@gone.user</usermention></td><td>&amp; more</td></tr>'
  + '</tbody></table>';

const COSTS = {
  id: 's2',
  name: 'Costs',
  rows: [{ id: 'r1' }, { id: 'r2', hidden: true }, { id: 'r3' }],
  cells: [
    { cellReference: { row: 0, column: 0 }, type: 'RICH_TEXT', value: slate(words('Item')) },
    { cellReference: { row: 0, column: 1 }, type: 'NUMBER', value: 1200 },
    { cellReference: { row: 1, column: 27 }, type: 'DATE', value: '31/12/2026' },
    { cellReference: { row: 2, column: 0 }, type: 'RICH_TEXT', value: slate(mention('k-ana'), words(' owns this')) },
    { cellReference: { row: 2, column: 1 }, type: 'FORMULA', value: '=SUM(B1:B2)' },
    { cellReference: { row: 2, column: 2 }, type: 'LIST', value: { _listType: 'TEXT', _listId: 'l1', _optionId: 'o2' } },
    { cellReference: { row: 2, column: 3 }, type: 'ERROR', value: '#DIV/0!' },
    { cellReference: { row: 2, column: 4 }, type: 'BOOLEAN', value: true, urlLink: 'https://example.com/report' },
    { cellReference: { row: 2, column: 5 }, type: 'RICH_TEXT', value: '' },
  ],
  comments: [{ id: 'c1', comment: '<p>Check with finance</p>', selection: { rowIndex: 0, columnIndex: 0 } }],
};

const WORKBOOK_ANSWER = {
  isLicenseValid: true,
  spreadsheet: {
    workbook: { title: 'Budget', modelVersion: 4 },
    sheets: [
      { id: 's1', name: 'Notes', rows: [], cells: [{ cellReference: { row: 0, column: 0 }, type: 'NUMBER', value: 7 }] },
      COSTS,
    ],
    lists: [{ id: 'l1', name: 'Status', options: [{ id: 'o1', value: 'Open' }, { id: 'o2', value: 'Done' }] }],
    htmlContent: [{ sheetId: 's2', html: SAVED_HTML }],
  },
  messages: [],
};

function routeRequests(workbooks: Record<string, unknown> = { 'budget.json': WORKBOOK_ANSWER }) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    if (options.url === CONTENT) {
      const page = PAGES[String(options.path?.id)];
      if (!page) throw failure(404, 'Not Found');
      return page;
    }
    if (options.url === USER) {
      const user = USERS[String(options.query?.key)];
      if (!user) throw failure(404, 'Not Found');
      return user;
    }
    if (options.url === SEARCH) return { results: [], totalSize: 0 };
    if (options.url !== WORKBOOK) throw new Error(`Unexpected request to ${options.url}`);
    const answer = workbooks[String(options.path?.documentId)];
    if (answer instanceof Error) throw answer;
    if (!answer) throw failure(404, 'Not Found');
    return answer;
  });
}

const sentTo = (url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.url === url);

function setup() {
  const recorder = createRecordingRegistrar();
  registerElementsSpreadsheetReadTools(recorder.registrar, { instanceType: 'Confluence Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

describe('Elements Spreadsheet tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(ELEMENTS_SPREADSHEET_CATALOG.tools).sort());
    expect(Object.values(ELEMENTS_SPREADSHEET_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(Object.values(ELEMENTS_SPREADSHEET_CATALOG.toolsets).every((toolset) => !toolset.default)).toBe(true);
  });

  it('finds the pages that show a spreadsheet with Confluence\'s search, escaping the space and title', async () => {
    routeRequests();
    mockedRequest.mockResolvedValueOnce({
      totalSize: 1,
      results: [{ content: { id: '555', type: 'page', title: 'Budget 2027', space: { key: 'FIN' } }, lastModified: '2026-12-01T10:00:00.000Z', excerpt: 'x' }],
    });

    const result = await setup().callJson('elementsspreadsheet_findPages', { spaceKey: 'FIN', title: 'Q3 "plan" \\ draft' });

    const cql = 'macro = "spreadsheets" AND type in (page, blogpost) AND space = "FIN" AND title ~ "Q3 \\"plan\\" \\\\ draft" order by lastmodified desc';
    expect(sentTo(SEARCH)[0]).toMatchObject({ method: 'GET', query: { cql, limit: '25', start: '0', expand: 'content.space', excerpt: 'none' } });
    expect(result.data).toEqual({
      cql, start: 0, total: 1,
      pages: [{ pageId: '555', type: 'page', title: 'Budget 2027', space: 'FIN', lastModified: '2026-12-01T10:00:00.000Z' }],
    });
  });

  it('lists a page\'s spreadsheets, naming another page only when the caller may see it, without reading a workbook', async () => {
    routeRequests();

    const result = await setup().callJson('elementsspreadsheet_listPageSpreadsheets', { pageId: '555' });

    expect(sentTo(CONTENT)[0]).toMatchObject({ path: { id: '555' }, query: { expand: 'body.storage,space' } });
    expect(sentTo(CONTENT).map((options) => options.path?.id)).toEqual(['555', '556', '777']);
    expect(sentTo(WORKBOOK)).toEqual([]);
    expect(result.data).toEqual({
      pageId: '555', title: 'Budget 2027', type: 'page', space: 'FIN',
      spreadsheets: [
        { spreadsheet: 1, document: 'budget.json', display: 'table', shownSheetIds: ['s2'] },
        { spreadsheet: 2, document: 'legacy-sheet', display: 'icon' },
        { spreadsheet: 3, document: 'copy.json', display: 'table', keptOn: { pageId: '556', title: 'Budget draft', space: 'FIN' } },
        { spreadsheet: 4, document: 'secret.json', display: 'table', unreadable: 'The page its file is kept on was not found (404), or you may not see it.' },
        { spreadsheet: 5, document: 'blank.json', display: 'table', unreadable: 'It is kept in a page template, which these tools don\'t read.' },
        { spreadsheet: 6, display: 'table', unreadable: 'Its macro names no file the app keeps it in.' },
      ],
    });
    expect(JSON.stringify(result.data)).not.toContain('777');
  });

  it('reads the first sheet the page shows as displayed, naming mentions by display name only', async () => {
    routeRequests();

    const result = await setup().callJson('elementsspreadsheet_getSpreadsheet', { pageId: '555' });

    expect(sentTo(WORKBOOK)).toEqual([expect.objectContaining({
      method: 'GET', path: { containerId: '555', documentId: 'budget.json' }, query: { containerType: 'page', isNew: false },
    })]);
    expect(sentTo(USER).map((options) => options.query?.key).sort()).toEqual(['k-ana', 'k-gone']);
    expect(result.data).toEqual({
      pageId: '555', title: 'Budget 2027', spreadsheet: 1, workbook: 'Budget',
      sheets: [{ name: 'Notes', id: 's1', shownOnPage: false }, { name: 'Costs', id: 's2', shownOnPage: true }],
      sheet: 'Costs', view: 'displayed', startRow: 1, totalRows: 4,
      rows: [['Item', 'Cost'], ['@Ana Lopez owns this', '2,400.00', '', 'Done'], ['Hardware inner', '1,200.00'], ['@someone', '& more']],
      comments: 1,
    });
    const text = JSON.stringify(result.data);
    for (const hidden of ['k-ana', 'ana.lopez', 'gone.user', 'avatar', 'Check with finance']) expect(text).not.toContain(hidden);
  });

  it('reads stored cells by reference a page of rows at a time, with formulas, lists, dates, errors and links', async () => {
    routeRequests();

    const first = await setup().callJson('elementsspreadsheet_getSpreadsheet', { pageId: '555', sheet: 'costs', view: 'cells', maxRows: 2 });
    const last = await setup().callJson('elementsspreadsheet_getSpreadsheet', { pageId: '555', sheet: 's2', view: 'cells', startRow: 3 });

    expect(first.data).toMatchObject({
      sheet: 'Costs', view: 'cells', startRow: 1, totalRows: 3, nextStartRow: 3,
      rows: [{ row: 1, cells: { A1: 'Item', B1: 1200 } }, { row: 2, hidden: true, cells: { AB2: '2026-12-31' } }],
    });
    expect(last.data).toMatchObject({
      startRow: 3,
      rows: [{
        row: 3,
        cells: { A3: '@Ana Lopez owns this', B3: { formula: '=SUM(B1:B2)' }, C3: 'Done', D3: { error: '#DIV/0!' }, E3: true },
        links: { E3: 'https://example.com/report' },
      }],
    });
    expect(last.data).not.toHaveProperty('nextStartRow');
    expect(last.data.rows[0].cells).not.toHaveProperty('F3');
  });

  it('gives a sheet\'s stored cells when the workbook holds no saved view of it, and names the sheets when one is unknown', async () => {
    routeRequests();

    const notes = await setup().callJson('elementsspreadsheet_getSpreadsheet', { pageId: '555', sheet: 'Notes' });
    const unknown = await setup().callJson('elementsspreadsheet_getSpreadsheet', { pageId: '555', sheet: 'Summary' });

    expect(notes.data).toMatchObject({ sheet: 'Notes', view: 'cells', rows: [{ row: 1, cells: { A1: 7 } }], note: expect.stringContaining('no saved view') });
    expect(unknown.error).toContain('The spreadsheet has no sheet "Summary". Its sheets: Notes, Costs.');
  });

  it('reads a legacy spreadsheet from the page itself, and a copied one from the page it is kept on, as Confluence types it', async () => {
    routeRequests({ 'legacy-sheet': WORKBOOK_ANSWER, 'copy.json': WORKBOOK_ANSWER });

    const legacy = await setup().callJson('elementsspreadsheet_getSpreadsheet', { pageId: '555', spreadsheet: 2 });
    const copied = await setup().callJson('elementsspreadsheet_getSpreadsheet', { pageId: '555', spreadsheet: 3 });

    expect(sentTo(WORKBOOK).map((options) => [options.path, options.query])).toEqual([
      [{ containerId: '555', documentId: 'legacy-sheet' }, { containerType: 'page', isNew: false }],
      [{ containerId: '556', documentId: 'copy.json' }, { containerType: 'blogpost', isNew: false }],
    ]);
    expect(legacy.data).toMatchObject({ spreadsheet: 2, sheet: 'Notes' });
    expect(legacy.data).not.toHaveProperty('keptOn');
    expect(copied.data).toMatchObject({ spreadsheet: 3, keptOn: { pageId: '556', title: 'Budget draft' } });
  });

  it('never asks the app for a page the caller may not see, another page they may not see, a template or a file outside the page', async () => {
    routeRequests();

    const hiddenPage = await setup().callJson('elementsspreadsheet_getSpreadsheet', { pageId: '999' });
    const comment = await setup().callJson('elementsspreadsheet_getSpreadsheet', { pageId: '900' });
    const hiddenContainer = await setup().callJson('elementsspreadsheet_getSpreadsheet', { pageId: '555', spreadsheet: 4 });
    const template = await setup().callJson('elementsspreadsheet_getSpreadsheet', { pageId: '555', spreadsheet: 5 });
    const outside = await setup().callJson('elementsspreadsheet_getSpreadsheet', { pageId: '555', spreadsheet: 6 });

    expect(sentTo(WORKBOOK)).toEqual([]);
    expect(hiddenPage.error).toContain('Page 999 was not found (404), or you may not see it.');
    expect(comment.error).toContain('Page 900 is not a page or blog post.');
    expect(hiddenContainer.error).toContain('Spreadsheet 4 on page 555 can\'t be read. The page its file is kept on was not found (404)');
    expect(hiddenContainer.error).not.toContain('777');
    expect(template.error).toContain('It is kept in a page template');
    expect(outside.error).toContain('Its macro names no file the app keeps it in.');
  });

  it('explains a page without spreadsheets, one past the last, and what the app refuses or can\'t find', async () => {
    routeRequests({ 'budget.json': failure(403, 'Forbidden') });

    const none = await setup().callJson('elementsspreadsheet_getSpreadsheet', { pageId: '558' });
    const past = await setup().callJson('elementsspreadsheet_getSpreadsheet', { pageId: '555', spreadsheet: 9 });
    const refused = await setup().callJson('elementsspreadsheet_getSpreadsheet', { pageId: '555' });
    const missing = await setup().callJson('elementsspreadsheet_getSpreadsheet', { pageId: '555', spreadsheet: 2 });

    expect(none.error).toContain('Page 558 shows no Elements spreadsheet.');
    expect(past.error).toContain('Page 555 shows 6 spreadsheet(s), not 9.');
    expect(refused.error).toContain('Elements Spreadsheet refused this (403)');
    expect(missing.error).toContain('Spreadsheet 2 on page 555 was not found (404).');
  });

  it('explains a workbook that came without sheets', async () => {
    routeRequests({ 'budget.json': { isLicenseValid: false, spreadsheet: null, messages: [{ type: 'ERROR', content: 'The license is <b>expired</b>.' }] } });

    const result = await setup().callJson('elementsspreadsheet_getSpreadsheet', { pageId: '555' });

    expect(result.error).toContain('Elements Spreadsheet sent no sheets for it. Its licence is not valid. The license is expired.');
  });
});
