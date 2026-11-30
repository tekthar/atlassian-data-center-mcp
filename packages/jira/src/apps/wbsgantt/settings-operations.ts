import { IssueLinkTypeService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { chartFilter, defined, describeChart } from './chart.js';
import { callWbsGantt } from './client.js';
import type { ChartChoice } from './schemas.js';

/*
 * GET /calendar?calendarProject (CalendarResource) answers { success, children: { metaData: { projectCalendar },
 * children: [ScheduleCalendarElement] } }: weekend days by number (DayOfWeek, Sunday 0 to Saturday 6) and `days`,
 * each a weekday or a date with whether it is worked and its hours. `.` is the default calendar, which a project
 * without its own falls back to. GET /relationConfig?ganttFilter (RelationConfigService) answers a ResponseElement
 * whose data is a RelationConfigSet: the Jira link type, and its direction, for the hierarchy and each dependency kind.
 */

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const dayName = (value: unknown) => (value === null || value === undefined ? undefined : DAYS[Number(value)] ?? value);

function shapeDay(value: unknown) {
  const day = asRecord(value);
  return defined({ day: day.date ? undefined : dayName(day.weekday), date: day.date, working: day.workingDay, hours: day.availability });
}

function shapeCalendar(value: unknown) {
  const calendar = asRecord(value);
  const days = asArray(calendar.days).map(shapeDay);
  return defined({
    weekend: calendar.weekendsAreWorkdays ? undefined : [dayName(calendar.weekendFirstDay), dayName(calendar.weekendSecondDay)].filter(Boolean),
    weekendsAreWorkdays: calendar.weekendsAreWorkdays || undefined,
    weekdays: days.filter((day) => day.day !== undefined),
    dates: days.filter((day) => day.date !== undefined),
  });
}

/** A project's working calendar as WBS Gantt-Chart schedules with it, or the default calendar. */
export async function getCalendar(projectKey?: string) {
  const answer = asRecord(await callWbsGantt({
    method: 'GET', url: '/calendar', query: { calendarProject: projectKey?.toUpperCase() ?? '.' },
  }, projectKey ? `The calendar of ${projectKey}` : 'The default calendar'));
  const root = asRecord(answer.children);
  return defined({
    projectKey: projectKey?.toUpperCase(),
    calendarOf: asRecord(root.metaData).projectCalendar,
    calendars: asArray(root.children).map(shapeCalendar),
  });
}

const RELATIONS = {
  hierarchy: 'hierarchy', endToStartDependency: 'finish-to-start', startToStartDependency: 'start-to-start',
  endToEndDependency: 'finish-to-finish', startToEndDependency: 'start-to-finish',
} as const;

async function linkTypeNames() {
  const types = asArray(asRecord(await IssueLinkTypeService.getIssueLinkTypes()).issueLinkTypes).map(asRecord);
  return new Map(types.map((type) => [String(type.id), type]));
}

/** Which Jira link types the chart reads as its hierarchy and as each kind of dependency. */
export async function getLinkSettings(choice: ChartChoice) {
  const answer = asRecord(await callWbsGantt({ method: 'GET', url: '/relationConfig', query: { ganttFilter: chartFilter(choice) } }, 'The chart'));
  if (answer.success === false) {
    const messages = asArray(answer.messages).map((message) => asRecord(message).message ?? message);
    throw new Error(`WBS Gantt-Chart couldn't read the chart's settings: ${messages.join(' ') || 'no reason given'}`);
  }
  const data = asRecord(answer.data);
  const names = await linkTypeNames().catch(() => new Map<string, Record<string, unknown>>());
  const links = Object.entries(RELATIONS).map(([field, relation]) => {
    const config = asRecord(data[field]);
    const type = names.get(String(config.issueLinkTypeId));
    return defined({ relation, linkType: type?.name, linkTypeId: config.issueLinkTypeId, reverse: config.reverse || undefined, outward: type?.outward, inward: type?.inward });
  });
  return { chart: describeChart(choice), links: links.filter((link) => link.linkTypeId !== undefined) };
}
