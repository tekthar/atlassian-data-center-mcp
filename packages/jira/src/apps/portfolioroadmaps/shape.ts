import { htmlToPlainText } from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';
import type { Projects } from '../browse-access.js';
import type { Shown } from '../issue-access.js';
import { shortText } from '../mail-text.js';
import type { People } from '../people.js';

/*
 * The app's answers name people by Jira user key, projects, issues and Jira versions by id. The tools name a roadmap's
 * owner by display name, a project only when the caller may browse it, and an issue only when Jira's search finds it
 * for them. Who a roadmap is shared with is kept as user keys and group names, which the tools only count.
 * Descriptions may be HTML from the app's editor; mail addresses in them are replaced.
 */
export type Json = Record<string, unknown>;

export const defined = <T extends Json>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as Partial<T>;
export const positive = (value: number) => (value > 0 ? value : undefined);
export const nonEmpty = <T>(items: T[]) => (items.length > 0 ? items : undefined);
export const count = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);
export const flag = (value: unknown) => (typeof value === 'boolean' ? value : undefined);

/** The rows of an answer the app pages as `{count, rows}`, or of a plain list. */
export const rowsOf = (answer: unknown) =>
  asArray(Array.isArray(answer) ? answer : asRecord(answer).rows).map(asRecord);

/** Text that may be HTML, as plain text with mail addresses replaced, cut to `max` characters; nothing when empty. */
export function plain(value: unknown, max = 1000): string | undefined {
  if (typeof value !== 'string') return undefined;
  return shortText(/<[a-z/!][^>]*>/i.test(value) ? htmlToPlainText(value) : value, max);
}

/** A date or time as the app gives it. */
export const dateOf = (value: unknown) => plain(value, 40);

/** A whole-number id given as a number or a string of digits; nothing for anything else. */
export const idOf = (value: unknown) => {
  if (typeof value === 'number') return Number.isSafeInteger(value) && value > 0 ? String(value) : undefined;
  return typeof value === 'string' && /^\d{1,19}$/.test(value.trim()) ? value.trim() : undefined;
};

/** The ids in a comma-separated list, such as the projects a roadmap covers. */
export const idsIn = (value: unknown) => (typeof value === 'string' ? value.split(',') : [])
  .map(idOf).filter((id): id is string => id !== undefined);

/** How many entries a comma-separated list holds, such as the people and groups a roadmap is shared with. */
const entriesIn = (value: unknown) =>
  (typeof value === 'string' ? value.split(',').filter((entry) => entry.trim()).length : 0);

const projectOf = (id: unknown, projects: Projects) => {
  const project = projects.get(idOf(id) ?? '');
  return project && defined({ key: project.key, name: project.name });
};

/** A roadmap's projects the caller may browse, by key and name, and how many others it covers. */
export function projectsOf(row: Json, projects: Projects) {
  const ids = idsIn(row.projects);
  const named = ids.flatMap((id) => projectOf(id, projects) ?? []);
  return { projects: nonEmpty(named), projectsHidden: positive(ids.length - named.length) };
}

const VIEWS: Array<[string, string]> = [
  ['activeFeature', 'features timeline'], ['activeRelease', 'release timeline'],
  ['activeKanbanRelease', 'release kanban'], ['activeKanbanSprint', 'sprint kanban'],
];

/** A roadmap with its owner's display name, its projects the caller may browse, and who it is shared with, counted. */
export function roadmapOf(row: Json, projects: Projects, people: People) {
  const viewers = entriesIn(row.members);
  const editors = entriesIn(row.adminRole);
  return defined({
    id: idOf(row.id), title: plain(row.title, 200), description: plain(row.description),
    startDate: dateOf(row.startDate), endDate: dateOf(row.endDate), private: flag(row.isPrivate),
    owner: typeof row.owner === 'string' ? people.get(row.owner) : undefined, ...projectsOf(row, projects),
    sharedWith: viewers + editors > 0 ? { viewers, editors } : undefined,
    views: nonEmpty(VIEWS.filter(([field]) => row[field] === true).map(([, name]) => name)),
    created: dateOf(row.createdAt), updated: dateOf(row.updatedAt),
  });
}

/** Whether a lane belongs to no project, or to one the caller may browse. */
export const laneShown = (projects: Projects) => (row: Json) =>
  idOf(row.projectId) === undefined || projects.has(idOf(row.projectId) ?? '');

export const laneOf = (row: Json, projects: Projects) => defined({
  id: idOf(row.id), title: plain(row.title, 200), description: plain(row.description),
  project: projectOf(row.projectId, projects),
});

export const containerOf = (row: Json) => defined({
  id: idOf(row.id), title: plain(row.title, 200), startDate: dateOf(row.startDate), endDate: dateOf(row.endDate),
});

export const milestoneOf = (row: Json) =>
  defined({ id: idOf(row.id), title: plain(row.title, 200), date: dateOf(row.date) });

/** Titles by id, for naming the lane or container a bar is in. */
export const titlesOf = (rows: Json[]) =>
  new Map(rows.map((row) => [idOf(row.id) ?? '', plain(row.title, 200)] as const).filter(([id]) => id !== ''));

/** An issue on a roadmap's timeline, with its key and summary as Jira's search gave them to the caller. */
export function barOf(row: Json, shown: Shown, lanes: ReadonlyMap<string, string | undefined>,
  containers: ReadonlyMap<string, string | undefined>) {
  const issue = shown.get(idOf(row.issueId) ?? '');
  return defined({
    key: issue?.key, summary: issue?.summary, lane: lanes.get(idOf(row.laneId) ?? ''),
    container: containers.get(idOf(row.containerId) ?? ''), startDate: dateOf(row.startDate),
    endDate: dateOf(row.endDate), progress: count(row.progress),
  });
}
