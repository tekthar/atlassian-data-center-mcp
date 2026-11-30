import { asArray, asRecord, stripNoise } from '../../tools/context.js';
import { callBigPicture } from './client.js';
import { bigPictureTaskKey, notPlannedError } from './task-key.js';

type Query = Record<string, string | string[] | number | undefined>;

const get = async (url: string, subject: string, path?: Record<string, string | number>, query?: Query) =>
  stripNoise(await callBigPicture({ method: 'GET', url, path, query }, subject));

interface Box {
  boxArchived?: boolean;
  boxChildren?: Box[];
  [field: string]: unknown;
}

/** The tree without archived boxes, and without the children of archived ones. */
function withoutArchived(boxes: Box[]): Box[] {
  return boxes.filter((box) => !box.boxArchived).map((box) => ({ ...box, boxChildren: withoutArchived(box.boxChildren ?? []) }));
}

export async function getBoxHierarchy(includeArchived: boolean) {
  const hierarchy = await get('/ppm/box/box-hierarchy', 'The box hierarchy');
  const roots = (Array.isArray(hierarchy) ? hierarchy : [hierarchy]) as Box[];
  const boxes = includeArchived ? roots : withoutArchived(roots);
  return Array.isArray(hierarchy) ? boxes : boxes[0] ?? null;
}

export const getBox = (boxId: string) => get('/ppm/box/boxes/{boxId}', `Box ${boxId}`, { boxId });

export async function getBoxTypesAndStatuses() {
  const [types, statuses] = await Promise.all([
    get('/ppm/box/box-types', 'The box types'),
    get('/ppm/box/boxes/statuses', 'The box statuses'),
  ]);
  return { types, statuses };
}

/** Reads a route that names a task, given the issue's key, which BigPicture takes only as its own task key. */
async function getForIssue(url: string, issueKey: string, query?: Query) {
  const taskKey = await bigPictureTaskKey(issueKey);
  try {
    return await get(url, `Issue ${issueKey}`, { taskKey }, query);
  } catch (error) {
    throw notPlannedError(error, issueKey);
  }
}

export const getIssueBoxes = (issueKey: string) => getForIssue('/ppm/boxarea/task/{taskKey}/boxes', issueKey);

export const getAvailableFields = () => get('/ppm/task/fields/available', 'The BigPicture fields');

async function allFieldNames(): Promise<string[]> {
  const { globalFieldDefinitions } = asRecord(await getAvailableFields());
  return asArray(globalFieldDefinitions).map((field) => asRecord(field).fieldName).filter((name): name is string => typeof name === 'string');
}

/**
 * An issue's BigPicture fields. BigPicture needs the names and refuses a read without them, so "all" asks for
 * every field it lists, and leaves out the ones the issue has no value for.
 */
export async function getIssueFields(issueKey: string, fieldNames?: string[]) {
  const url = '/ppm/task/core/task/{taskKey}/field';
  if (fieldNames?.length) return getForIssue(url, issueKey, { fieldNames });
  const answer = asRecord(await getForIssue(url, issueKey, { fieldNames: await allFieldNames() }));
  return { ...answer, fields: asArray(answer.fields).filter((field) => 'value' in asRecord(field)) };
}

export const getBoxTeams = (boxIds: string[]) => get('/ppm/teams', 'The box teams', undefined, { boxIds });

export const getGlobalTeams = () => get('/ppm/global-teams', 'The global teams');

export const getTeamMembers = (teamId: number, boxId?: string) =>
  get('/ppm/team/{teamId}/memberships', `Team ${teamId}`, { teamId }, { boxId });
