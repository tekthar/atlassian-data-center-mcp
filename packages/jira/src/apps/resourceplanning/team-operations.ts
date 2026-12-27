import { asArray, asRecord } from '../../tools/context.js';
import { callResourcePlanning } from './client.js';
import { MAX_DAYS } from './schemas.js';
import { defined, describeCapacityProfile, describeHolidayCalendar, describeTeam, describeTimeOff } from './shape.js';

/*
 * GET /teams pages teams by `offset` and `limit` as { values, total, hasMore }, with `search` on the name and
 * `filter=my` for the reader's own; GET /teams/{id} answers one. GET /timeoffs answers every person's time off between
 * two days, or one person's by `accountId` (their username), as a list; each names its leave type by a key that GET
 * /leaveTypes resolves. GET /calendars and GET /capacities list every holiday calendar and capacity profile. These
 * answer any signed-in user. The leave type, calendar and capacity routes create the app's defaults the first time
 * anyone reads them, as the app's own pages do, and the time off route rewrites leave types older versions saved by
 * name to their keys.
 */

const DEFAULT_TEAMS = 50;
const MAX_TIME_OFF = 1000;
const DAY_MS = 86_400_000;

export interface TeamQuery {
  teamId?: string;
  search?: string;
  mine?: boolean;
  startAt?: number;
  maxResults?: number;
}

export async function getTeams(query: TeamQuery) {
  if (query.teamId) {
    const team = await callResourcePlanning({ method: 'GET', url: '/teams/{teamId}', path: { teamId: query.teamId } }, `Team ${query.teamId}`);
    return describeTeam(team);
  }
  const startAt = query.startAt ?? 0;
  const page = asRecord(await callResourcePlanning({
    method: 'GET', url: '/teams', query: { offset: startAt, limit: query.maxResults ?? DEFAULT_TEAMS, search: query.search, filter: query.mine ? 'my' : undefined },
  }, 'The team list'));
  return defined({
    total: Number.isFinite(Number(page.total)) ? Number(page.total) : undefined,
    startAt,
    moreAvailable: page.hasMore === true ? true : undefined,
    teams: asArray(page.values).map(describeTeam),
  });
}

function checkDays(from: string, to: string): void {
  const span = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS;
  if (Number.isNaN(span)) throw new Error('Expected days as YYYY-MM-DD.');
  if (span < 0) throw new Error('`from` is after `to`.');
  if (span > MAX_DAYS) throw new Error(`Ask for at most ${MAX_DAYS} days at a time.`);
}

async function leaveTypeNames(): Promise<Map<string, string>> {
  const types = asArray(await callResourcePlanning({ method: 'GET', url: '/leaveTypes' }, 'The leave types')).map(asRecord);
  return new Map(types.map((type) => [String(type.key), String(type.label ?? type.key)]));
}

/** Time off between two days, everyone's or one person's, by day. */
export async function getTimeOff(from: string, to: string, username?: string) {
  checkDays(from, to);
  const [answer, leaveTypes] = await Promise.all([
    callResourcePlanning({ method: 'GET', url: '/timeoffs', query: { startDate: from, endDate: to, accountId: username } }, 'The time off'),
    leaveTypeNames(),
  ]);
  const entries = (Array.isArray(answer) ? answer : asArray(asRecord(answer).timeoffs)).map(asRecord);
  entries.sort((left, right) => String(left.date ?? '').localeCompare(String(right.date ?? '')));
  return defined({
    from, to, person: username,
    total: entries.length,
    moreAvailable: entries.length > MAX_TIME_OFF ? true : undefined,
    timeOff: entries.slice(0, MAX_TIME_OFF).map((entry) => describeTimeOff(entry, leaveTypes)),
  });
}

export async function getHolidayCalendars() {
  const calendars = asArray(await callResourcePlanning({ method: 'GET', url: '/calendars' }, 'The holiday calendars'));
  return { total: calendars.length, calendars: calendars.map(describeHolidayCalendar) };
}

export async function getCapacityProfiles() {
  const profiles = asArray(await callResourcePlanning({ method: 'GET', url: '/capacities' }, 'The capacity profiles'));
  return { total: profiles.length, profiles: profiles.map(describeCapacityProfile) };
}
