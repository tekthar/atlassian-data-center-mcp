import { htmlToPlainText } from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';
import { callTimetracker, notFoundMessage } from './client.js';
import { DEFAULT_WORKLOGS } from './schemas.js';
import { attributeOf, foundWorklog, readWorklog } from './shape.js';
import { visibleWorklog, visibleWorklogs } from './visibility.js';

export interface FindWorklogsArgs {
  from: string;
  to: string;
  users?: string[];
  groups?: string[];
  projectKeys?: string[];
  issueKeys?: string[];
  startAt?: number;
  maxResults?: number;
}

const LEFT_OUT = 'Worklogs Jira does not show you, such as those limited to a group or role you are not in, are left out.';

/** The search's filter. Both name lists are always sent: the app fails on a missing group list. */
const filterCondition = (args: FindWorklogsArgs, offset: number, limit: number) => JSON.stringify({
  worklogStartDate: args.from,
  worklogEndDate: args.to,
  userNames: args.users ?? [],
  groupNames: args.groups ?? [],
  projectKeys: args.projectKeys,
  issueKeys: args.issueKeys,
  offset,
  limit,
});

const plainText = (html: string) => htmlToPlainText(html).replace(/\s+/g, ' ').trim().slice(0, 500);

/** The search answers in a text/html body: JSON when it ran, or a sentence saying what was wrong, still a 200. */
function parseSearchAnswer(body: unknown): unknown[] {
  let answer: unknown = body;
  if (typeof body === 'string') {
    try {
      answer = JSON.parse(body);
    } catch {
      throw new Error(`Timetracker could not run the search: ${plainText(body)}`);
    }
  }
  const result = asRecord(answer).result;
  if (!Array.isArray(result)) throw new Error('Timetracker answered the search without a list of worklogs.');
  return result;
}

/*
 * GET /worklog-query/withUserName, the app's documented worklog search, for those in the reporting groups its settings
 * name. It returns only the caller's own work unless its settings let the caller see other people's. An empty custom
 * field filter keeps it from reading every custom field of every issue.
 */
async function searchWorklogs(args: FindWorklogsArgs, offset: number, limit: number) {
  const body = await callTimetracker({
    method: 'GET',
    url: '/worklog-query/withUserName',
    headers: { Accept: 'text/html' },
    query: { filterConditionJson: filterCondition(args, offset, limit), customFieldsFilter: '[]' },
  }, 'The worklog search');
  return parseSearchAnswer(body).map((row) => asRecord(asRecord(row).details));
}

/** Finds the work logged between two days, a page at a time, keeping only the worklogs Jira shows the caller. */
export async function findWorklogs(args: FindWorklogsArgs) {
  const startAt = args.startAt ?? 0;
  const maxResults = args.maxResults ?? DEFAULT_WORKLOGS;
  const rows = await searchWorklogs(args, startAt, maxResults);
  const issueKeys = rows.map((row) => row.issueKey).filter((key): key is string => typeof key === 'string');
  const visible = await visibleWorklogs(issueKeys);
  const worklogs = rows.flatMap((row) => {
    const jira = visible.get(String(row.worklogId));
    return jira ? [foundWorklog(row, jira)] : [];
  });
  const leftOut = rows.length - worklogs.length;
  return {
    startAt,
    worklogs,
    ...(leftOut > 0 ? { leftOut, note: LEFT_OUT } : {}),
    ...(rows.length === maxResults ? { nextStartAt: startAt + maxResults } : {}),
  };
}

/** GET /public/worklog/{id}; nothing is returned until Jira shows the worklog to the caller. */
export async function getWorklog(worklogId: number) {
  const subject = `Worklog ${worklogId}`;
  const worklog = asRecord(await callTimetracker({ method: 'GET', url: `/public/worklog/${worklogId}` }, subject));
  const issueKey = typeof worklog.issueKey === 'string' ? worklog.issueKey : undefined;
  const jira = issueKey ? await visibleWorklog(issueKey, worklogId) : undefined;
  if (!jira) throw new Error(notFoundMessage(subject));
  return readWorklog(worklog, jira);
}

/** GET /worklog-category/getEnabledCategories, the attributes people may pick when they log work. */
export async function getWorklogAttributes(query?: string) {
  const attributes = await callTimetracker({
    method: 'GET',
    url: '/worklog-category/getEnabledCategories',
    query: { queryString: query },
  }, 'The worklog attributes');
  return { attributes: asArray(attributes).map(attributeOf) };
}
