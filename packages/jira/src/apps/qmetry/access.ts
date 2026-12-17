import { MypermissionsService } from '../../jira-client/services/MypermissionsService.js';
import { ProjectService } from '../../jira-client/services/ProjectService.js';
import { UserService } from '../../jira-client/services/UserService.js';
import { asRecord } from '../../tools/context.js';

/*
 * QMetry checks its own project permissions only in projects where an administrator switched them on; elsewhere it
 * shows any test asset to anyone signed in, and its list of projects names every project it is on for. So the tools
 * show a project, and anything in it, only once Jira says the caller has Browse projects there. Finding the project
 * isn't enough: Jira also shows a project to its administrators, who may lack Browse projects.
 */

const statusOf = (error: unknown) => asRecord(error).status;
const idOf = (value: unknown) => (typeof value === 'number' || typeof value === 'string' ? String(value) : undefined);

/** Whether Jira gives the caller Browse projects in the project, named by key or by id. */
export async function mayBrowse(project: { key?: string; id?: unknown }): Promise<boolean> {
  const id = idOf(project.id);
  if (!project.key && !id) return false;
  try {
    const projectId = project.key ? undefined : id;
    const answer = asRecord(await MypermissionsService.getPermissions(undefined, project.key, undefined, projectId));
    return asRecord(asRecord(answer.permissions).BROWSE_PROJECTS).havePermission === true;
  } catch (error) {
    if ([400, 404].includes(statusOf(error) as number)) return false;
    throw error;
  }
}

/** The project a row from another project belongs to: its id, or else the key its own key starts with. */
export interface ProjectRef { id?: unknown; key?: unknown }

const projectKeyOf = (key: unknown) => (typeof key === 'string' && /^[A-Z][A-Z0-9_]*-/i.test(key)
  ? key.slice(0, key.indexOf('-')).toUpperCase()
  : undefined);

/** Asks Jira once per project, taking the project already shown as browsable. */
function browseVerdicts(shownProjectId: unknown) {
  const verdicts = new Map<string, Promise<boolean>>();
  const shown = idOf(shownProjectId);
  if (shown) verdicts.set(`id:${shown}`, Promise.resolve(true));
  return (ref: ProjectRef): Promise<boolean> => {
    const id = idOf(ref.id) || undefined;
    const key = id ? undefined : projectKeyOf(ref.key);
    const slot = id ? `id:${id}` : key && `key:${key}`;
    if (!slot) return Promise.resolve(false);
    const verdict = verdicts.get(slot) ?? mayBrowse({ id, key });
    verdicts.set(slot, verdict);
    return verdict;
  };
}

/**
 * The rows whose project the caller may browse, and how many others were left out. A row without a project ref is
 * part of the asset already shown; one whose project can't be told is left out.
 */
export async function browsableRows<T>(rows: T[], refOf: (row: T) => ProjectRef | undefined, shownProjectId: unknown) {
  const verdictOf = browseVerdicts(shownProjectId);
  const shown = await Promise.all(rows.map((row) => {
    const ref = refOf(row);
    return ref ? verdictOf(ref) : true;
  }));
  return { items: rows.filter((_, index) => shown[index]), hidden: shown.filter((visible) => !visible).length };
}

/** The id of a project the caller may browse, which the app's searches take; else the same refusal as not found. */
export async function browsableProjectId(projectKey: string): Promise<number> {
  const key = projectKey.toUpperCase();
  const refusal = `Project ${key} was not found, or you may not browse it.`;
  if (!(await mayBrowse({ key }))) throw new Error(refusal);
  try {
    return Number(asRecord(await ProjectService.getProject(key)).id);
  } catch (error) {
    if (statusOf(error) === 404) throw new Error(refusal);
    throw error;
  }
}

/** Jira's display name for a user key, or nothing when Jira doesn't show that user to the caller. */
async function displayNameOf(key: string): Promise<string | undefined> {
  try {
    const name = asRecord(await UserService.getUser1(false, key)).displayName;
    return typeof name === 'string' && name.trim() ? name.trim() : undefined;
  } catch (error) {
    if ([401, 403, 404].includes(statusOf(error) as number)) return undefined;
    throw error;
  }
}

/** Display names for the user keys the app names people by, each looked up once, starting from those the app gave. */
export async function displayNames(keys: Iterable<unknown>, known: unknown = {}): Promise<Map<string, string>> {
  const given = asRecord(known);
  const wanted = [...new Set([...keys].filter((key): key is string => typeof key === 'string' && key.length > 0))];
  const names = await Promise.all(wanted.map(async (key) => {
    const named = typeof given[key] === 'string' ? String(given[key]).trim() : '';
    return [key, named || await displayNameOf(key)] as const;
  }));
  return new Map(names.filter((entry): entry is readonly [string, string] => entry[1] !== undefined));
}
