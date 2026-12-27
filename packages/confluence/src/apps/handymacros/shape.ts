import { asArray, asRecord } from '../../tools/context.js';
import { defined, scalar } from '../shape.js';

/*
 * The app names a person by user key, username, full name and avatar; the tools keep the full name only. Colours,
 * widths and view settings are left out. A status set is kept for everyone (`global`), a space (`space:KEY`) or one
 * person (`user:<user key>`); the app lists only the caller's own, so such a set is said to be theirs, without the key.
 */
const name = (value: unknown) => {
  const text = scalar(asRecord(value).name);
  return typeof text === 'string' && text.trim() ? text.trim() : undefined;
};

const fullName = (value: unknown) => {
  const text = scalar(asRecord(value).fullName);
  return typeof text === 'string' && text.trim() ? text.trim() : undefined;
};

/** A status by name, or nothing when there is none. */
export const statusName = (value: unknown) => name(value);

/** The value of a Handy Status macro: its status, the set it is chosen from, and the text shown before it. */
export function statusMacroOf(macroId: number, value: unknown) {
  const macro = asRecord(value);
  return defined({
    macroId,
    status: name(macro.status),
    set: name(macro.statusSet),
    prefix: scalar(macro.prefix),
    unlicensed: macro.licensed === false ? true : undefined,
  });
}

/** One change of a status: from what, to what, by whom and when. */
export function changeOf(value: unknown) {
  const change = asRecord(value);
  return defined({
    from: name(change.oldStatus), to: name(change.newStatus), by: fullName(change.user), at: scalar(change.date),
  });
}

export const changesOf = (value: unknown) => asArray(value).map(changeOf);

/** Who a status set is kept for: everyone, a space, or the caller alone. */
function ownerOf(owner: unknown): string | undefined {
  if (owner === 'global') return 'global';
  if (typeof owner !== 'string') return undefined;
  if (owner.startsWith('space:') && owner.length > 'space:'.length) return `space ${owner.slice('space:'.length)}`;
  return owner.startsWith('user:') ? 'yours' : undefined;
}

export function statusSetOf(value: unknown, statuses: unknown) {
  const set = asRecord(value);
  return defined({
    id: scalar(set.id),
    name: name(set),
    owner: ownerOf(set.owner),
    statuses: asArray(statuses).map(name).filter((status): status is string => status !== undefined),
  });
}
