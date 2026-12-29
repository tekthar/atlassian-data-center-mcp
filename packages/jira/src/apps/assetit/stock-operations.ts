import { asArray, asRecord } from '../../tools/context.js';
import { callAssetIt } from './client.js';
import { DEFAULT_ROWS, type StockKind } from './schemas.js';
import { defined, pageOf, pageSizeFor, stockItemOf } from './shape.js';

/*
 * The app's lists of accessories, components and consumables keep to the inventories the caller's permission groups
 * cover, and to the items checked out to them when a group lets them view only those. Its text search also matches
 * custom fields and suppliers, which the tools leave out, and how many rows it answers would tell what those hold. So
 * a search never goes to the app: the tools read the list SCANNED rows at a time from startAt and keep the items whose
 * name, category, location, department or manufacturer holds the text.
 */
export interface StockListArgs { kind: StockKind; search?: string; startAt?: number; maxResults?: number }

/** One of the page sizes the app takes. */
const SCANNED = 200;

const ROUTES: Record<StockKind, { url: string; plural: string }> = {
  accessory: { url: '/accessories', plural: 'accessories' },
  component: { url: '/components', plural: 'components' },
  consumable: { url: '/consumables', plural: 'consumables' },
};

type StockItem = ReturnType<typeof stockItemOf>;

const mentions = (item: StockItem, search: string) =>
  [item.name, item.category, item.location, item.department, item.manufacturer]
    .some((value) => value?.toLowerCase().includes(search.toLowerCase()));

const readStock = (kind: StockKind, offset: number, limit: number) =>
  callAssetIt(ROUTES[kind].url, { query: { offset, limit } },
    `IT Assets, License didn't answer about its ${ROUTES[kind].plural}`);

/** Up to `wanted` items holding the text among the next SCANNED rows, and the row after the last one looked at. */
async function searchStock(kind: StockKind, search: string, startAt: number, wanted: number) {
  const rows = asArray(asRecord(await readStock(kind, startAt, SCANNED)).values).map(asRecord).slice(0, SCANNED);
  const items: StockItem[] = [];
  let looked = 0;
  for (const row of rows) {
    if (items.length === wanted) break;
    looked += 1;
    const item = stockItemOf(row);
    if (mentions(item, search)) items.push(item);
  }
  const more = looked < rows.length || rows.length >= SCANNED;
  return defined({ kind, startAt, nextStartAt: more ? startAt + looked : undefined, items });
}

export async function listStock(args: StockListArgs) {
  const startAt = args.startAt ?? 0;
  const wanted = args.maxResults ?? DEFAULT_ROWS;
  if (args.search) return searchStock(args.kind, args.search, startAt, wanted);
  const size = pageSizeFor(wanted);
  const page = pageOf(await readStock(args.kind, startAt, size), startAt, wanted, size);
  return defined({
    kind: args.kind, startAt, total: page.total, nextStartAt: page.nextStartAt, items: page.rows.map(stockItemOf),
  });
}
