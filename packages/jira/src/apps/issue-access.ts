import { IssueService, SearchService } from '../jira-client/index.js';
import { asArray, asRecord } from '../tools/context.js';

/*
 * Several apps read issues without asking whether the caller may see them: the issue a request names, or the issues
 * the app links to it. Jira answers both as the caller: its issue API answers 404 for an issue the caller may not
 * browse, and its search finds only the issues they may see.
 */

/** An issue Jira's search showed the caller: its key and summary. */
export interface IssueView { key: string; summary?: string }
export type Shown = ReadonlyMap<string, IssueView>;

const CHUNK = 100;

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

const isIssueId = (value: unknown) => (typeof value === 'number' && Number.isSafeInteger(value) && value > 0)
  || (typeof value === 'string' && /^\d+$/.test(value));

/** An issue id as Jira's search takes it, or nothing for anything else. */
export const issueIdOf = (value: unknown) => (isIssueId(value) ? String(value) : undefined);

/** The issues among `ids` that Jira's search finds for the caller, by id, asked a hundred at a time. */
export async function issuesShown(ids: Iterable<unknown>): Promise<Shown> {
  const wanted = [...new Set([...ids].map(issueIdOf).filter((id): id is string => id !== undefined))];
  const shown = new Map<string, IssueView>();
  for (let start = 0; start < wanted.length; start += CHUNK) {
    const chunk = wanted.slice(start, start + CHUNK);
    const result = asRecord(await SearchService.searchUsingSearchRequest({
      jql: `id in (${chunk.join(', ')})`, maxResults: chunk.length, fields: ['summary'], validateQuery: false,
    }));
    for (const issue of asArray(result.issues).map(asRecord)) {
      shown.set(String(issue.id), { key: String(issue.key), summary: text(asRecord(issue.fields).summary) });
    }
  }
  return shown;
}

/** An issue Jira's issue API shows the caller, with its id; one they may not browse is answered as not found. */
export async function browsableIssue(issueKey: string): Promise<IssueView & { id: string }> {
  try {
    const issue = asRecord(await IssueService.getIssue1(issueKey, undefined, 'summary'));
    const key = String(issue.key ?? issueKey).toUpperCase();
    return { id: String(issue.id), key, summary: text(asRecord(issue.fields).summary) };
  } catch (error) {
    if (asRecord(error).status === 404) {
      throw new Error(`Jira found no issue ${issueKey.toUpperCase()}, or you may not browse it.`);
    }
    throw error;
  }
}
