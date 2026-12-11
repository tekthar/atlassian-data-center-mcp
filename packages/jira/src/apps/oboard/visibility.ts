import { SearchService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { text } from './shape.js';

/*
 * OKR in Jira marks each element with what the caller may do to it, from its workspace roles and private objectives,
 * and the tools show an element only when that includes READ. An element that stands for a Jira issue keeps the
 * issue's key, and the app reads the issue as itself rather than as the caller, so it is shown only when Jira's own
 * search, run as the caller, finds that issue.
 */

const ISSUE_KEY = /^[A-Z][A-Z0-9_]*-\d+$/;
const ISSUE_ID = /^\d+$/;
const CHUNK = 100;

export type Show = (element: Record<string, unknown>) => boolean;

/** Whether the app lets the caller read an element: its `permissions` must list READ. */
export const readable = (value: unknown) => asArray(asRecord(value).permissions).includes('READ');

const issueOf = (element: Record<string, unknown>) => text(element.jiraIssueId)?.trim().toUpperCase();

/** Every element in `values` and under them. */
function everyElement(values: unknown[]): Record<string, unknown>[] {
  return values.map(asRecord).flatMap((element) => [element, ...everyElement(asArray(element.childElements))]);
}

/** The keys and ids, among `refs`, of the issues Jira's search finds for the caller. */
async function issuesJiraShows(refs: string[]): Promise<Set<string>> {
  const shown = new Set<string>();
  for (let start = 0; start < refs.length; start += CHUNK) {
    const chunk = refs.slice(start, start + CHUNK);
    const keys = chunk.filter((ref) => ISSUE_KEY.test(ref));
    const ids = chunk.filter((ref) => ISSUE_ID.test(ref));
    const clauses = [keys.length ? `key in (${keys.join(', ')})` : '', ids.length ? `id in (${ids.join(', ')})` : ''].filter(Boolean);
    if (!clauses.length) continue;
    const result = asRecord(await SearchService.searchUsingSearchRequest({
      jql: clauses.join(' OR '), maxResults: chunk.length, fields: ['key'], validateQuery: false,
    }));
    for (const issue of asArray(result.issues).map(asRecord)) {
      shown.add(String(issue.key).toUpperCase());
      shown.add(String(issue.id));
    }
  }
  return shown;
}

/** What may be shown of `values`: elements the app lets the caller read, whose Jira issue, if any, Jira shows them. */
export async function visibilityOf(values: unknown[]): Promise<Show> {
  const elements = everyElement(values);
  const refs = [...new Set(elements.map(issueOf).filter((ref): ref is string => !!ref))];
  const shown = refs.length ? await issuesJiraShows(refs) : new Set<string>();
  return (element) => {
    const issue = issueOf(element);
    return readable(element) && (!issue || shown.has(issue));
  };
}
