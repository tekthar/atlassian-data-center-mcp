import { ProjectService } from '../../jira-client/services/ProjectService.js';
import { asArray, asRecord } from '../../tools/context.js';
import { mayBrowse } from '../browse-access.js';
import { callTfs4Jira } from './client.js';
import { defined, positive } from './shape.js';

/*
 * The plugin gives its settings to Jira administrators only. They are read from its two admin routes: the Synchronizer's
 * settings, of which the tools give only whether an address is set and whether the check-ins panel is turned off, never
 * the address or the key; and the projects whose issues show the check-ins panel. Reading that list moves it to the
 * plugin's newer settings format when only the older one is there, as each issue page does when it decides whether to
 * show the panel; nothing else is saved. A project is named only when Jira lets the caller browse it; the rest are
 * counted.
 */
const ADMINS = 'TFS4JIRA refused this (401): it shows its settings to Jira administrators only.';
/** The most projects the tools look up. */
export const LISTED_PROJECTS = 100;

/** The plugin's list of projects, which it may send as JSON text. */
function projectsOf(answer: unknown): Record<string, unknown>[] {
  if (typeof answer !== 'string') return asArray(answer).map(asRecord);
  try {
    return asArray(JSON.parse(answer)).map(asRecord);
  } catch {
    return [];
  }
}

/** A project's key and name when Jira lets the caller browse it; nothing otherwise. */
async function browsableProject(id: unknown): Promise<{ key: string; name?: string } | undefined> {
  if (!(typeof id === 'number' || (typeof id === 'string' && /^\d+$/.test(id))) || !(await mayBrowse({ id }))) {
    return undefined;
  }
  try {
    const project = asRecord(await ProjectService.getProject(String(id)));
    const name = typeof project.name === 'string' && project.name.trim() ? project.name.trim() : undefined;
    return name ? { key: String(project.key), name } : { key: String(project.key) };
  } catch (error) {
    if (asRecord(error).status === 404) return undefined;
    throw error;
  }
}

export async function getSynchronizerSetup() {
  const settings = asRecord(await callTfs4Jira('/sync/configuration', {}, 'the Synchronizer settings', ADMINS));
  const answer = await callTfs4Jira('/projects-with-checkins-panel-enabled', {},
    'the projects showing the check-ins panel', ADMINS);
  const rows = projectsOf(answer);
  const looked = rows.slice(0, LISTED_PROJECTS);
  const found = await Promise.all(looked.map((row) => browsableProject(row.id)));
  const projects = found.filter((project): project is { key: string; name?: string } => project !== undefined);
  return defined({
    synchronizerSetUp: typeof settings.url === 'string' && settings.url.trim() !== '',
    checkinsPanelTurnedOff: settings.disabled === true,
    checkinsPanelProjects: projects,
    checkinsPanelProjectsHidden: positive(looked.length - projects.length),
    checkinsPanelProjectsNotListed: positive(rows.length - looked.length),
  });
}
