import { asArray, asRecord, stripNoise } from '../../tools/context.js';
import type { PpmClient } from '../softwareplant.js';
import { BIGPICTURE_PPM, notFoundOrTooOld } from './client.js';
import { BIGPICTURE_TASK_KEYS, TaskKeys } from './task-key.js';

type Query = Record<string, string | string[] | number | undefined>;

interface Box {
  boxArchived?: boolean;
  boxChildren?: Box[];
  [field: string]: unknown;
}

/** The tree without archived boxes, and without the children of archived ones. */
function withoutArchived(boxes: Box[]): Box[] {
  return boxes.filter((box) => !box.boxArchived).map((box) => ({ ...box, boxChildren: withoutArchived(box.boxChildren ?? []) }));
}

/** The reads of BigPicture's public API, from whichever app serves it: BigPicture itself, or BigGantt. */
export class PpmReads {
  constructor(private readonly client: PpmClient, private readonly keys: TaskKeys) {}

  async getBoxHierarchy(includeArchived: boolean) {
    const hierarchy = await this.get('/ppm/box/box-hierarchy', 'The box hierarchy');
    const roots = (Array.isArray(hierarchy) ? hierarchy : [hierarchy]) as Box[];
    const boxes = includeArchived ? roots : withoutArchived(roots);
    return Array.isArray(hierarchy) ? boxes : boxes[0] ?? null;
  }

  getBox(boxId: string) {
    return this.get('/ppm/box/boxes/{boxId}', `Box ${boxId}`, { boxId });
  }

  async getBoxTypesAndStatuses() {
    const [types, statuses] = await Promise.all([
      this.get('/ppm/box/box-types', 'The box types'),
      this.get('/ppm/box/boxes/statuses', 'The box statuses'),
    ]);
    return { types, statuses };
  }

  getIssueBoxes(issueKey: string) {
    return this.getForIssue('/ppm/boxarea/task/{taskKey}/boxes', issueKey);
  }

  getAvailableFields() {
    return this.get('/ppm/task/fields/available', `The ${this.client.appName} fields`);
  }

  /**
   * An issue's fields. The app needs the names and refuses a read without them, so "all" asks for every field it
   * lists, and leaves out the ones the issue has no value for.
   */
  async getIssueFields(issueKey: string, fieldNames?: string[]) {
    const url = '/ppm/task/core/task/{taskKey}/field';
    if (fieldNames?.length) return this.getForIssue(url, issueKey, { fieldNames });
    const answer = asRecord(await this.getForIssue(url, issueKey, { fieldNames: await this.allFieldNames() }));
    return { ...answer, fields: asArray(answer.fields).filter((field) => 'value' in asRecord(field)) };
  }

  getBoxTeams(boxIds: string[]) {
    return this.get('/ppm/teams', 'The box teams', undefined, { boxIds });
  }

  getGlobalTeams() {
    const subject = 'The list of global teams';
    return this.get('/ppm/global-teams', subject, undefined, undefined, notFoundOrTooOld(subject));
  }

  getTeamMembers(teamId: number, boxId?: string) {
    const subject = `Team ${teamId}`;
    const notFound = `${notFoundOrTooOld(subject)} bigpicture_getBoxTeams lists the members of a box's teams on older versions too.`;
    return this.get('/ppm/team/{teamId}/memberships', subject, { teamId }, { boxId }, notFound);
  }

  private async get(url: string, subject: string, path?: Record<string, string | number>, query?: Query, notFound?: string) {
    return stripNoise(await this.client.call({ method: 'GET', url, path, query }, subject, notFound));
  }

  /** Reads a route that names a task, given the issue's key, which the app takes only as its own task key. */
  private async getForIssue(url: string, issueKey: string, query?: Query) {
    const taskKey = await this.keys.taskKey(issueKey);
    try {
      return await this.get(url, `Issue ${issueKey}`, { taskKey }, query);
    } catch (error) {
      throw this.keys.notPlanned(error, issueKey);
    }
  }

  private async allFieldNames(): Promise<string[]> {
    const { globalFieldDefinitions } = asRecord(await this.getAvailableFields());
    return asArray(globalFieldDefinitions).map((field) => asRecord(field).fieldName).filter((name): name is string => typeof name === 'string');
  }
}

const bigPicture = new PpmReads(BIGPICTURE_PPM, BIGPICTURE_TASK_KEYS);

export const getBoxHierarchy = (includeArchived: boolean) => bigPicture.getBoxHierarchy(includeArchived);
export const getBox = (boxId: string) => bigPicture.getBox(boxId);
export const getBoxTypesAndStatuses = () => bigPicture.getBoxTypesAndStatuses();
export const getIssueBoxes = (issueKey: string) => bigPicture.getIssueBoxes(issueKey);
export const getAvailableFields = () => bigPicture.getAvailableFields();
export const getIssueFields = (issueKey: string, fieldNames?: string[]) => bigPicture.getIssueFields(issueKey, fieldNames);
export const getBoxTeams = (boxIds: string[]) => bigPicture.getBoxTeams(boxIds);
export const getGlobalTeams = () => bigPicture.getGlobalTeams();
export const getTeamMembers = (teamId: number, boxId?: string) => bigPicture.getTeamMembers(teamId, boxId);
