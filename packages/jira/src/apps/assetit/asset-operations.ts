import { asArray, asRecord } from '../../tools/context.js';
import { issueKeysShown } from '../issue-access.js';
import { displayNames } from '../people.js';
import { userKeyOrMine } from '../user-key.js';
import { callAssetIt } from './client.js';
import { DEFAULT_ROWS, HISTORY } from './schemas.js';
import {
  assetSummaryOf, contentsOf, count, defined, historyEntryOf, historyKeysOf, holderKeysOf, linkedIssuesOf, nonEmpty,
  pageOf, pageSizeFor, type Json,
} from './shape.js';

/*
 * The app's asset list keeps to the inventories the caller's permission groups cover, and to the assets checked out
 * to them when a group lets them view only those. Reading an asset by id keeps to the inventories but not to the
 * second rule, and its history checks only that the caller may view some assets. So before giving an asset read by
 * id, the tools apply the app's own rule: an AssetIT administrator, or someone who may view all assets, sees it, and
 * someone who may view only their own sees it only when it is checked out to them; otherwise it is answered as not
 * there, and its history is read only after that. Linked issues are named only when Jira's search finds them.
 */
export interface AssetListArgs {
  name?: string; assetTag?: string; serial?: string; checkedOut?: boolean; startAt?: number; maxResults?: number;
}

const NO_LIST = 'IT Assets, License didn\'t answer about its assets';

export async function listAssets(args: AssetListArgs) {
  const startAt = args.startAt ?? 0;
  const wanted = args.maxResults ?? DEFAULT_ROWS;
  const size = pageSizeFor(wanted);
  const filter = defined({ name: args.name, assetTag: args.assetTag, serial: args.serial });
  const query = defined({
    offset: startAt, limit: size, status: args.checkedOut ? 'deployed' : undefined,
    filter: Object.keys(filter).length > 0 ? JSON.stringify(filter) : undefined,
  });
  const page = pageOf(await callAssetIt('/assets', { query }, NO_LIST), startAt, wanted, size);
  const people = await displayNames(page.rows.flatMap(holderKeysOf));
  return defined({
    startAt, total: page.total, nextStartAt: page.nextStartAt,
    assets: page.rows.map((asset) => assetSummaryOf(asset, people)),
  });
}

/** Whether the app's own rule lets the caller see this asset, which its read by id doesn't apply. */
async function mayViewAsset(asset: Json): Promise<boolean> {
  const mine = asRecord(await callAssetIt('/permissions/user', {}, 'IT Assets, License didn\'t answer about you'));
  const allowed = asArray(asRecord(mine.permissions).asset).map(String);
  if (mine.isAdmin === true || allowed.includes('view')) return true;
  if (!allowed.includes('viewAssigned') || typeof asset.assignedTo !== 'string') return false;
  return asset.assignedTo === await userKeyOrMine(undefined);
}

export async function getAsset({ assetId }: { assetId: number }) {
  const missing = `IT Assets, License has no asset ${assetId}, or keeps it from you`;
  const asset = asRecord(await callAssetIt('/assets/{id}', { path: { id: assetId } }, missing));
  if (count(asset.id) !== assetId || !(await mayViewAsset(asset))) throw new Error(`${missing}.`);
  const history = asArray(asRecord(await callAssetIt('/assets/{id}/history', {
    path: { id: assetId }, query: { offset: 0, limit: HISTORY },
  }, missing)).values).map(asRecord).slice(0, HISTORY);
  const linked = asArray(asset.linkedIssues);
  const [shown, people] = await Promise.all([
    issueKeysShown(linked), displayNames([...holderKeysOf(asset), ...historyKeysOf(history)]),
  ]);
  return defined({
    ...assetSummaryOf(asset, people), ...contentsOf(asset), ...linkedIssuesOf(linked, shown),
    history: nonEmpty(history.map((log) => historyEntryOf(log, people))),
  });
}
