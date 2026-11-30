import { asRecord } from '../../tools/context.js';
import type { Column } from './tables.js';

/*
 * Rows read and written as STAGIL's ApiTable and TableUtilServiceImpl.getExpandMap shape them. A cell is
 * "field-<columnId>"; a select cell also has "field-<columnId>-name" with its option names, and a user cell with
 * display names. On a save STAGIL takes a select's option names from "field-<columnId>-name" when "field-<columnId>"
 * is absent, and a column left out of the body is emptied, so a change sends the row's other cells back as read.
 */

export type RowValues = Record<string, unknown>;

const cellKey = (column: Column) => `field-${column.id}`;
const namesKey = (column: Column) => `field-${column.id}-name`;
const NAMED_TYPES = new Set(['single_select', 'user_picker']);
const SELECT = 'single_select';
const FORMULA = 'formula';

function cellValue(row: Record<string, unknown>, column: Column): unknown {
  if (NAMED_TYPES.has(column.type) && namesKey(column) in row) return row[namesKey(column)];
  return row[cellKey(column)];
}

/** A row with its cells by column name. */
export function shapeRow(value: unknown, columns: Column[]) {
  const row = asRecord(value);
  return {
    id: row.id,
    position: row.orderPosition,
    values: Object.fromEntries(columns.map((column) => [column.name, cellValue(row, column) ?? null])),
  };
}

/** The column a caller named, by name in any case or by id. */
export function columnNamed(columns: Column[], wanted: string): Column {
  const text = wanted.trim();
  const match = columns.find((column) => column.name === text)
    ?? columns.find((column) => column.name.toLowerCase() === text.toLowerCase())
    ?? columns.find((column) => String(column.id) === text || cellKey(column) === text);
  if (match) return match;
  throw new Error(`The table has no column "${wanted}". Its columns: ${columns.map((column) => `"${column.name}"`).join(', ')}.`);
}

/** STAGIL 4.0.13 takes a select's option names only as a list, and refuses one name on its own as the wrong type. */
const asList = (value: unknown) => (Array.isArray(value) || value === null || value === undefined ? value : [value]);

/**
 * A select's option names as STAGIL stores them. STAGIL matches names exactly and answers a wrong one only with
 * "Wrong type of data for select", so names are matched here in any case, and an unknown one is refused with the
 * column's options.
 */
function optionNames(column: Column, value: unknown): unknown {
  const names = asList(value);
  if (!Array.isArray(names) || !column.options?.length) return names;
  return names.map((name) => {
    const option = column.options?.find((candidate) => candidate.toLowerCase() === String(name).trim().toLowerCase());
    if (option === undefined) {
      throw new Error(`"${String(name)}" is not an option of "${column.name}". Its options: ${column.options?.map((each) => `"${each}"`).join(', ')}.`);
    }
    return option;
  });
}

function carriedCells(row: Record<string, unknown>, columns: Column[]): RowValues {
  const cells: RowValues = {};
  for (const column of columns.filter((each) => each.type !== FORMULA)) {
    if (column.type === SELECT && namesKey(column) in row) cells[namesKey(column)] = asList(row[namesKey(column)]);
    else if (cellKey(column) in row) cells[cellKey(column)] = row[cellKey(column)];
  }
  return cells;
}

/** The body STAGIL saves a row from: the current row's cells, if any, with the given values by column name over them. */
export function rowBody(columns: Column[], values: RowValues, current?: unknown): RowValues {
  const body = current ? carriedCells(asRecord(current), columns) : {};
  for (const [name, value] of Object.entries(values)) {
    const column = columnNamed(columns, name);
    if (column.type === FORMULA) throw new Error(`"${column.name}" is a formula column, which STAGIL works out itself.`);
    delete body[cellKey(column)];
    delete body[namesKey(column)];
    if (column.type === SELECT) body[namesKey(column)] = optionNames(column, value);
    else body[cellKey(column)] = value;
  }
  return body;
}
