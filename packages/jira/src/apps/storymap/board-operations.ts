import { asArray, asRecord } from '../../tools/context.js';
import { browsableProjectId } from '../browse-access.js';
import { displayNames } from '../people.js';
import { callStoryMap } from './client.js';
import { defined, idOf, shapeMilestone, shapeNote, shapePersona, text } from './shape.js';

/*
 * The app lists a project's personas without asking whether the caller may browse the project, and its milestone and
 * note routes check Browse projects only for a project's story map. The tools ask Jira first in every case, and ask
 * the app only about a project Jira lets the caller browse. A project's personas come with the shared ones the app
 * offers on every story map; personas kept for a portfolio board or another project are counted without naming them.
 */

type Json = Record<string, unknown>;

const SHARED = '0';

/** The project's id, once Jira lets the caller browse it, and what the app lists for it at `url`. */
async function listedFor(projectKey: string, url: string, param: string, subject: string) {
  const project = projectKey.toUpperCase();
  const projectId = await browsableProjectId(project);
  const answer = await callStoryMap(url, { [param]: projectId }, `The ${subject} of ${project}'s story map`);
  return { project, projectId, listed: asArray(answer).map(asRecord) };
}

export async function listPersonas({ projectKey }: { projectKey: string }) {
  const { project, projectId, listed } = await listedFor(projectKey, '/persona', 'projectId', 'personas');
  const scopeOf = (persona: Json) => idOf(persona.projectId);
  const kept = listed.filter((persona) => [projectId, SHARED].includes(scopeOf(persona) ?? ''));
  const personas = kept.map((persona) => shapePersona(persona, scopeOf(persona) === SHARED));
  const personasLeftOut = listed.length - kept.length || undefined;
  return defined({ project, total: personas.length, personas, personasLeftOut });
}

export async function listMilestones({ projectKey }: { projectKey: string }) {
  const { project, listed } = await listedFor(projectKey, '/milestone', 'boardId', 'milestones');
  const milestones = listed.map(shapeMilestone).filter((milestone) => milestone.milestoneId);
  return defined({ project, total: milestones.length, milestones });
}

export async function listNotes({ projectKey }: { projectKey: string }) {
  const { project, listed } = await listedFor(projectKey, '/comment', 'boardId', 'notes');
  const people = await displayNames(listed.map((note) => text(note.accountId) ?? ''));
  const notes = listed.map((note) => shapeNote(note, people)).filter((note) => note.noteId);
  return defined({ project, total: notes.length, notes });
}
