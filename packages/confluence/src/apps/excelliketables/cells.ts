import { asArray, asRecord } from '../../tools/context.js';
import { columnName } from '../elementsspreadsheet/cells.js';
import { MAX_TEXT } from '../shape.js';

/*
 * The app saves a table as SpreadJS's workbook JSON. A sheet keeps its cells in `data.dataTable`, by 0-based row and
 * then column. A cell keeps its value, and a formula cell its formula, without the leading "=", beside the value
 * SpreadJS last worked out for it. Dates are kept as "/OADate(n)/", days since 30 December 1899, rich text keeps its
 * plain text beside its runs, and an error is kept as `{_error}`. Styles are left out.
 */

export type CellValue = string | number | boolean | { error: string };

export interface TableRow {
  /** The row's number in the sheet, from 1. */
  row: number;
  hidden?: true;
  cells: Record<string, CellValue>;
  formulas?: Record<string, string>;
  links?: Record<string, string>;
}

type JsonRecord = Record<string, unknown>;

const OA_DATE = /^\/OADate\((-?\d{1,7}(?:\.\d{1,17})?)\)\/$/;
const OA_EPOCH = Date.UTC(1899, 11, 30);
const DAY = 86_400_000;
const INDEX = /^\d{1,7}$/;

/** A SpreadJS date as an ISO date, with its time of day when it has one, as written, without a time zone. */
function isoDate(days: number): string {
  const iso = new Date(OA_EPOCH + Math.round(days * DAY)).toISOString();
  return Number.isInteger(days) ? iso.slice(0, 10) : iso.slice(0, 19);
}

const cut = (value: string) => (value.length > MAX_TEXT
  ? `${value.slice(0, MAX_TEXT)}… (cut at ${MAX_TEXT} characters)`
  : value);

function textValue(value: string): string | undefined {
  const date = OA_DATE.exec(value);
  if (date) return isoDate(Number(date[1]));
  return value ? cut(value) : undefined;
}

/** A cell's value as the tools give it, or nothing when it holds none they read. */
export function cellValue(value: unknown): CellValue | undefined {
  if (typeof value === 'string') return textValue(value);
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  const record = asRecord(value);
  if (typeof record._error === 'string') return { error: record._error };
  if (typeof record.text === 'string') return textValue(record.text);
  const runs = asArray(record.richText).map((run) => asRecord(run).text).filter((text) => typeof text === 'string');
  return runs.length ? textValue(runs.join('')) : undefined;
}

const formulaOf = (cell: JsonRecord) => (typeof cell.formula === 'string' && cell.formula.trim()
  ? cut(cell.formula.startsWith('=') ? cell.formula : `=${cell.formula}`)
  : undefined);

const linkOf = (cell: JsonRecord) => {
  const url = asRecord(cell.hyperlink).url;
  return typeof url === 'string' && url.trim() ? cut(url.trim()) : undefined;
};

/** Whether the row or column at this index is hidden, by SpreadJS's `rows` or `columns` list. */
export const isHidden = (list: unknown, index: number) => asRecord(asArray(list)[index]).visible === false;

/** The sheet's rows in `data.dataTable`, by 0-based index, in order, with their cells by 0-based column. */
export function dataRows(sheet: JsonRecord): Array<[number, JsonRecord]> {
  return Object.entries(asRecord(asRecord(sheet.data).dataTable))
    .filter(([index]) => INDEX.test(index))
    .map(([index, cells]): [number, JsonRecord] => [Number(index), asRecord(cells)])
    .sort(([a], [b]) => a - b);
}

/** One row's cells that hold a value, a formula or a link, by reference such as B3; nothing when none do. */
export function tableRow(sheet: JsonRecord, index: number, cells: JsonRecord): TableRow | undefined {
  const hidden = isHidden(sheet.rows, index) ? { hidden: true as const } : {};
  const row: TableRow = { row: index + 1, ...hidden, cells: {} };
  for (const [column, raw] of Object.entries(cells)) {
    if (!INDEX.test(column)) continue;
    const cell = asRecord(raw);
    const ref = `${columnName(Number(column))}${index + 1}`;
    const [value, formula, link] = [cellValue(cell.value), formulaOf(cell), linkOf(cell)];
    if (value !== undefined) row.cells[ref] = value;
    if (formula) row.formulas = { ...row.formulas, [ref]: formula };
    if (link) row.links = { ...row.links, [ref]: link };
  }
  return Object.keys(row.cells).length || row.formulas || row.links ? row : undefined;
}
