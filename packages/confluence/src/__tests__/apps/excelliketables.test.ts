import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../confluence-client/core/request.js';
import { EXCEL_LIKE_TABLES_CATALOG } from '../../apps/excelliketables/catalog.js';
import { registerExcelLikeTablesReadTools } from '../../apps/excelliketables/read-tools.js';
import { ATTACHMENTS, failure, PAGES, PROPERTIES, WORKBOOK } from './excelliketables-fixtures.js';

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

const CONTENT = '/rest/api/content/{id}';
const ATTACHMENT_LIST = '/rest/api/content/{id}/child/attachment';
const PROPERTY = '/rest/api/content/{id}/property/{key}';
const DOWNLOAD = '/download/attachments/{pageId}/{fileName}';
const SEARCH = '/rest/api/search';

const NO_FILE = 'It has no file on this page yet, so the page shows an empty table, or one from the template the page '
  + 'was created from, which these tools don\'t read.';
const SAVED = { version: 7, size: 48_213, savedAt: '2026-12-20T09:30:00.000Z', savedBy: 'Ana Lopez' };

function answer(options: RequestOptions, files: Record<string, unknown>): unknown {
  const pageId = String(options.path?.id ?? options.path?.pageId);
  if (options.url === CONTENT) return PAGES[pageId] ?? failure(404, 'Not Found');
  if (options.url === ATTACHMENT_LIST) {
    const found = pageId === '555' ? files[String(options.query?.filename)] : undefined;
    return { results: found ? [found] : [], size: found ? 1 : 0 };
  }
  if (options.url === PROPERTY) return PROPERTIES[String(options.path?.key)] ?? failure(404, 'Not Found');
  if (options.url === DOWNLOAD) {
    return options.path?.fileName === 'table-budget.json' ? WORKBOOK : failure(404, 'Not Found');
  }
  if (options.url === SEARCH) return { results: [], totalSize: 0 };
  return new Error(`Unexpected request to ${options.url}`);
}

function routeRequests(files: Record<string, unknown> = ATTACHMENTS, download?: () => unknown) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const result = options.url === DOWNLOAD && download ? download() : answer(options, files);
    if (result instanceof Error) throw result;
    return result;
  });
}

const sentTo = (url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions)
  .filter((options) => options.url === url);

