import { IssueService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import type { PpmClient } from '../softwareplant.js';
import { BIGPICTURE_PPM } from './client.js';

/*
 * BigPicture's public API names a task by its own task id or its "ext platform task key",
 * `<platform id>@<task type>@<issue id>`, which ExtPlatformTaskKeyStringToTaskIdMapper splits on "@"; it refuses
 * an issue key such as QA-1. A Jira issue's task type is 1. The platform id is the app's id for this Jira,
 * listed by GET /extplatform, outside the public API, and read once per app.
 */
const JIRA_ISSUE_TASK_TYPE = 1;

async function issueId(issueKey: string): Promise<string> {
  try {
    return String(asRecord(await IssueService.getIssue1(issueKey, undefined, 'summary')).id);
  } catch (error) {
    if (asRecord(error).status === 404) throw new Error(`Issue ${issueKey} was not found (404). Check the key and your access.`);
    throw error;
  }
}

/** Turns Jira issue keys into the task keys one app's public API takes. */
export class TaskKeys {
  private platform: Promise<number> | undefined;

  constructor(private readonly client: PpmClient) {}

  /** The key the app's public API takes for a Jira issue. */
  async taskKey(issueKey: string): Promise<string> {
    const [platformId, id] = await Promise.all([this.jiraPlatformId(), issueId(issueKey)]);
    return `${platformId}@${JIRA_ISSUE_TASK_TYPE}@${id}`;
  }

  /** Forgets the app's id for this Jira, so the next call reads it again. */
  forget(): void {
    this.platform = undefined;
  }

  /** The app's 400 for an issue no box plans, told as such. */
  notPlanned(error: unknown, issueKey: string): unknown {
    const messages = asArray(asRecord(asRecord(error).body).errorMessages).map(String);
    return messages.some((message) => message.startsWith('Not found taskId'))
      ? new Error(`Issue ${issueKey} isn't planned in ${this.client.appName}: no box has it in its scope.`)
      : error;
  }

  private jiraPlatformId(): Promise<number> {
    this.platform ??= this.readJiraPlatformId().catch((error: unknown) => {
      this.platform = undefined;
      throw error;
    });
    return this.platform;
  }

  private async readJiraPlatformId(): Promise<number> {
    const { appName } = this.client;
    const platforms = asArray(await this.client.callApp({ method: 'GET', url: '/extplatform' }, `${appName}'s platforms`)).map(asRecord);
    const { id } = platforms.find((platform) => platform.type === 'JiraServer') ?? {};
    if (typeof id !== 'number') throw new Error(`${appName} lists no Jira platform at GET /extplatform, so it can't be told which issue is meant.`);
    return id;
  }
}

/** BigPicture's task keys, shared by its read and write operations. */
export const BIGPICTURE_TASK_KEYS = new TaskKeys(BIGPICTURE_PPM);

export const bigPictureTaskKey = (issueKey: string): Promise<string> => BIGPICTURE_TASK_KEYS.taskKey(issueKey);

/** Forgets BigPicture's id for this Jira, so the next call reads it again. */
export const forgetJiraPlatformId = (): void => BIGPICTURE_TASK_KEYS.forget();

export const notPlannedError = (error: unknown, issueKey: string): unknown => BIGPICTURE_TASK_KEYS.notPlanned(error, issueKey);
