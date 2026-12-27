import { htmlToPlainText } from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';

/*
 * The app's beans carry people's avatar links, the reader's own permissions on a session and each issue's icon and
 * REST link. People are shown by username and display name only, and the rest is left out. Notes and a session's
 * additional information come as HTML the app renders from what people typed, so they're turned into text.
 */
const text = (value: unknown): string | undefined =>
  (typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined);

function personOf(name: unknown, displayName: unknown) {
  return text(name) || text(displayName) ? { name: text(name), displayName: text(displayName) } : undefined;
}

/** The rendered HTML as text, or what was typed when nothing was rendered. */
const plainText = (html: unknown, typed: unknown): string | undefined =>
  (text(html) ? text(htmlToPlainText(String(html))) : text(typed));

const when = (date: unknown, time: unknown) => [text(date), text(time)].filter(Boolean).join(' ') || undefined;

export function sessionOf(value: unknown) {
  const session = asRecord(value);
  return {
    id: session.id,
    name: text(session.name),
    status: text(session.status),
    project: text(session.projectKey),
    projectName: text(session.projectName),
    assignee: personOf(session.user, session.userDisplayName),
    shared: typeof session.shared === 'boolean' ? session.shared : undefined,
    url: text(session.url),
  };
}

function issueOf(value: unknown) {
  const issue = asRecord(value);
  return { key: text(issue.key), summary: text(issue.summary), parent: text(issue.parentKey) };
}

function participantOf(value: unknown) {
  const participant = asRecord(value);
  return {
    ...personOf(participant.user, participant.userDisplayName),
    joined: text(participant.timeJoined),
    left: text(participant.timeLeft),
  };
}

function noteOf(value: unknown) {
  const note = asRecord(value);
  return {
    id: note.id,
    author: personOf(note.author, note.authorDisplayName),
    created: when(note.createdDate, note.createdTime),
    text: plainText(note.noteData, note.rawNoteData),
    resolution: text(note.resolutionState),
    tags: asArray(note.tags).map((tag) => text(asRecord(tag).name)).filter(Boolean),
  };
}

/** A session with its notes from `notesStartAt`, at most `maxNotes` of them. */
export function sessionDetailOf(value: unknown, notesStartAt: number, maxNotes: number) {
  const session = asRecord(value);
  const notes = asArray(session.sessionNotes);
  const shown = notes.slice(notesStartAt, notesStartAt + maxNotes).map(noteOf);
  const next = notesStartAt + shown.length;
  return {
    ...sessionOf(session),
    additionalInfo: plainText(session.additionalInfo, session.rawAdditionalInfo),
    timeSpent: text(session.estimatedTimeSpent),
    relatedIssues: asArray(session.relatedIssues).map(issueOf),
    issuesRaised: asArray(session.issuesRaised).map(issueOf),
    participants: asArray(session.participants).map(participantOf),
    noteCount: notes.length,
    notesStartAt,
    notes: shown,
    nextNotesStartAt: next < notes.length ? next : undefined,
  };
}
