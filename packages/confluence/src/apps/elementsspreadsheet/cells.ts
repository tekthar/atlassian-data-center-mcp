import { asArray, asRecord } from '../../tools/context.js';
import { scalar } from '../shape.js';
import { MENTION_MARK } from './sheet-html.js';

/*
 * The app stores a sheet as cells, each at a 0-based row and column with a type and a value. It doesn't store what a
 * formula works out to, since its editor works that out in the browser, so a formula cell is given as its formula.
 * Rich text is a Slate document kept as JSON, whose user mentions name a user key; the text holds a marker for each
 * until the keys are replaced by names. A list cell names an option of one of the workbook's lists.
 */

export type StoredValue = string | number | boolean | { formula: string } | { error: string };

export interface StoredRow {
  /** The row's number in the sheet, from 1. */
  row: number;
  hidden?: true;
  cells: Record<string, StoredValue>;
  links?: Record<string, string>;
}

type JsonRecord = Record<string, unknown>;

/** A column's letters, from 0: A to Z, then AA. */
export function columnName(index: number): string {
  let name = '';
  for (let rest = index + 1; rest > 0; rest = Math.floor((rest - 1) / 26)) {
    name = String.fromCharCode(65 + ((rest - 1) % 26)) + name;
  }
  return name;
}

/** A value kept as JSON text, or as it came when it isn't. */
function parsed(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function mark(keys: string[], key: string): string {
  if (!keys.includes(key)) keys.push(key);
  return ` ${MENTION_MARK}${keys.indexOf(key)}${MENTION_MARK} `;
}

/** A Slate node's text: its own, its leaves' and its children's, with a marker for each mention. */
function nodeText(node: JsonRecord, keys: string[]): string {
  const data = asRecord(node.data);
  if (node.object === 'inline' && typeof data.userKey === 'string') return mark(keys, data.userKey);
  if (node.object === 'inline' && typeof data.dateTime === 'string') return data.dateTime;
  if (typeof node.text === 'string') return node.text;
  return [...asArray(node.leaves), ...asArray(node.nodes)].map((child) => nodeText(asRecord(child), keys)).join('');
}

function richText(value: unknown, keys: string[]): string {
  const document = parsed(value);
  if (typeof document === 'string') return document;
  return asArray(asRecord(document).nodes).map((block) => nodeText(asRecord(block), keys)).join('\n').trim();
}

/** The option a list cell picked, or the cell a range list points at. */
function listValue(value: unknown, lists: unknown[], keys: string[]): StoredValue | undefined {
  const item = asRecord(parsed(value));
  const cellData = asRecord(item._cellData);
  if (item._listType === 'RANGE') {
    return cellData._type === 'LIST' ? undefined : typed(cellData._type, cellData._value, lists, keys);
  }
  const list = lists.map(asRecord).find((candidate) => candidate.id === item._listId);
  const option = asArray(list?.options).map(asRecord).find((candidate) => candidate.id === item._optionId);
  return scalar(option?.value);
}

/** The app keeps a date as day/month/year; given as year-month-day so it can't be misread. */
const isoDate = (value: string) => value.replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, '$3-$2-$1');

function typed(type: unknown, value: unknown, lists: unknown[], keys: string[]): StoredValue | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (type === 'FORMULA') return { formula: String(value) };
  if (type === 'ERROR') return { error: String(value) };
  if (type === 'RICH_TEXT') return richText(value, keys) || undefined;
  if (type === 'LIST') return listValue(value, lists, keys);
  if (type === 'DATE' && typeof value === 'string') return isoDate(value);
  return scalar(value);
}

export interface StoredSheet {
  rows: StoredRow[];
  /** How many rows the sheet has, counting those with no cells. */
  totalRows: number;
  mentionKeys: string[];
}

function rowOf(rows: Map<number, StoredRow>, index: number, hidden: boolean): StoredRow {
  const found = rows.get(index) ?? { row: index + 1, ...(hidden ? { hidden: true as const } : {}), cells: {} };
  rows.set(index, found);
  return found;
}

/** The sheet's rows from `start` (from 0), at most `count` of them, holding only their cells with a value. */
export function storedRows(sheet: JsonRecord, lists: unknown[], start: number, count: number): StoredSheet {
  const rowInfo = asArray(sheet.rows).map(asRecord);
  const rows = new Map<number, StoredRow>();
  const mentionKeys: string[] = [];
  let lastRow = rowInfo.length - 1;
  for (const cell of asArray(sheet.cells).map(asRecord)) {
    const { row, column } = asRecord(cell.cellReference);
    if (typeof row !== 'number' || typeof column !== 'number' || row < 0 || column < 0) continue;
    lastRow = Math.max(lastRow, row);
    const value = row >= start && row < start + count ? typed(cell.type, cell.value, lists, mentionKeys) : undefined;
    if (value === undefined) continue;
    const ref = `${columnName(column)}${row + 1}`;
    const stored = rowOf(rows, row, rowInfo[row]?.hidden === true);
    stored.cells[ref] = value;
    if (typeof cell.urlLink === 'string' && cell.urlLink) stored.links = { ...stored.links, [ref]: cell.urlLink };
  }
  return { rows: [...rows.values()].sort((a, b) => a.row - b.row), totalRows: lastRow + 1, mentionKeys };
}
