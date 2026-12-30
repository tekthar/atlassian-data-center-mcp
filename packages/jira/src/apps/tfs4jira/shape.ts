import { asArray, asRecord } from '../../tools/context.js';
import { issueKeyOf, type Shown } from '../issue-access.js';
import { LISTED_FILES } from './schemas.js';

/*
 * The Synchronizer answers `changeSets`, each with its id (a TFVC changeset number or a Git commit hash), whether it is
 * a Git commit, its date in milliseconds, its author as Azure DevOps or TFS gives it, its comment, a link to it, its
 * TFVC check-in notes, and its files with a change type code each and a total. Comments and notes are plain text;
 * mail addresses in them are replaced, and links keep no user name, password or secret-looking parameter.
 */
export type Json = Record<string, unknown>;

export const defined = <T extends Json>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as Partial<T>;
export const positive = (value: number) => (value > 0 ? value : undefined);
const nonEmpty = <T>(items: T[]) => (items.length > 0 ? items : undefined);
const count = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);

const ADDRESS = /[\w.!#$%&'*+/=?^`{|}~-]+@[\w-]+(?:\.[\w-]+)+/g;
const ISSUE_KEYS = /\b[A-Z][A-Z0-9_]*-\d+\b/g;
const SECRET_PARAMETER = /token|key|secret|pass|sig|auth|code/i;

/** Plain text with mail addresses replaced, cut to `max` characters; nothing when empty. */
export function text(value: unknown, max = 2000): string | undefined {
  if (typeof value !== 'string') return undefined;
  const plain = value.replace(ADDRESS, 'an email address').trim();
  if (!plain) return undefined;
  return plain.length > max ? `${plain.slice(0, max)}…` : plain;
}

/** An author given as `Name <address>` by the name alone; any other author as plain text. */
export function authorOf(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const open = value.lastIndexOf('<');
  const name = open >= 0 && value.trimEnd().endsWith('>') ? value.slice(0, open) : value;
  return text(name, 200) ?? text(value, 200);
}

/** An http(s) link without a user name, password or secret-looking parameter; nothing for anything else. */
export function safeLink(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return undefined;
    return [...url.searchParams.keys()].some((name) => SECRET_PARAMETER.test(name)) ? undefined : url.toString();
  } catch {
    return undefined;
  }
}

/** A check-in's id as text: a TFVC changeset number or a Git commit hash. */
export const idOf = (value: unknown) => (typeof value === 'number' || (typeof value === 'string' && value.trim())
  ? String(value).trim() : undefined);

/** A date in milliseconds, or as text of them, as an ISO 8601 time; other text as given. */
function dateOf(value: unknown): string | undefined {
  const millis = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  if (typeof millis === 'number' && Number.isFinite(millis)) return new Date(millis).toISOString();
  return text(value, 60);
}

const millisOf = (row: Json) => {
  const value = typeof row.date === 'string' ? Number(row.date) || Date.parse(row.date) : row.date;
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
};

/** Newest check-in first. */
export const newestFirst = (left: Json, right: Json) => millisOf(right) - millisOf(left);

/** The Synchronizer's check-ins in an answer. */
export const changeSetsOf = (answer: unknown): Json[] => asArray(asRecord(answer).changeSets).map(asRecord);

/** The issue keys a check-in's comment and notes name, upper case, each once. */
export function mentionedKeys(row: Json): string[] {
  const notes = asArray(row.checkinNotes).map((note) => asRecord(note).value);
  const texts = [row.comment, ...notes].filter((value): value is string => typeof value === 'string');
  const keys = texts.flatMap((value) => value.match(ISSUE_KEYS) ?? []).map(issueKeyOf);
  return [...new Set(keys.filter((key): key is string => key !== undefined))];
}

/** TFS's change type codes, as the plugin's own pages name them; any other code is an edit. */
const CHANGE_TYPES: Record<number, string> = {
  1: 'added', 2: 'edited', 8: 'renamed', 16: 'deleted', 64: 'branched', 128: 'merged',
  32769: 'added', 32770: 'copied', 32771: 'deleted', 32774: 'renamed',
};

const fileOf = (value: unknown) => {
  const file = asRecord(value);
  const code = count(file.type);
  const change = code === undefined ? undefined : CHANGE_TYPES[code] ?? 'edited';
  return defined({ change, path: text(file.path, 500) });
};

const noteOf = (value: unknown) => {
  const note = asRecord(value);
  return defined({ name: text(note.name, 200), value: text(note.value, 500) });
};

/** The files of a check-in: the first few, how many it changed, and how many aren't listed. */
function filesOf(row: Json) {
  const changes = asRecord(row.changes);
  const files = asArray(changes.changes);
  const total = count(changes.totalChangesCount) ?? files.length;
  const listed = files.slice(0, LISTED_FILES).map(fileOf);
  return { fileCount: total, files: nonEmpty(listed), filesNotListed: positive(total - listed.length) };
}

/** A check-in as the tools give it, with the issues it names that Jira's search finds for the caller. */
export function checkinOf(row: Json, shown: Shown, foundBy?: string[]) {
  const mentioned = mentionedKeys(row);
  const issues = mentioned.flatMap((key) => (shown.has(key) ? [shown.get(key)] : []));
  return defined({
    id: idOf(row.id),
    kind: row.isGitChangeSet === true ? 'Git commit' : 'TFVC changeset',
    date: dateOf(row.date),
    author: authorOf(row.author),
    comment: text(row.comment),
    url: safeLink(row.viewUrl),
    foundBy: foundBy && nonEmpty(foundBy),
    checkinNotes: nonEmpty(asArray(row.checkinNotes).map(noteOf).filter((note) => note.name || note.value)),
    ...filesOf(row),
    issues: nonEmpty(issues),
    issuesNotFound: positive(mentioned.length - issues.length),
  });
}
