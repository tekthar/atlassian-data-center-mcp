import { asArray, asRecord } from '../../tools/context.js';
import { shortText } from '../mail-text.js';

/*
 * The app's board properties hold its themes, each with an id, a name and the rows of the roadmap it covers, and its
 * markers: a date marker with a title, a start date, maybe an end date and a colour, or a version marker with a Jira
 * version's id. Issues without a theme are kept in a theme of their own, whose id is "no-theme". The app writes markers
 * compactly (`t` "D" or "V", dates as DDMMYY in `s` and `e`, the title in `ti`); older roadmaps spelled them out. An
 * issue's property holds its bars, each on one board, with the board's id, its start and end in milliseconds or as a
 * date, its theme's id and its row in that theme.
 */
export type Json = Record<string, unknown>;

export const defined = <T extends Json>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as Partial<T>;
export const positive = (value: number) => (value > 0 ? value : undefined);
export const nonEmpty = <T>(items: T[]) => (items.length > 0 ? items : undefined);

/** A whole-number id given as a number or a string of digits; nothing for anything else. */
export const idOf = (value: unknown) => {
  if (typeof value === 'number') return Number.isSafeInteger(value) && value > 0 ? String(value) : undefined;
  return typeof value === 'string' && /^\d{1,19}$/.test(value.trim()) ? value.trim() : undefined;
};

const NO_THEME = 'no-theme';
export const NO_THEME_NAME = 'Issues without themes';

/** A day as YYYY-MM-DD, from milliseconds or a date or time that starts with one. */
export function dayOf(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString().slice(0, 10);
  }
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : undefined;
}

/** A day the app wrote compactly as DDMMYY, as YYYY-MM-DD; like the app's date library, 69 to 99 are 1969 to 1999. */
function compactDay(value: unknown): string | undefined {
  if (typeof value !== 'string' || !/^\d{6}$/.test(value)) return undefined;
  const century = Number(value.slice(4, 6)) > 68 ? '19' : '20';
  return `${century}${value.slice(4, 6)}-${value.slice(2, 4)}-${value.slice(0, 2)}`;
}

export interface Theme { id: string; name: string; rows: string[] }

const themeOf = (value: unknown): Theme | undefined => {
  const row = asRecord(value);
  const name = row.id === NO_THEME ? NO_THEME_NAME : shortText(row.name, 200);
  if (typeof row.id !== 'string' || !name) return undefined;
  return { id: row.id, name, rows: asArray(row.rows).filter((item): item is string => typeof item === 'string') };
};

/** The themes in a board property, which holds a list of them or, on older roadmaps, an object with one. */
export const themesIn = (value: unknown): Theme[] => asArray(Array.isArray(value) ? value : asRecord(value).themes)
  .map(themeOf).filter((theme): theme is Theme => theme !== undefined);

/** The markers in a board property's list of them. */
export const markersIn = (value: unknown): Json[] => asArray(value).map(asRecord);

/** A marker's Jira version id, when it is a version marker. */
export const versionIdOf = (marker: Json) =>
  (marker.t === 'V' || marker.type === 'VERSION_MARKER_TYPE' ? idOf(marker.v ?? marker.versionId) : undefined);

/** A date marker with its title and dates; nothing for any other marker. */
export function dateMarkerOf(marker: Json) {
  const compact = marker.t === 'D';
  if (!compact && marker.type !== 'ARBITRARY_MARKER_TYPE') return undefined;
  return defined({
    title: shortText(compact ? marker.ti : marker.title, 200),
    startDate: compact ? compactDay(marker.s) : dayOf(marker.startDate),
    endDate: compact ? compactDay(marker.e) : dayOf(marker.endDate),
  });
}

/** The name of a bar's theme: by its id, else by the theme whose rows hold the bar's row. */
function themeNameOf(bar: Json, themes: Theme[]): string | undefined {
  if (bar.themeId === NO_THEME) return NO_THEME_NAME;
  const theme = themes.find((item) => item.id === bar.themeId)
    ?? themes.find((item) => typeof bar.row === 'string' && item.rows.includes(bar.row));
  return theme?.name;
}

/** The bars in an issue's property. */
export const barsIn = (value: unknown): Json[] => asArray(value).map(asRecord);

/** A bar's board id. */
export const boardIdOf = (bar: Json) => idOf(bar.boardId);

/** A bar on a board: its start and end days and its theme's name. */
export const barOf = (bar: Json, themes: Theme[]) =>
  defined({ start: dayOf(bar.start), end: dayOf(bar.end), theme: themeNameOf(bar, themes) });
