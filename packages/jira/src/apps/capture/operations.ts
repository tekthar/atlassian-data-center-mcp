import { MypermissionsService } from '../../jira-client/services/MypermissionsService.js';
import { ProjectService } from '../../jira-client/services/ProjectService.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callCapture } from './client.js';
import { DEFAULT_NOTES, DEFAULT_SESSIONS, MAX_SESSIONS, type SESSION_SORTS, type SESSION_STATUSES } from './schemas.js';
import { sessionDetailOf, sessionOf } from './shape.js';

/*
 * The app's search of sessions keeps to the projects Jira lets the caller browse. A session read by id is shown only
 * once Jira says the caller has Browse projects in its project, the same rule. Projects named in a search are looked
 * up in Jira first, which also turns their keys into the ids the app takes.
 */

const SORT_FIELDS: Record<typeof SESSION_SORTS[number], string> = {
  created: 'created', status: 'status', name: 'sessionname', project: 'project', assignee: 'assignee', shared: 'shared',
};

const statusOf = (error: unknown) => asRecord(error).status;

/*
 * Whether Jira gives the caller Browse projects in the project. Finding the project isn't enough: Jira also shows a
 * project to its administrators, who may lack Browse projects, which Capture requires.
 */
async function mayBrowse(projectKey: unknown): Promise<boolean> {
  if (typeof projectKey !== 'string' || !projectKey) return false;
  try {
    const answer = asRecord(await MypermissionsService.getPermissions(undefined, projectKey));
    return asRecord(asRecord(answer.permissions).BROWSE_PROJECTS).havePermission === true;
  } catch (error) {
    if ([400, 404].includes(statusOf(error) as number)) return false;
    throw error;
  }
}

async function projectIdOf(projectKey: string): Promise<string> {
  try {
    return String(asRecord(await ProjectService.getProject(projectKey.toUpperCase())).id);
  } catch (error) {
    if (statusOf(error) === 404) throw new Error(`Project ${projectKey} was not found, or you may not browse it.`);
    throw error;
  }
}

export interface FindSessionsArgs {
  projectKeys?: string[];
  assignees?: string[];
  statuses?: typeof SESSION_STATUSES[number][];
  search?: string;
  sortBy?: typeof SESSION_SORTS[number];
  order?: 'asc' | 'desc';
  startAt?: number;
  maxResults?: number;
}

export async function findSessions(args: FindSessionsArgs) {
  const { startAt = 0, maxResults = DEFAULT_SESSIONS } = args;
  const projectFilter = await Promise.all((args.projectKeys ?? []).map(projectIdOf));
  const result = asRecord(await callCapture('/sessions/filtered', {
    projectFilter, userFilter: args.assignees, statusFilter: args.statuses, searchTerm: args.search,
    sortField: SORT_FIELDS[args.sortBy ?? 'created'], sortOrder: args.order === 'asc' ? 'ASC' : 'DESC',
    startAt, size: Math.min(maxResults, MAX_SESSIONS),
  }, 'Capture\'s test sessions'));
  const sessions = asArray(result.sessions).map(sessionOf);
  return {
    total: result.totalFilteredCount,
    startAt,
    sessions,
    nextStartAt: result.hasMore === true ? Number(result.nextStart ?? startAt + sessions.length) : undefined,
  };
}

export interface GetSessionArgs {
  sessionId: number;
  notesStartAt?: number;
  maxNotes?: number;
}

export async function getSession({ sessionId, notesStartAt = 0, maxNotes = DEFAULT_NOTES }: GetSessionArgs) {
  const notFound = `Test session ${sessionId} was not found, or you may not browse its project.`;
  let session: Record<string, unknown>;
  try {
    session = asRecord(await callCapture(`/sessions/${sessionId}`, undefined, `Test session ${sessionId}`));
  } catch (error) {
    // The app answers 400 for a session id it doesn't have.
    if (statusOf(error) === 400) throw new Error(notFound);
    throw error;
  }
  if (!(await mayBrowse(session.projectKey))) throw new Error(notFound);
  return sessionDetailOf(session, notesStartAt, maxNotes);
}
