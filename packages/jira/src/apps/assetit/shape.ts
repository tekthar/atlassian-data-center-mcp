import { asArray, asRecord } from '../../tools/context.js';
import { issueKeyOf, type IssueView, type Shown } from '../issue-access.js';
import type { People } from '../people.js';
import { LISTED, PAGE_SIZES } from './schemas.js';

/*
 * The app answers with its own objects as Gson writes them: dates as text in the server's format, flags as 0 or 1,
 * and people by Jira user key, which the tools turn into display names. A licence's key (`serial`), who it is licensed
 * to (`licenseName`, `licenseEmail`), purchase dates, costs, currencies and order numbers, suppliers, depreciation,
 * notes, custom fields, images, signatures and the details of each change are never copied into the tools' answers.
 */
export type Json = Record<string, unknown>;

export const defined = <T extends Json>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as Partial<T>;

export const text = (value: unknown, max = 255) => {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const trimmed = value.trim();
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
};
export const count = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);
export const positive = (value: number) => (value > 0 ? value : undefined);
export const nonEmpty = <T>(items: T[]) => (items.length > 0 ? items : undefined);
const nameOf = (value: unknown) => text(asRecord(value).name);
const flagOf = (value: unknown) => {
  if (value === 1 || value === true) return true;
  return value === 0 || value === false ? false : undefined;
};
const userKey = (value: unknown) => text(value, 1000);

/** The smallest of the app's page sizes that holds `rows`. */
export const pageSizeFor = (rows: number) =>
  PAGE_SIZES.find((size) => size >= rows) ?? PAGE_SIZES[PAGE_SIZES.length - 1];

/**
 * The first `wanted` rows of a page the app gave for `startAt`, and where the next starts. The app counts the total
 * only for the first page; later ones say there is more by coming back full.
 */
export function pageOf(answer: unknown, startAt: number, wanted: number, size: number) {
  const page = asRecord(answer);
  const all = asArray(page.values).map(asRecord);
  const rows = all.slice(0, wanted);
  const total = count(page.total);
  const next = startAt + rows.length;
  const more = total === undefined ? all.length > rows.length || all.length >= size : next < total;
  return { rows, total, nextStartAt: more && rows.length > 0 ? next : undefined };
}

/** An asset named by its id, asset tag and name. */
export const assetRefOf = (value: unknown) => {
  const asset = asRecord(value);
  return defined({ id: count(asset.id), assetTag: text(asset.assetTag), name: text(asset.name) });
};

/** The user key of the person an asset is checked out to, if it is checked out to a person. */
export const holderKeysOf = (asset: Json) => {
  const key = userKey(asset.assignedTo);
  return asset.assignedType === 'user' && key ? [key] : [];
};

/** Who or what has an asset: a person by display name, a location or another asset; nothing when it is free. */
function holderOf(asset: Json, people: People) {
  const type = text(asset.assignedType, 20);
  const ref = userKey(asset.assignedTo);
  if (!type || !ref) return undefined;
  if (type === 'user') return defined({ type, name: people.get(ref) });
  if (type === 'asset') return { type, ...assetRefOf(asRecord(asset.parentAsset).asset) };
  if (type === 'location') return defined({ type, name: nameOf(asRecord(asset.assetLocation).location) });
  return { type };
}

/** An asset as the list gives it, without purchase details, notes or custom fields. */
export const assetSummaryOf = (asset: Json, people: People) => defined({
  id: count(asset.id), assetTag: text(asset.assetTag), name: text(asset.name), serial: text(asset.serial),
  model: nameOf(asset.assetModel), modelNumber: text(asRecord(asset.assetModel).modelNumber),
  category: nameOf(asset.category) ?? text(asset.categoryName),
  manufacturer: text(asset.manufacturerName) ?? nameOf(asRecord(asset.assetModel).manufacturer),
  status: nameOf(asset.statusLabel), location: nameOf(asset.location), department: nameOf(asset.department),
  inventory: nameOf(asset.inventory), checkedOutTo: holderOf(asset, people), lastCheckout: text(asset.lastCheckout),
  expectedCheckin: text(asset.expectedCheckin), warrantyMonths: count(asset.warrantyMonths),
  requestable: flagOf(asset.requestable), nextAuditDate: text(asset.nextAuditDate),
});

