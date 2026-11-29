import { asArray, asRecord } from '../../tools/context.js';
import { callTimeToSla, NEEDS } from './client.js';
import { defined, listOrNothing } from './operations.js';

/*
 * Calendars are the app's CalendarRestDto: zoneId, businessDayType (AUTOMATIC, or CUSTOM with businessDayDuration),
 * businessDays keyed by day of the week, each with businessHours intervals of startHour, startMinute, endHour and
 * endMinute, and holidays and sharedHolidays, each { wholeDays, halfDays }. A holiday has a name, a date and whether
 * it recurs every year; a half day's workingInterval is the part of the day still worked.
 */

const WEEK = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

const twoDigits = (value: unknown) => String(Number(value ?? 0)).padStart(2, '0');

function intervalOf(value: unknown) {
  const interval = asRecord(value);
  if (interval.startHour === undefined || interval.endHour === undefined) return undefined;
  return `${twoDigits(interval.startHour)}:${twoDigits(interval.startMinute)}-${twoDigits(interval.endHour)}:${twoDigits(interval.endMinute)}`;
}

/** Working hours by day of the week, leaving out days without any. */
function workingHoursOf(businessDays: unknown) {
  const days = asRecord(businessDays);
  const hours = WEEK.map((day) => [day.toLowerCase(), asArray(asRecord(days[day]).businessHours).map(intervalOf).filter(Boolean).join(', ')]);
  return Object.fromEntries(hours.filter(([, intervals]) => intervals));
}

function describeHoliday(value: unknown, shared: boolean, halfDay: boolean) {
  const holiday = asRecord(value);
  return defined({
    name: holiday.name,
    date: holiday.date,
    everyYear: holiday.recurrent === true ? true : undefined,
    halfDay: halfDay || undefined,
    worked: halfDay ? intervalOf(holiday.workingInterval) : undefined,
    shared: shared || undefined,
  });
}

function holidaysOf(wrapper: unknown, shared: boolean) {
  const { wholeDays, halfDays } = asRecord(wrapper);
  return [
    ...asArray(wholeDays).map((holiday) => describeHoliday(holiday, shared, false)),
    ...asArray(halfDays).map((holiday) => describeHoliday(holiday, shared, true)),
  ];
}

function describeCalendar(value: unknown, withHolidays: boolean) {
  const calendar = asRecord(value);
  const holidays = [...holidaysOf(calendar.holidays, false), ...holidaysOf(calendar.sharedHolidays, true)]
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  return defined({
    id: calendar.id,
    name: calendar.name,
    timeZone: calendar.zoneId,
    businessDay: calendar.businessDayType === 'CUSTOM' ? calendar.businessDayDuration : undefined,
    workingHours: workingHoursOf(calendar.businessDays),
    holidays: withHolidays ? listOrNothing(holidays) : undefined,
    holidayCount: !withHolidays && calendar.holidays ? holidays.length : undefined,
  });
}

/** All of Time to SLA's calendars with their working hours, or one with its holidays, shared ones included. */
export async function getCalendars(calendarId?: number) {
  if (calendarId !== undefined) {
    return describeCalendar(await callTimeToSla({
      method: 'GET', url: '/calendars/{calendarId}', path: { calendarId }, query: { shared: true },
    }, `Calendar ${calendarId}`, NEEDS.calendars), true);
  }
  const calendars = asArray(await callTimeToSla({ method: 'GET', url: '/calendars' }, 'The calendars', NEEDS.calendars));
  return { total: calendars.length, calendars: calendars.map((calendar) => describeCalendar(calendar, false)) };
}
