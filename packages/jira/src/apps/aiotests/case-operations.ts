import { callAioTests } from './client.js';
import { describeCaseBrief, describeCaseDetail } from './entities.js';
import { comments, defined, pageOf } from './shape.js';

/*
 * GET /project/{p}/testcase answers a page of cases (startAt, maxResults from 10 to 100). GET .../testcase/{c}/detail
 * answers one case, by key or id, at its latest version or the `version` asked for; GET .../testcase/{c}/comment its
 * comments. needDataInRTF is left off, so AIO Tests strips the HTML from rich text itself.
 */

export const DEFAULT_PAGE = 25;
const MAX_CASE_COMMENTS = 50;

/** A page of the project's cases. */
export async function getTestCases(project: string, startAt = 0, limit = DEFAULT_PAGE) {
  const answer = await callAioTests({
    method: 'GET', url: '/project/{project}/testcase', path: { project }, query: { startAt, maxResults: limit },
  }, `Project ${project}`);
  const { items, paging } = pageOf(answer, startAt);
  return { project, ...paging, cases: items.map(describeCaseBrief) };
}

export interface CaseRequest {
  project: string;
  testCase: string;
  version?: number;
  withComments?: boolean;
}

/** One case in full, with its comments when asked. */
export async function getTestCase({ project, testCase, version, withComments }: CaseRequest) {
  const request = { method: 'GET' as const, path: { project, testCase }, query: { version } };
  const [detail, caseComments] = await Promise.all([
    callAioTests({ ...request, url: '/project/{project}/testcase/{testCase}/detail' }, `Case ${testCase}`),
    withComments ? callAioTests({ ...request, url: '/project/{project}/testcase/{testCase}/comment' }, `Case ${testCase}`) : undefined,
  ]);
  return defined({ ...describeCaseDetail(detail), comments: withComments ? comments(caseComments, MAX_CASE_COMMENTS) ?? [] : undefined });
}
