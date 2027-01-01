import { asRecord } from '../../tools/context.js';
import { displayNamesOfKeys } from '../people.js';
import { readExporter } from './client.js';
import { DEFAULT_SCHEDULES } from './schemas.js';
import { defined, peopleOf, rowsOf, runOf, scheduleOf } from './shape.js';

/*
 * The app gives a person their own scheduled exports and a Jira administrator everyone's, sorted by name, and the same
 * for one schedule's log; it answers the log of any other schedule with an empty object. One more schedule than asked
 * for is read, to say whether there are more. People are named by display name only, as Jira shows them to the caller.
 */
export async function listScheduledExports(args: { startAt?: number; maxResults?: number }) {
  const startAt = args.startAt ?? 0;
  const maxResults = args.maxResults ?? DEFAULT_SCHEDULES;
  const query = { start: startAt, limit: maxResults + 1 };
  const rows = rowsOf(await readExporter('/schedule', 'the scheduled exports', query));
  const listed = rows.slice(0, maxResults);
  const people = await displayNamesOfKeys(listed.flatMap(peopleOf));
  return defined({
    startAt, schedules: listed.map((row) => scheduleOf(row, people)),
    more: rows.length > maxResults ? true : undefined,
  });
}

export async function listScheduledExportRuns(args: { scheduleId: number }) {
  const subject = `the runs of scheduled export ${args.scheduleId}`;
  const log = asRecord(await readExporter(`/schedule/log/${args.scheduleId}`, subject));
  if (!Array.isArray(log.lastLogs)) {
    throw new Error(`Scheduled export ${args.scheduleId} was not found, or it isn't yours and you aren't a Jira `
      + 'administrator.');
  }
  return { scheduleId: args.scheduleId, runs: rowsOf(log.lastLogs).map(runOf) };
}