function setup() {
  const recorder = createRecordingRegistrar();
  registerExcelLikeTablesReadTools(recorder.registrar, {
    instanceType: 'Confluence Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}

describe('Excel-like Tables tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(EXCEL_LIKE_TABLES_CATALOG.tools).sort());
    expect(Object.values(EXCEL_LIKE_TABLES_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(Object.values(EXCEL_LIKE_TABLES_CATALOG.toolsets).every((toolset) => !toolset.default)).toBe(true);
  });

  it('finds the pages that show a table or a read-only copy with Confluence\'s search', async () => {
    routeRequests();
    mockedRequest.mockResolvedValueOnce({
      totalSize: 1,
      results: [{
        content: { id: '555', type: 'page', title: 'Budget 2027', space: { key: 'FIN' } },
        lastModified: '2026-12-21T10:00:00.000Z',
      }],
    });

    const result = await setup().callJson('excelliketables_findPages', { spaceKey: 'FIN', title: 'Q3 "plan"' });

    const cql = 'macro in ("excel-like-tables", "excel-like-tables-read-only") AND type in (page, blogpost) '
      + 'AND space = "FIN" AND title ~ "Q3 \\"plan\\"" order by lastmodified desc';
    expect(sentTo(SEARCH)[0])
      .toMatchObject({ method: 'GET', query: { cql, limit: '25', start: '0', excerpt: 'none' } });
    expect(result.data).toEqual({
      cql, start: 0, total: 1,
      pages: [{
        pageId: '555', type: 'page', title: 'Budget 2027', space: 'FIN', lastModified: '2026-12-21T10:00:00.000Z',
      }],
    });
  });

  it('lists a page\'s tables with their titles and files, looking only on that page', async () => {
    routeRequests();

    const result = await setup().callJson('excelliketables_listPageTables', { pageId: '555' });

    expect(sentTo(CONTENT)).toEqual([expect.objectContaining({
      path: { id: '555' }, query: expect.objectContaining({ expand: 'body.storage,space' }),
    })]);
    const files = sentTo(ATTACHMENT_LIST).map((options) => [options.path?.id, options.query?.filename]);
    expect(files).toEqual([['555', 'table-budget.json'], ['555', 'table-copy.json'], ['555', 'table-fresh.json']]);
    expect(sentTo(ATTACHMENT_LIST).every((options) => options.query?.mediaType === 'application/json')).toBe(true);
    expect(sentTo(PROPERTY).map((options) => [options.path?.id, options.path?.key])).toEqual([
      ['555', 'excel-like-tables-meta_table-budget'],
      ['555', 'excel-like-tables-meta_table-copy'],
      ['555', 'excel-like-tables-meta_table-fresh'],
    ]);
    expect(sentTo(DOWNLOAD)).toEqual([]);
    expect(result.data).toEqual({
      pageId: '555', title: 'Budget 2027', type: 'page', space: 'FIN',
      tables: [
        { table: 1, name: 'table-budget', title: 'Budget by team', file: SAVED },
        { table: 2, name: 'table-copy', readOnly: true, file: { ...SAVED, version: 1, size: 900 } },
        { table: 3, name: 'table-fresh', unreadable: NO_FILE },
        { table: 4, unreadable: 'Its macro names its table in a form these tools don\'t read.' },
        { table: 5, unreadable: 'Its macro names no table.' },
      ],
    });
    const text = JSON.stringify(result.data);
    for (const hidden of ['ana.lopez', 'k-ana', 'avatar', '7777', '7778', 'secret']) expect(text).not.toContain(hidden);
  });

  it('reads the sheet a table opens at as of its last save, from Confluence\'s download of that version', async () => {
    routeRequests();

    const result = await setup().callJson('excelliketables_getTable', { pageId: '555' });

    expect(sentTo(DOWNLOAD)).toEqual([expect.objectContaining({
      method: 'GET', path: { pageId: '555', fileName: 'table-budget.json' }, query: { version: 7 },
    })]);
    const urls = mockedRequest.mock.calls.map((call) => String(call[1].url));
    expect(urls.filter((url) => url.includes('excel-like-tables'))).toEqual([]);
    expect(result.data).toEqual({
      pageId: '555', pageTitle: 'Budget 2027', table: 1, name: 'table-budget', title: 'Budget by team', file: SAVED,
      sheets: [
        { name: 'Notes', rows: 200, columns: 20 },
        { name: 'Budget', rows: 200, columns: 30 },
        { name: 'Archive', rows: 10, columns: 5, hidden: true },
      ],
      sheet: 'Budget', startRow: 1, lastRow: 6,
      rows: [
        { row: 1, cells: { A1: 'Item', B1: 'Cost', C1: 'Due' } },
        {
          row: 2, cells: { A2: 'Laptops', B2: 1200, C2: '2026-12-31', AB2: true },
          links: { AB2: 'https://example.com/order/42' },
        },
        {
          row: 3, hidden: true, cells: { A3: 'Spare', B3: 2400.5, C3: '2026-12-31T12:00:00' },
          formulas: { B3: '=SUM(B2:B2)*2' },
        },
        { row: 4, cells: { A4: { error: '#DIV/0!' } }, formulas: { A4: '=1/0', B4: '=NOW()' } },
        { row: 6, cells: { A6: 'Total' } },
      ],
      merged: ['A1:C1'], hiddenColumns: ['D'], comments: 1,
    });
    const text = JSON.stringify(result.data);
    for (const hidden of ['ana.lopez', 'k-ana', 'avatar', 'check with finance', 'Calibri', 'OADate']) {
      expect(text).not.toContain(hidden);
    }
  });

  it('reads another sheet by name a page of rows at a time, and names the sheets when one isn\'t there', async () => {
    routeRequests();

    const page = await setup()
      .callJson('excelliketables_getTable', { pageId: '555', sheet: 'budget', startRow: 2, maxRows: 2 });
    const notes = await setup().callJson('excelliketables_getTable', { pageId: '555', table: 1, sheet: 'Notes' });
    const missing = await setup().callJson('excelliketables_getTable', { pageId: '555', sheet: 'Forecast' });

    expect(page.data).toMatchObject({ sheet: 'Budget', startRow: 2, lastRow: 6, nextStartRow: 4 });
    expect((page.data as { rows: Array<{ row: number }> }).rows.map((row) => row.row)).toEqual([2, 3]);
    expect(page.data).not.toHaveProperty('merged');
    expect(notes.data).toMatchObject({ sheet: 'Notes', lastRow: 1, rows: [{ row: 1, cells: { A1: 'Read me' } }] });
    expect(missing.data).toBeUndefined();
    expect(missing.error).toContain('The table has no sheet "Forecast". Its sheets: Notes, Budget, Archive.');
  });

  it('reads nothing more of a page the caller may not see, and no other kind of content', async () => {
    routeRequests();

    const hidden = await setup().callJson('excelliketables_getTable', { pageId: '999' });
    const comment = await setup().callJson('excelliketables_listPageTables', { pageId: '900' });

    expect(hidden.error).toContain('Page 999 was not found (404), or you may not see it.');
    expect(comment.error).toContain('Page 900 is not a page or blog post.');
    expect(sentTo(CONTENT)).toHaveLength(2);
    expect(mockedRequest).toHaveBeenCalledTimes(2);
  });

  it('says why a table can\'t be read without asking the app for a template\'s table', async () => {
    routeRequests();

    const fresh = await setup().callJson('excelliketables_getTable', { pageId: '555', table: 3 });
    const unsafe = await setup().callJson('excelliketables_getTable', { pageId: '555', table: 4 });
    const beyond = await setup().callJson('excelliketables_getTable', { pageId: '555', table: 9 });
    const none = await setup().callJson('excelliketables_getTable', { pageId: '558' });

    expect(fresh.error).toContain(`Table 3 on page 555 can't be read. ${NO_FILE}`);
    expect(unsafe.error)
      .toContain('Table 4 on page 555 can\'t be read. Its macro names its table in a form these tools don\'t read.');
    expect(beyond.error).toContain('Page 555 shows 5 Excel-like table(s), not 9.');
    expect(none.error).toContain('Page 558 shows no Excel-like table.');
    expect(sentTo(DOWNLOAD)).toEqual([]);
    expect(sentTo(ATTACHMENT_LIST).map((options) => options.query?.filename)).toEqual(['table-fresh.json']);
  });

  it('reads a file Confluence serves as text, and refuses one too large or not a workbook', async () => {
    routeRequests(ATTACHMENTS, () => JSON.stringify(WORKBOOK));
    const asText = await setup().callJson('excelliketables_getTable', { pageId: '555', sheet: 'Notes' });

    routeRequests(ATTACHMENTS, () => 'not json');
    const garbled = await setup().callJson('excelliketables_getTable', { pageId: '555' });

    const huge = {
      ...(ATTACHMENTS['table-budget.json'] as object),
      extensions: { mediaType: 'application/json', fileSize: 20 * 1024 * 1024 },
    };
    routeRequests({ 'table-budget.json': huge });
    mockedRequest.mockClear();
    const tooLarge = await setup().callJson('excelliketables_getTable', { pageId: '555' });

    expect(asText.data).toMatchObject({ sheet: 'Notes', rows: [{ row: 1, cells: { A1: 'Read me' } }] });
    expect(garbled.error).toContain('The table\'s file is not a workbook these tools can read.');
    expect(tooLarge.error).toContain('The table\'s file is 20.0 MB, more than the 10 MB these tools read');
    expect(sentTo(DOWNLOAD)).toEqual([]);
  });
});
