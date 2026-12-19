import { UserService } from '../../confluence-client/services/UserService.js';
import { asArray, asRecord } from '../../tools/context.js';
import { defined, scalar, text } from '../shape.js';
import { storedRows, type StoredRow, type StoredValue } from './cells.js';
import { MENTION_MARK, readSheetTable, withNames } from './sheet-html.js';

/*
 * One sheet of a workbook the app answered, a page of rows at a time. The displayed view is the HTML table the editor
 * saved with the workbook, so formulas are worked out and hidden rows left out as of the last save; when a workbook
 * holds none for the sheet, its stored cells are given instead. A mention is named by the user's display name alone,
 * looked up as the caller, and a user Confluence won't show is "someone". Comments are counted, not read.
 */

export interface SheetRequest {
  sheet?: string;
  view?: 'displayed' | 'cells';
  /** The first row to give, from 1. */
  startRow?: number;
  maxRows?: number;
}

type JsonRecord = Record<string, unknown>;

interface Rows {
  totalRows: number;
  mentionKeys: string[];
  note?: string;
}

type SheetView = Rows & ({ view: 'displayed'; rows: string[][] } | { view: 'cells'; rows: StoredRow[] });

const DEFAULT_ROWS = 50;
const MAX_LOOKUPS = 50;
const NO_SAVED_VIEW =
  'The workbook holds no saved view of this sheet, so its stored cells are given, with formulas not worked out.';

/** The sheet asked for by id or name, or else the first the page shows, or else the first. */
function chooseSheet(sheets: JsonRecord[], wanted: string | undefined, shownIds: string[] | undefined): JsonRecord {
  if (wanted === undefined) return sheets.find((sheet) => shownIds?.includes(String(sheet.id))) ?? sheets[0];
  const lower = wanted.toLowerCase();
  const found = sheets.find((sheet) => sheet.id === wanted)
    ?? sheets.find((sheet) => String(sheet.name ?? '').toLowerCase() === lower);
  if (found) return found;
  const names = sheets.map((sheet) => sheet.name).join(', ');
  throw new Error(`The spreadsheet has no sheet "${wanted}". Its sheets: ${names}.`);
}

function trimRow(row: string[]): string[] {
  let length = row.length;
  while (length > 0 && row[length - 1] === '') length -= 1;
  return row.slice(0, length);
}

function viewOf(model: JsonRecord, sheet: JsonRecord, request: SheetRequest, start: number, count: number): SheetView {
  const saved = asArray(model.htmlContent).map(asRecord).find((entry) => entry.sheetId === sheet.id)?.html;
  if (request.view !== 'cells' && typeof saved === 'string' && saved) {
    const table = readSheetTable(saved);
    const rows = table.rows.slice(start, start + count).map(trimRow);
    return { view: 'displayed', rows, totalRows: table.rows.length, mentionKeys: table.mentionKeys };
  }
  const stored = storedRows(sheet, asArray(model.lists), start, count);
  return { view: 'cells', ...stored, note: request.view === 'cells' ? undefined : NO_SAVED_VIEW };
}

async function displayName(key: string): Promise<[string, string] | undefined> {
  try {
    const name = scalar(asRecord(await UserService.getUser(undefined, key)).displayName);
    return typeof name === 'string' && name ? [key, name] : undefined;
  } catch {
    return undefined;
  }
}

/** The display names of the users the values mention, looking up at most 50. */
async function mentionNames(values: StoredValue[], keys: string[]): Promise<Map<string, string>> {
  const used = values.filter((value): value is string => typeof value === 'string')
    .flatMap((value) => value.split(MENTION_MARK).filter((_, index) => index % 2 === 1))
    .map((index) => keys[Number(index)]).filter((key): key is string => key !== undefined);
  const found = await Promise.all([...new Set(used)].slice(0, MAX_LOOKUPS).map(displayName));
  return new Map(found.filter((entry): entry is [string, string] => entry !== undefined));
}

/** The view's rows with each mention named. */
async function named(view: SheetView): Promise<string[][] | StoredRow[]> {
  const values: StoredValue[] = view.view === 'displayed'
    ? view.rows.flat()
    : view.rows.flatMap((row) => Object.values(row.cells));
  const names = await mentionNames(values, view.mentionKeys);
  const name = <T extends StoredValue>(value: T) =>
    (typeof value === 'string' ? withNames(value, view.mentionKeys, names) : value);
  if (view.view === 'displayed') return view.rows.map((row) => row.map(name));
  return view.rows.map((row) => ({
    ...row,
    cells: Object.fromEntries(Object.entries(row.cells).map(([ref, value]) => [ref, name(value)])),
  }));
}

const messagesOf = (answer: JsonRecord) => asArray(answer.messages)
  .map((message) => text(asRecord(message).content))
  .filter((message): message is string => message !== undefined);

function noSheets(answer: JsonRecord): Error {
  const licence = answer.isLicenseValid === false ? ['Its licence is not valid.'] : [];
  const why = [...licence, ...messagesOf(answer)].join(' ');
  return new Error(`Elements Spreadsheet sent no sheets for it.${why ? ` ${why}` : ''}`);
}

/** A page of one sheet's rows from the workbook the app answered, and the workbook's sheets. */
export async function readSheet(answer: JsonRecord, shownIds: string[] | undefined, request: SheetRequest) {
  const model = asRecord(answer.spreadsheet);
  const sheets = asArray(model.sheets).map(asRecord);
  if (!sheets.length) throw noSheets(answer);
  const sheet = chooseSheet(sheets, request.sheet, shownIds);
  const start = (request.startRow ?? 1) - 1;
  const count = request.maxRows ?? DEFAULT_ROWS;
  const view = viewOf(model, sheet, request, start, count);
  return defined({
    workbook: scalar(asRecord(model.workbook).title),
    sheets: sheets.map((each) => defined({
      name: scalar(each.name),
      id: scalar(each.id),
      shownOnPage: shownIds ? shownIds.includes(String(each.id)) : undefined,
    })),
    sheet: scalar(sheet.name),
    view: view.view,
    startRow: start + 1,
    totalRows: view.totalRows,
    rows: await named(view),
    nextStartRow: start + count < view.totalRows ? start + count + 1 : undefined,
    comments: asArray(sheet.comments).length || undefined,
    licenseValid: answer.isLicenseValid === false ? false : undefined,
    messages: messagesOf(answer),
    note: view.note,
  });
}
