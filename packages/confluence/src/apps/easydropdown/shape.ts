import { asRecord } from '../../tools/context.js';
import { defined, scalar } from '../shape.js';

/*
 * The app answers an option as its id and name, and a status option with its colour too; whether a status is drawn
 * subtle or with coloured text is left out. A change in a set's history names the option before and after, the
 * username of whoever made it, which the tools give as a display name only, and a time as month/day/year in the
 * server's own time zone, which they give year first.
 */
const EVENTS: Record<string, string> = { NEW: 'added', CHANGED: 'changed', DELETED: 'deleted', RESTORED: 'restored' };
const APP_TIME = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}:\d{2}:\d{2})$/;

const textOf = (value: unknown) => {
  const found = scalar(value);
  return typeof found === 'string' && found.trim() ? found.trim() : undefined;
};

/** An option of a set: its id, name and, for a status, its colour. */
export const optionOf = (value: unknown) => {
  const option = asRecord(value);
  return defined({ id: textOf(option.id), name: textOf(option.name), color: textOf(option.color) });
};

/** The app's time, year first, still in the server's time zone; anything else as it came. */
export function timeOf(value: unknown): string | undefined {
  const time = textOf(value);
  const parts = time === undefined ? null : APP_TIME.exec(time);
  return parts ? `${parts[3]}-${parts[1]}-${parts[2]} ${parts[4]}` : time;
}

/** The username behind a change, to look up, never shown. */
export const changedBy = (value: unknown) => textOf(asRecord(value).userName);

/** One change of an option: what happened, its name and colour before and after, by whom and when. */
export function changeOf(value: unknown, names: Map<string, string>) {
  const change = asRecord(value);
  const before = optionOf(change.oldOption);
  const after = optionOf(change.newOption);
  const username = changedBy(change);
  const event = textOf(change.event);
  return defined({
    event: event === undefined ? undefined : EVENTS[event] ?? event.toLowerCase(),
    from: before.name,
    to: after.name,
    colorFrom: before.color !== after.color ? before.color : undefined,
    colorTo: before.color !== after.color ? after.color : undefined,
    by: username === undefined ? undefined : names.get(username),
    at: timeOf(change.dateTime),
  });
}
