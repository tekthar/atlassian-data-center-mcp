import { IssueService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callBigPictureApp } from './client.js';

/*
 * BigPicture's public API names a task by its own task id or its "ext platform task key",
 * `<platform id>@<task type>@<issue id>`, which ExtPlatformTaskKeyStringToTaskIdMapper splits on "@"; it refuses
 * an issue key such as QA-1. A Jira issue's task type is 1. The platform id is BigPicture's id for this Jira,
 * listed by GET /extplatform, outside the public API, and read once.
 */
const JIRA_ISSUE_TASK_TYPE = 1;

let jiraPlatform: Promise<number> | undefined;

async function readJiraPlatformId(): Promise<number> {
  const platforms = asArray(await callBigPictureApp({ method: 'GET', url: '/extplatform' }, 'BigPicture\'s platforms')).map(asRecord);
  const { id } = platforms.find((platform) => platform.type === 'JiraServer') ?? {};
  if (typeof id !== 'number') throw new Error('BigPicture lists no Jira platform at GET /extplatform, so it can\'t be told which issue is meant.');
  return id;
}

function jiraPlatformId(): Promise<number> {
  jiraPlatform ??= readJiraPlatformId().catch((error: unknown) => {
    jiraPlatform = undefined;
    throw error;
  });
  return jiraPlatform;
}

/** Forgets BigPicture's id for this Jira, so the next call reads it again. */
export function forgetJiraPlatformId(): void {
  jiraPlatform = undefined;
}

async function issueId(issueKey: string): Promise<string> {
  try {
    return String(asRecord(await IssueService.getIssue1(issueKey, undefined, 'summary')).id);
  } catch (error) {
    if (asRecord(error).status === 404) throw new Error(`Issue ${issueKey} was not found (404). Check the key and your access.`);
    throw error;
  }
}

/** The key BigPicture's public API takes for a Jira issue. */
export async function bigPictureTaskKey(issueKey: string): Promise<string> {
  const [platformId, id] = await Promise.all([jiraPlatformId(), issueId(issueKey)]);
  return `${platformId}@${JIRA_ISSUE_TASK_TYPE}@${id}`;
}

/** BigPicture's 400 for an issue no box plans, told as such. */
export function notPlannedError(error: unknown, issueKey: string): unknown {
  const messages = asArray(asRecord(asRecord(error).body).errorMessages).map(String);
  return messages.some((message) => message.startsWith('Not found taskId'))
    ? new Error(`Issue ${issueKey} isn't planned in BigPicture: no box has it in its scope.`)
    : error;
}
