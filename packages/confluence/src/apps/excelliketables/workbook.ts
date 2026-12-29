import { asArray, asRecord } from '../../tools/context.js';
import { columnName } from '../elementsspreadsheet/cells.js';
import { defined, scalar } from '../shape.js';
import { dataRows, isHidden, tableRow, type TableRow } from './cells.js';

/*
 * One sheet of a table's workbook, a page of rows at a time. SpreadJS keeps the sheets by name, each with its place
 * among them, its size, its hidden rows and columns, its merged ranges and its comments. The page opens a table at its
 * active sheet, so that is the sheet given unless another is asked for. Pictures, charts, shapes, styles and the text
 * of comments are left out.
 */

export interface SheetRequest {
  sheet?: string;
  /** The first row to give, from 1. */
  startRow?: number;
  maxRows?: number;
}

type JsonRecord = Record<string, unknown>;

interface Sheet {
  name: string;
  index: number;
  sheet: JsonRecord;
}

const DEFAULT_ROWS = 50;
const MAX_LISTED = 200;
const HIDDEN_SHEET = new Set<unknown>([false, 0, 2]);

/** The workbook's sheets, in the order its tabs show them. */
function sheetsOf(workbook: JsonRecord): Sheet[] {
  return Object.entries(asRecord(workbook.sheets))
    .map(([key, value], order) => {
      const sheet = asRecord(value);
      const index = typeof sheet.index === 'number' ? sheet.index : order;
      return { name: String(scalar(sheet.name) ?? key), index, sheet };
    })
    .sort((a, b) => a.index - b.index);
}

/** The sheet asked for by name, or else the active one, or else the first. */
function chooseSheet(sheets: Sheet[], wanted: string | undefined, active: unknown): Sheet {
  if (wanted === undefined) return sheets.find((each) => each.index === active) ?? sheets[0];
  const lower = wanted.toLowerCase();
  const found = sheets.find((each) => each.name === wanted) ?? sheets.find((each) => each.name.toLowerCase() === lower);
  if (found) return found;
  throw new Error(`The table has no sheet "${wanted}". Its sheets: ${sheets.map((each) => each.name).join(', ')}.`);
}

const count = (value: unknown) => (typeof value === 'number' && Number.isInteger(value) ? value : undefined);

const summary = ({ name, sheet }: Sheet) => defined({
  name, rows: count(sheet.rowCount), columns: count(sheet.columnCount),
  hidden: HIDDEN_SHEET.has(sheet.visible) ? true : undefined,
});

/** The rows from `start` (from 0), at most `size` of them, that hold something, and the last row that does. */
function pageOfRows(sheet: JsonRecord, start: number, size: number) {
  const rows: TableRow[] = [];
  let lastRow = 0;
  for (const [index, cells] of dataRows(sheet)) {
    const row = tableRow(sheet, index, cells);
    if (!row) continue;
    lastRow = row.row;
    if (index >= start && index < start + size) rows.push(row);
  }
  return { rows, lastRow };
}

/** The merged ranges that reach into rows `start` to `end` (from 0, `end` excluded), such as A1:C1. */
function mergedRanges(sheet: JsonRecord, start: number, end: number): string[] {
  return asArray(sheet.spans).map(asRecord).flatMap(({ row, rowCount, col, colCount }) => {
    const [top, height, left, width] = [row, rowCount, col, colCount].map(count);
    if (top === undefined || height === undefined || left === undefined || width === undefined) return [];
    if (top < 0 || left < 0 || height < 1 || width < 1 || top >= end || top + height <= start) return [];
    return [`${columnName(left)}${top + 1}:${columnName(left + width - 1)}${top + height}`];
  }).slice(0, MAX_LISTED);
}

const hiddenColumns = (sheet: JsonRecord) => asArray(sheet.columns)
  .flatMap((_column, index) => (isHidden(sheet.columns, index) ? [columnName(index)] : []))
  .slice(0, MAX_LISTED);

/** A page of one sheet's rows from the table's workbook, and the workbook's sheets. */
export function readTableSheet(workbook: JsonRecord, request: SheetRequest) {
  const sheets = sheetsOf(workbook);
  if (!sheets.length) throw new Error('The table\'s file holds no sheets.');
  const chosen = chooseSheet(sheets, request.sheet, workbook.activeSheetIndex);
  const start = (request.startRow ?? 1) - 1;
  const size = request.maxRows ?? DEFAULT_ROWS;
  const { rows, lastRow } = pageOfRows(chosen.sheet, start, size);
  return defined({
    sheets: sheets.map(summary),
    sheet: chosen.name,
    startRow: start + 1,
    lastRow,
    rows,
    nextStartRow: start + size < lastRow ? start + size + 1 : undefined,
    merged: mergedRanges(chosen.sheet, start, start + size),
    hiddenColumns: hiddenColumns(chosen.sheet),
    comments: asArray(chosen.sheet.comments).length || undefined,
  });
}