/** What an asset holds: its child assets and the licence seats checked out to it, the first LISTED of each. */
export function contentsOf(asset: Json) {
  const children = asArray(asset.childAssets).map((row) => assetRefOf(asRecord(row).subAsset));
  const seats = asArray(asset.licensesAsset).map(asRecord).map((seat) => defined({
    id: count(seat.licenseId) ?? count(asRecord(seat.license).id), name: nameOf(seat.license),
    seats: count(seat.assignedQty),
  }));
  return {
    lastAuditDate: text(asset.lastAuditDate), checkouts: count(asset.checkoutCounter),
    childAssets: nonEmpty(children.slice(0, LISTED)), childAssetsNotListed: positive(children.length - LISTED),
    licenses: nonEmpty(seats.slice(0, LISTED)), licensesNotListed: positive(seats.length - LISTED),
  };
}

/** A licence with its seat counts and dates, without its key, who it is licensed to or what it cost. */
export const licenseSummaryOf = (license: Json) => defined({
  id: count(license.id), name: text(license.name), manufacturer: nameOf(license.manufacturer),
  category: nameOf(license.category), department: nameOf(license.department), inventory: nameOf(license.inventory),
  seats: count(license.seats), seatsInUse: count(license.licenseSeatCount), seatsAvailable: count(license.available),
  expirationDate: text(license.expirationDate), terminationDate: text(license.terminationDate),
  maintained: flagOf(license.maintained), reassignable: flagOf(license.reassignable),
});

/** The user keys of the people holding seats. */
export const seatKeysOf = (seats: Json[]) => seats.map((seat) => userKey(seat.assignedTo))
  .filter((key): key is string => key !== undefined);

/** A seat: the person by display name, or the asset, and how many seats; nothing for a person Jira doesn't show. */
function seatOf(seat: Json, people: People) {
  const quantity = count(seat.assignedQty);
  const key = userKey(seat.assignedTo);
  if (key) {
    const person = people.get(key);
    return person ? defined({ person, quantity }) : undefined;
  }
  const asset = assetRefOf(seat.asset);
  return Object.keys(asset).length > 0 ? defined({ asset, quantity }) : defined({ quantity });
}

/** A licence's seats, the first LISTED named; people Jira doesn't show are counted. */
export function seatsOf(seats: Json[], people: People) {
  const listed = seats.slice(0, LISTED);
  const rows = listed.map((seat) => seatOf(seat, people));
  const kept = rows.filter((row) => row !== undefined);
  return {
    seatHolders: nonEmpty(kept), seatHoldersHidden: positive(rows.length - kept.length),
    seatHoldersNotListed: positive(seats.length - listed.length),
  };
}

/** An accessory, component or consumable with how many there are, without purchase details or who has them. */
export function stockItemOf(item: Json) {
  const quantity = count(item.qty);
  const available = count(item.available);
  const minimum = count(item.minAmt);
  return defined({
    id: count(item.id), name: text(item.name), category: nameOf(item.category),
    manufacturer: nameOf(item.manufacturer), modelNumber: text(item.modelNumber), itemNumber: text(item.itemNo),
    location: nameOf(item.location), department: nameOf(item.department), inventory: nameOf(item.inventory),
    quantity, available, minimum: minimum || undefined,
    lowStock: available !== undefined && minimum ? available <= minimum : undefined,
  });
}

/** The user keys an entry of history names: who made the change, and the person an item went to. */
export const historyKeysOf = (logs: Json[]) => logs
  .flatMap((log) => [log.updatedBy, log.targetType === 'user' ? log.targetId : undefined])
  .map(userKey).filter((key): key is string => key !== undefined);

/** An entry of history: what happened, when, by whom, and to which item and person, location or asset. */
export function historyEntryOf(log: Json, people: People) {
  const targetType = text(log.targetType, 20);
  const target = targetType === 'user'
    ? defined({ type: targetType, name: people.get(userKey(log.targetId) ?? '') })
    : targetType && defined({ type: targetType, name: text(log.targetName) });
  const item = defined({ type: text(log.itemType, 20), name: text(log.itemName) });
  return defined({
    when: text(log.createdAt), action: text(log.actionType, 100), by: people.get(userKey(log.updatedBy) ?? ''),
    item: Object.keys(item).length > 0 ? item : undefined, target: target || undefined,
    expectedCheckin: text(log.expectedCheckin),
  });
}

/** The issues linked to an item that Jira's search found for the caller, and how many it didn't. */
export function linkedIssuesOf(keys: unknown[], shown: Shown) {
  const wanted = [...new Set(keys.map(issueKeyOf).filter((key): key is string => key !== undefined))];
  const issues = wanted.map((key) => shown.get(key)).filter((issue): issue is IssueView => issue !== undefined);
  return { linkedIssues: nonEmpty(issues), linkedIssuesHidden: positive(wanted.length - issues.length) };
}
