import { htmlToPlainText, xmlTags, type XmlTag } from '@mcp-dc/common';

/*
 * When the app's editor saves a spreadsheet, it also saves each sheet as an HTML table of what the sheet shows: hidden
 * rows left out, formulas worked out and values formatted, as of that save. The page's table view shows that HTML.
 * The tools read it a cell at a time with the common tag scanner, as text. A user mention in it is a `usermention`
 * tag naming a user key, which the text holds as a marker until the key is replaced by the user's display name.
 */
export const MENTION_MARK = '\u0001';

export interface SheetTable {
  rows: string[][];
  /** The user keys the rows' markers point at, by their place in this list. */
  mentionKeys: string[];
}

/** Where a mention's tags start and end in the HTML; whatever they enclose is left out for the user's name. */
interface Mention { start: number; end: number; key: string; open: boolean }

interface ReadState {
  html: string;
  table: SheetTable;
  depth: number;
  row?: string[];
  cell?: { start: number; span: number; mentions: Mention[] };
}

const CELL_TAGS = new Set(['td', 'th']);
const MAX_SPAN = 100;

/** The cell's text, each mention in it a marker holding its key's place in the table's list. */
function cellText(state: ReadState, end: number): string {
  const { html, table, cell } = state;
  let text = '';
  let position = cell?.start ?? end;
  for (const mention of cell?.mentions ?? []) {
    if (!table.mentionKeys.includes(mention.key)) table.mentionKeys.push(mention.key);
    const marker = `${MENTION_MARK}${table.mentionKeys.indexOf(mention.key)}${MENTION_MARK}`;
    text += `${html.slice(position, mention.start)} ${marker} `;
    position = mention.end;
  }
  return htmlToPlainText(text + html.slice(position, end));
}

function closeCell(state: ReadState, tag: XmlTag) {
  if (!state.cell || !state.row) return;
  state.row.push(cellText(state, tag.start), ...Array<string>(state.cell.span - 1).fill(''));
  state.cell = undefined;
}

function followMention(mentions: Mention[], tag: XmlTag) {
  const last = mentions[mentions.length - 1];
  if (tag.closing && last?.open) Object.assign(last, { end: tag.end, open: false });
  else if (!tag.closing && tag.attributes.key) {
    mentions.push({ start: tag.start, end: tag.end, key: tag.attributes.key, open: !tag.selfClosing });
  }
}

/** Follows one tag of the sheet's top table: its rows, their cells, and the mentions in a cell. */
function follow(state: ReadState, tag: XmlTag) {
  const name = tag.name.toLowerCase();
  if (name === 'usermention' && state.cell) followMention(state.cell.mentions, tag);
  if (name === 'table' && !tag.selfClosing) state.depth += tag.closing ? -1 : 1;
  if (state.depth !== 1) return;
  if (name === 'tr' && !tag.closing) state.row = [];
  else if (name === 'tr' && state.row) {
    state.table.rows.push(state.row);
    state.row = undefined;
  } else if (CELL_TAGS.has(name) && !tag.closing && state.row) {
    const span = Math.min(Math.max(Number(tag.attributes.colspan) || 1, 1), MAX_SPAN);
    state.cell = { start: tag.end, span, mentions: [] };
  } else if (CELL_TAGS.has(name) && tag.closing) closeCell(state, tag);
}

/** The rows of a sheet's saved HTML table, as the text of each cell; a merged cell's other columns are empty. */
export function readSheetTable(html: string): SheetTable {
  const state: ReadState = { html, table: { rows: [], mentionKeys: [] }, depth: 0 };
  for (const tag of xmlTags(html)) follow(state, tag);
  return state.table;
}

/** Text with each mention marker replaced by `@` and the name it points at. */
export function withNames(text: string, keys: string[], names: ReadonlyMap<string, string>): string {
  if (!text.includes(MENTION_MARK)) return text;
  return text.split(MENTION_MARK)
    .map((part, index) => (index % 2 === 1 ? `@${names.get(keys[Number(part)] ?? '') ?? 'someone'}` : part))
    .join('').split(' ').filter(Boolean).join(' ');
}
