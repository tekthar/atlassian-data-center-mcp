import { crc32, deflateRawSync } from 'node:zlib';

/*
 * A one-sheet Excel workbook, for lists a person asked to keep. Unlike a CSV it opens in columns whatever the regional
 * settings of Excel are, keeps every alphabet and real dates, and never runs a cell's text as a formula. An .xlsx is a
 * ZIP of XML parts; these are the few Excel needs.
 */

export type WorkbookCell = string | Date;

export interface WorkbookSheet {
  /** Tab name; Excel allows up to 31 characters and none of []:*?/\ */
  name: string;
  header: string[];
  rows: WorkbookCell[][];
  /** Column widths, in characters. */
  widths: number[];
}

const DAY_MS = 86_400_000;
/** Excel counts days from 1899-12-30; this is 1970-01-01. */
const EXCEL_EPOCH_DAYS = 25_569;
const DATE_STYLE = 1;
const HEADER_STYLE = 2;
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const SHEET_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml';

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

/** XML text; characters XML doesn't allow are dropped, since one of them makes Excel refuse the whole file. */
const escapeXml = (text: string) =>
  text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/[&<>"]/g, (char) => ENTITIES[char]);

/** Excel's day number for the time this computer's clock shows at `at`. */
const excelDay = (at: Date) => (at.getTime() - at.getTimezoneOffset() * 60_000) / DAY_MS + EXCEL_EPOCH_DAYS;

const textCell = (text: string, style = 0) => `<c${style ? ` s="${style}"` : ''} t="inlineStr"><is><t xml:space="preserve">${escapeXml(text)}</t></is></c>`;

const cellXml = (cell: WorkbookCell) => (cell instanceof Date ? `<c s="${DATE_STYLE}"><v>${excelDay(cell)}</v></c>` : textCell(cell));

function sheetXml({ header, rows, widths }: WorkbookSheet): string {
  const columns = widths.map((width, i) => `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`).join('');
  const head = `<row>${header.map((title) => textCell(title, HEADER_STYLE)).join('')}</row>`;
  const body = rows.map((row) => `<row>${row.map(cellXml).join('')}</row>`).join('');
  return `${XML}<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    + `<cols>${columns}</cols><sheetData>${head}${body}</sheetData></worksheet>`;
}

const STYLES = `${XML}<styleSheet xmlns="${MAIN}"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd\\ hh:mm"/></numFmts>`
  + '<fonts count="2"><font/><font><b/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
  + '<borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf numFmtId="164" applyNumberFormat="1"/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>';

const parts = (sheet: WorkbookSheet): Record<string, string> => ({
  '[Content_Types].xml': `${XML}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>`
    + `<Override PartName="/xl/workbook.xml" ContentType="${SHEET_TYPE}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${SHEET_TYPE}.worksheet+xml"/>`
    + `<Override PartName="/xl/styles.xml" ContentType="${SHEET_TYPE}.styles+xml"/></Types>`,
  '_rels/.rels': `${XML}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${OFFICE}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  'xl/workbook.xml': `${XML}<workbook xmlns="${MAIN}" xmlns:r="${OFFICE}"><sheets><sheet name="${escapeXml(sheet.name)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  'xl/_rels/workbook.xml.rels': `${XML}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${OFFICE}/worksheet" Target="worksheets/sheet1.xml"/>`
    + `<Relationship Id="rId2" Type="${OFFICE}/styles" Target="styles.xml"/></Relationships>`,
  'xl/styles.xml': STYLES,
  'xl/worksheets/sheet1.xml': sheetXml(sheet),
});

/** The fields a ZIP entry repeats in its local header and in the directory: version, flags, method, time, date, sizes. */
function entryFields(name: Buffer, data: Buffer, packed: Buffer): Buffer {
  const fields = Buffer.alloc(26);
  fields.writeUInt16LE(20, 0);
  fields.writeUInt16LE(0x0800, 2); // names are UTF-8
  fields.writeUInt16LE(8, 4); // deflate
  fields.writeUInt16LE(0x21, 8); // 1980-01-01, the earliest date a ZIP can hold
  fields.writeUInt32LE(crc32(data), 10);
  fields.writeUInt32LE(packed.length, 14);
  fields.writeUInt32LE(data.length, 18);
  fields.writeUInt16LE(name.length, 22);
  return fields;
}

const LOCAL_HEADER = Buffer.from('504b0304', 'hex');
const DIRECTORY_HEADER = Buffer.from('504b01021400', 'hex');
const DIRECTORY_END = Buffer.from('504b050600000000', 'hex');

function zip(files: Record<string, string>): Buffer {
  const local: Buffer[] = [];
  const directory: Buffer[] = [];
  let offset = 0;
  for (const [path, text] of Object.entries(files)) {
    const name = Buffer.from(path);
    const data = Buffer.from(text);
    const packed = deflateRawSync(data);
    const fields = entryFields(name, data, packed);
    const entry = Buffer.concat([LOCAL_HEADER, fields, name, packed]);
    const place = Buffer.alloc(14); // comment length, disk and attributes, all zero, then the entry's offset
    place.writeUInt32LE(offset, 10);
    local.push(entry);
    directory.push(DIRECTORY_HEADER, fields, place, name);
    offset += entry.length;
  }
  const listing = Buffer.concat(directory);
  const end = Buffer.alloc(14);
  end.writeUInt16LE(local.length, 0);
  end.writeUInt16LE(local.length, 2);
  end.writeUInt32LE(listing.length, 4);
  end.writeUInt32LE(offset, 8);
  return Buffer.concat([...local, listing, DIRECTORY_END, end]);
}

/** The workbook as the bytes of an .xlsx file. */
export const buildWorkbook = (sheet: WorkbookSheet): Buffer => zip(parts(sheet));
