import { asArray, asRecord } from '../../tools/context.js';
import { callTimeToSla, NEEDS } from './client.js';
import type { SlaFilter, SlaState } from './schemas.js';

/*
 * An issue's SLAs are the app's IssueSlaDetailsDto: slaStatus (STILL, which Appfire also calls RUNNING, SUCCESS,
 * EXCEED, INACTIVE or INVALID), the started, paused, finished and inCriticalZone flags, ISO dates, and durations in
 * seconds of working time (workingDuration, remainingDuration, overdueDuration, pausedDuration). A day in the goal,
 * slaValueAsDurationString, is a business day of businessDayHours, so durations are given in hours and minutes.
 * GET /sla/issue/{issueKey} answers a list, or one SLA when slaId is given, or nothing when that SLA has no data.
 */

export const defined = (entries: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== undefined && value !== null && value !== ''));

export const listOrNothing = <T>(values: T[]) => (values.length ? values : undefined);

const secondsOf = (value: unknown) => (typeof value === 'number' || typeof value === 'string' ? Number(value) : Number.NaN);

/** Seconds of working time as "26h 5m", "40m" or "45s". */
export function workingTime(value: unknown): string | undefined {
  const raw = secondsOf(value);
  if (!Number.isFinite(raw)) return undefined;
  const seconds = Math.max(0, Math.round(raw));
  if (seconds < 60) return `${seconds}s`;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}

/** Working time when there was some, for durations that are usually zero. */
export const workingTimeIfAny = (value: unknown) => (secondsOf(value) > 0 ? workingTime(value) : undefined);

const OPEN_STATES: SlaState[] = ['running', 'paused', 'notStarted'];

export const isOpen = (state: SlaState) => OPEN_STATES.includes(state);

/** Reads Time to SLA's progress (TtsSlaProgressEnum) and timer flags as one state. */
export function stateOf(status: unknown, started?: unknown, paused?: unknown): SlaState {
  const progress = String(status ?? '').toUpperCase();
  if (progress === 'EXCEED') return 'breached';
  if (progress === 'SUCCESS') return 'met';
  if (progress === 'INVALID') return 'invalid';
  if (progress === 'INACTIVE' || started === false) return 'notStarted';
  return paused === true ? 'paused' : 'running';
}

export function describeIssueSla(value: unknown) {
  const sla = asRecord(value);
  const state = stateOf(sla.slaStatus, sla.started, sla.paused);
  return defined({
    issueKey: sla.issueKey,
    slaId: sla.slaId,
    sla: sla.slaName,
    state,
    atRisk: isOpen(state) && sla.inCriticalZone === true ? true : undefined,
    finished: sla.finished === true ? true : undefined,
    goal: sla.slaValueAsDurationString,
    elapsed: workingTime(sla.workingDuration),
    remaining: isOpen(state) ? workingTime(sla.remainingDuration) : undefined,
    overdue: workingTimeIfAny(sla.overdueDuration),
    pausedFor: workingTimeIfAny(sla.pausedDuration),
    elapsedPercent: sla.elapsedPercentage,
    startedAt: sla.startDate,
    deadline: sla.targetDate,
    stoppedAt: sla.endDate,
    calendar: sla.workingCalendarName,
    businessDayHours: sla.businessDayHours,
    outsideWorkingTime: sla.inNonWorkingHours === true || sla.inNonWorkingDays === true ? true : undefined,
  });
}

type IssueSla = ReturnType<typeof describeIssueSla>;

/** An issue's SLAs, or one of them. */
export async function getIssueSlas(issueKey: string, slaId?: number) {
  const answer = await callTimeToSla({
    method: 'GET', url: '/sla/issue/{issueKey}', path: { issueKey }, query: { slaId },
  }, `Issue ${issueKey}'s SLAs`, NEEDS.issueSlas);
  const found = Array.isArray(answer) ? answer : Object.keys(asRecord(answer)).length ? [answer] : [];
  const slas = found.map(describeIssueSla);
  if (slas.length) return { issueKey, slas };
  return { issueKey, slas, note: 'Time to SLA has no SLA data for this issue: no SLA applies to it, or its SLA data has not been generated yet.' };
}

const matches = (sla: IssueSla, states: SlaFilter[]) =>
  states.includes(sla.state as SlaFilter) || (states.includes('atRisk') && sla.atRisk === true);

function countByState(slas: IssueSla[]) {
  const counts: Record<string, number> = {};
  for (const sla of slas) {
    for (const key of [String(sla.state), ...(sla.atRisk ? ['atRisk'] : [])]) counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

export interface SlaSearch {
  jql: string;
  slaId?: number;
  states?: SlaFilter[];
  index?: number;
  max?: number;
}

/** The SLAs of a page of the issues a JQL search finds, counted by state, optionally only some states. */
export async function findIssueSlas({ jql, slaId, states, index = 0, max = 50 }: SlaSearch) {
  const page = asRecord(await callTimeToSla({
    method: 'GET', url: '/sla/issue', query: { jql, slaId, index, max },
  }, 'The SLA search', NEEDS.issueSlas));
  const all = asArray(page.slas).map(describeIssueSla);
  const totalIssues = Number(page.totalIssues ?? 0);
  const end = Number(page.end ?? index + max);
  return defined({
    totalIssues,
    index,
    nextIndex: end < totalIssues ? end : undefined,
    byState: countByState(all),
    slas: states?.length ? all.filter((sla) => matches(sla, states)) : all,
  });
}
