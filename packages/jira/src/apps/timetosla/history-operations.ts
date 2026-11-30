import { IssueService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callTimeToSla, NEEDS } from './client.js';
import { defined, isOpen, listOrNothing, stateOf, workingTime, workingTimeIfAny } from './operations.js';

/*
 * An SLA's history is the app's SlaHistoryDto, which GET /sla-history-new serves by issue id only: slaState with the
 * start, end and goal conditions as Time to SLA words them, its progress and durations in seconds, and slaEventDtos,
 * each an event (START, PAUSE, RESUME, CRITICAL_ZONE, BREACHED, STOP, RESET and so on) with the timer's state after it
 * and the elapsed, paused and overdue time so far. hoursOfBusinessDay comes as a decimal string.
 */

function describeEvent(value: unknown) {
  const event = asRecord(value);
  return defined({
    at: event.eventTime,
    event: event.eventType,
    by: event.authorName,
    clock: event.stateType,
    breached: event.isBreached === true ? true : undefined,
    elapsed: workingTime(event.overallElapsed),
    pausedFor: workingTimeIfAny(event.overallPaused),
    overdue: workingTimeIfAny(event.overallOverdue),
  });
}

function lastClock(events: unknown[]) {
  const clocks = events.map((event) => asRecord(event).stateType).filter(Boolean);
  return clocks[clocks.length - 1];
}

const numberIfAny = (value: unknown) => (value === undefined || value === null || value === '' ? undefined : Number(value));

/** One SLA's conditions, progress and events on an issue. */
export async function getIssueSlaHistory(issueKey: string, slaId: number) {
  const issueId = asRecord(await IssueService.getIssue1(issueKey, undefined, 'summary')).id;
  const history = asRecord(await callTimeToSla({
    method: 'GET', url: '/sla-history-new', query: { issueId, slaId },
  }, `SLA ${slaId} on ${issueKey}`, NEEDS.history));
  // Time to SLA answers null for an SLA that doesn't apply to the issue, or doesn't exist.
  if (!history.slaState) {
    throw new Error(`SLA ${slaId} has no history on ${issueKey}: it doesn't apply to the issue, or there is no such SLA. tts_getIssueSlas lists the issue's SLAs.`);
  }
  const sla = asRecord(history.slaState);
  const events = asArray(history.slaEventDtos);
  const state = stateOf(sla.state, undefined, lastClock(events) === 'PAUSED');
  return defined({
    issueKey: history.issueKey ?? issueKey,
    slaId,
    state,
    startCondition: sla.startCondition,
    stopCondition: sla.endCondition,
    goal: sla.goalCondition ?? asRecord(sla.slaGoalContext).duration,
    startedAt: sla.startTime,
    deadline: sla.deadline ?? sla.nbdGoalDeadline,
    stoppedAt: sla.endTime,
    elapsed: workingTime(sla.elapsedDuration),
    remaining: isOpen(state) ? workingTime(sla.remainingDuration) : undefined,
    overdue: workingTimeIfAny(sla.overdueDuration),
    pausedFor: workingTimeIfAny(sla.pausedDuration),
    elapsedPercent: sla.elapsedPercentage,
    calendar: history.calendarName,
    businessDayHours: numberIfAny(history.hoursOfBusinessDay),
    events: listOrNothing(events.map(describeEvent)),
  });
}
