import { IssueService } from '../../jira-client/index.js';
import { mapWithConcurrency } from '../../tools/analytics-loaders.js';
import { asArray, asRecord } from '../../tools/context.js';

/*
 * So that a worklog is read only by someone who could see it in Jira, it is shown only once Jira returns it to the
 * caller, with Jira's author, start, time spent and comment.
 */
const PARALLEL_READS = 5;

export interface JiraWorklog {
  id: string;
  author?: { name: unknown; displayName: unknown };
  started: unknown;
  timeSpentSeconds: unknown;
  comment: unknown;
}

const personOf = (value: unknown) => {
  const person = asRecord(value);
  return person.name === undefined ? undefined : { name: person.name, displayName: person.displayName };
};

const jiraWorklog = (value: unknown): JiraWorklog => {
  const worklog = asRecord(value);
  const { started, timeSpentSeconds, comment } = worklog;
  return { id: String(worklog.id), author: personOf(worklog.author), started, timeSpentSeconds, comment };
};

const hidden = (error: unknown) => [403, 404].includes(asRecord(error).status as number);

async function issueWorklogs(issueKey: string): Promise<JiraWorklog[]> {
  try {
    // Jira DC returns every worklog of the issue the caller may see in one response; it has no paging parameters here.
    return asArray(asRecord(await IssueService.getIssueWorklog(issueKey)).worklogs).map(jiraWorklog);
  } catch (error) {
    if (hidden(error)) return [];
    throw error;
  }
}

/** The worklogs Jira shows the caller on these issues, by id; none on an issue the caller may not browse. */
export async function visibleWorklogs(issueKeys: string[]): Promise<Map<string, JiraWorklog>> {
  const pages = await mapWithConcurrency([...new Set(issueKeys)], PARALLEL_READS, issueWorklogs);
  return new Map(pages.flat().map((worklog) => [worklog.id, worklog]));
}

/** A worklog as Jira shows it to the caller, or undefined when Jira doesn't. */
export async function visibleWorklog(issueKey: string, worklogId: number): Promise<JiraWorklog | undefined> {
  try {
    return jiraWorklog(await IssueService.getWorklog(issueKey, String(worklogId)));
  } catch (error) {
    if (hidden(error)) return undefined;
    throw error;
  }
}
