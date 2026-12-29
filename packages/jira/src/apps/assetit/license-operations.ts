import { asArray, asRecord } from '../../tools/context.js';
import { issueKeysShown } from '../issue-access.js';
import { displayNames } from '../people.js';
import { callAssetIt } from './client.js';
import { DEFAULT_ROWS, HISTORY } from './schemas.js';
import {
  count, defined, historyEntryOf, historyKeysOf, licenseSummaryOf, linkedIssuesOf, nonEmpty, pageOf, pageSizeFor,
  positive, seatKeysOf, seatsOf,
} from './shape.js';

/*
 * The app's licence list keeps to the inventories the caller's permission groups cover, and its read by id also to
 * the licences with a seat checked out to them when a group lets them view only those, so the tools rely on both.
 * The name filter is matched on the licence's name alone. A licence's key, who it is licensed to and what it cost are
 * in the app's answers and never in the tools'. Seat holders are named by display name, and linked issues only when
 * Jira's search finds them.
 */
export interface LicenseListArgs { name?: string; startAt?: number; maxResults?: number }

export async function listLicenses(args: LicenseListArgs) {
  const startAt = args.startAt ?? 0;
  const wanted = args.maxResults ?? DEFAULT_ROWS;
  const size = pageSizeFor(wanted);
  const query = defined({
    offset: startAt, limit: size, filter: args.name ? JSON.stringify({ name: args.name }) : undefined,
  });
  const answer = await callAssetIt('/licenses', { query }, 'IT Assets, License didn\'t answer about its licences');
  const page = pageOf(answer, startAt, wanted, size);
  return defined({
    startAt, total: page.total, nextStartAt: page.nextStartAt, licenses: page.rows.map(licenseSummaryOf),
  });
}

export async function getLicense({ licenseId }: { licenseId: number }) {
  const missing = `IT Assets, License has no licence ${licenseId}, or keeps it from you`;
  const license = asRecord(await callAssetIt('/licenses/{id}', { path: { id: licenseId } }, missing));
  if (count(license.id) !== licenseId) throw new Error(`${missing}.`);
  const seats = asArray(license.licenseSeats).map(asRecord);
  const logs = asArray(license.ActionLogs).map(asRecord);
  const history = logs.slice(0, HISTORY);
  const linked = asArray(license.linkedIssues);
  const [shown, people] = await Promise.all([
    issueKeysShown(linked), displayNames([...seatKeysOf(seats), ...historyKeysOf(history)]),
  ]);
  return defined({
    ...licenseSummaryOf(license), ...seatsOf(seats, people), ...linkedIssuesOf(linked, shown),
    history: nonEmpty(history.map((log) => historyEntryOf(log, people))),
    historyNotListed: positive(logs.length - history.length),
  });
}
