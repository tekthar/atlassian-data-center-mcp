/* Pages, attachments, content properties and a SpreadJS workbook as Confluence answers them, for the tests. */

export const failure = (status: number, statusText: string) =>
  Object.assign(new Error(statusText), { status, statusText });

const parameters = (params: Record<string, string>) => Object.entries(params)
  .map(([key, value]) => `<ac:parameter ac:name="${key}">${value}</ac:parameter>`).join('');

const macro = (name: string, params: Record<string, string>) =>
  `<ac:structured-macro ac:name="${name}" ac:schema-version="1">${parameters(params)}</ac:structured-macro>`;

const STORAGE = [
  '<p>Costs</p>',
  macro('excel-like-tables', {
    name: 'table-budget', height: '400', attachmentId: '9001', hash: 'h1', 'dummy-force-open': 'x',
  }),
  macro('excel-like-tables-read-only', { name: 'table-copy', attachmentId: '7777', hash: 'h2' }),
  macro('excel-like-tables', { name: 'table-fresh' }),
  macro('excel-like-tables', { name: '../../secret', attachmentId: '7778' }),
  macro('excel-like-tables', { height: '300' }),
  '<ac:structured-macro ac:name="info"><ac:rich-text-body><p>Not a table</p></ac:rich-text-body></ac:structured-macro>',
].join('');

export const PAGES: Record<string, unknown> = {
  555: { id: '555', type: 'page', title: 'Budget 2027', space: { key: 'FIN' }, body: { storage: { value: STORAGE } } },
  558: {
    id: '558', type: 'page', title: 'No tables', space: { key: 'FIN' }, body: { storage: { value: '<p>None</p>' } },
  },
  900: { id: '900', type: 'comment', title: 'Re: Budget' },
};

const ANA = {
  type: 'known', username: 'ana.lopez', userKey: 'k-ana', displayName: 'Ana Lopez',
  profilePicture: { path: '/download/attachments/avatar-ana.png' },
};

const attachment = (title: string, number: number, fileSize: number) => ({
  id: `att${number}${fileSize}`, type: 'attachment', title,
  version: { number, when: '2026-12-20T09:30:00.000Z', by: ANA, message: 'Excel-like Tables' },
  extensions: { mediaType: 'application/json', fileSize, comment: 'Excel-like Tables' },
  _links: { download: `/download/attachments/555/${title}?version=${number}` },
});

export const ATTACHMENTS: Record<string, unknown> = {
  'table-budget.json': attachment('table-budget.json', 7, 48_213),
  'table-copy.json': attachment('table-copy.json', 1, 900),
};

export const PROPERTIES: Record<string, unknown> = {
  'excel-like-tables-meta_table-budget': {
    id: '31', key: 'excel-like-tables-meta_table-budget', value: { tableDisplayName: '  Budget by team ', id: 'p1' },
    version: { number: 2, by: ANA },
  },
};

export const WORKBOOK = {
  version: '17.0.4',
  activeSheetIndex: 1,
  sheets: {
    Notes: {
      name: 'Notes', index: 0, rowCount: 200, columnCount: 20, data: { dataTable: { 0: { 0: { value: 'Read me' } } } },
    },
    Budget: {
      name: 'Budget', index: 1, rowCount: 200, columnCount: 30,
      rows: [null, null, { size: 20, visible: false }],
      columns: [null, null, null, { visible: false }],
      spans: [{ row: 0, rowCount: 1, col: 0, colCount: 3 }, { row: 90, rowCount: 2, col: 0, colCount: 1 }],
      comments: [{ rowIndex: 1, colIndex: 1, text: 'Ana Lopez: check with finance' }],
      data: {
        dataTable: {
          0: { 0: { value: 'Item', style: { font: 'bold 11pt Calibri' } }, 1: { value: 'Cost' }, 2: { value: 'Due' } },
          1: {
            0: { value: { richText: [{ text: 'Lap' }, { style: {}, text: 'tops' }] } },
            1: { value: 1200 },
            2: { value: '/OADate(46387)/' },
            27: { value: true, hyperlink: { url: 'https://example.com/order/42', tooltip: 'Order' } },
          },
          2: {
            0: { value: 'Spare' }, 1: { value: 2400.5, formula: 'SUM(B2:B2)*2' }, 2: { value: '/OADate(46387.5)/' },
          },
          3: {
            0: { value: { _error: '#DIV/0!', _code: 7 }, formula: '=1/0' },
            1: { formula: 'NOW()' },
            2: { style: { backColor: 'red' } },
            3: { value: '' },
          },
          5: { 0: { value: { richText: [{ text: 'Total' }], text: 'Total' } } },
        },
      },
    },
    Archive: { name: 'Archive', index: 2, visible: 0, rowCount: 10, columnCount: 5, data: { dataTable: {} } },
  },
};
