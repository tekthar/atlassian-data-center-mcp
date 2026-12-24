import { asArray, asRecord } from '../../tools/context.js';
import type { People } from '../people.js';

/*
 * The app answers a session as its SessionResponse: id, board, name, mode, state, the scrum masters and the
 * participants, each with user key, username, avatar URL and display name, the estimation field and voting options.
 * The tools name people by the display name Jira gives the caller, from their user key, and leave out usernames, user
 * keys, avatars and who is online. Modes are PUBLIC and PRIVATE for interactive sessions, SCOPED_PUBLIC and
 * SCOPED_PRIVATE for scoped ones, and ASYNCHRONOUS, which the app shows only to its participants and scrum masters.
 */

type Json = Record<string, unknown>;

const MAX_TEXT = 1000;

const isSet = (entry: unknown) => entry !== undefined && entry !== null && entry !== '';

export const defined = <T extends Json>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => isSet(entry))) as Partial<T>;

/** Text as written, cut when very long. */
export function text(value: unknown, max = MAX_TEXT): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const trimmed = value.trim();
  return trimmed.length > max ? `${trimmed.slice(0, max)}… (cut at ${max} characters)` : trimmed;
}

/** Epoch milliseconds as an ISO time. */
export const isoTime = (millis: unknown) =>
  (typeof millis === 'number' && Number.isFinite(millis) && millis > 0 ? new Date(millis).toISOString() : undefined);

/** An id the app gives as a number or a string of digits, as a string. */
export const idOf = (value: unknown) => {
  const id = typeof value === 'number' && Number.isSafeInteger(value) ? String(value) : text(value);
  return id && /^\d+$/.test(id) ? id : undefined;
};

const MODES: Record<string, { kind: string; visibility: string }> = {
  PUBLIC: { kind: 'interactive', visibility: 'public' },
  PRIVATE: { kind: 'interactive', visibility: 'private' },
  SCOPED_PUBLIC: { kind: 'scoped', visibility: 'public' },
  SCOPED_PRIVATE: { kind: 'scoped', visibility: 'private' },
  ASYNCHRONOUS: { kind: 'asynchronous', visibility: 'private' },
};

/** The Jira user key, or else username, the app names a person by. */
export const personRef = (person: unknown) =>
  text(asRecord(person).userKey, 255) ?? text(asRecord(person).userName, 255);

const refsOf = (people: unknown[]) => people.map(personRef).filter((ref): ref is string => ref !== undefined);

/** The people a session names as its scrum masters. */
export const scrumMasterRefs = (session: Json) => refsOf([...asArray(session.scrumMasters), session.scrumMaster]);

/** Everyone a session names: its scrum masters and participants. */
export const sessionPeople = (session: Json) => [...scrumMasterRefs(session), ...refsOf(asArray(session.participants))];

function scrumMasters(session: Json, people: People): string[] | undefined {
  const names = [...new Set(scrumMasterRefs(session))].map((ref) => people.get(ref));
  const shown = names.filter((name): name is string => name !== undefined);
  return shown.length ? shown : undefined;
}

/** A session's name, kind, state and scrum masters, as the list gives them. */
export function shapeSession(session: Json, people: People) {
  const mode = MODES[String(session.mode)];
  return defined({
    sessionId: idOf(session.sessionId),
    name: text(session.name, 300),
    boardId: idOf(session.boardId),
    kind: mode?.kind ?? text(session.mode, 50)?.toLowerCase(),
    visibility: mode?.visibility,
    state: text(session.state, 20)?.toLowerCase(),
    scrumMasters: scrumMasters(session, people),
    participants: asArray(session.participants).length,
  });
}

/** A participant by display name, marked when they only watch; nothing for one Jira doesn't show the caller. */
export function shapeParticipant(participant: unknown, people: People) {
  const ref = personRef(participant);
  const name = ref ? people.get(ref) : undefined;
  return name ? defined({ name, observer: asRecord(participant).isObserver === true ? true : undefined }) : undefined;
}
