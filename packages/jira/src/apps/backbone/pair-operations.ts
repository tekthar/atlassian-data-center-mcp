import { IssueService, SearchService } from '../../jira-client/index.js';
import { asArray, asRecord } from '../../tools/context.js';
import { callBackbone } from './client.js';
import { MAX_PAIRS } from './schemas.js';
import { defined, sameKey, shapePair, shapeSide, sidesOf, text } from './shape.js';
import { listSynchronizations, readSynchronization } from './sync-operations.js';

/*
 * Backbone's sync information pairs each issue with its twin on the other side. GET
 * /connectors/{connectorKey}/syncInformation lists a connector's pairs, filtered by localIssueKey or
 * remoteIssueKey, with no paging. It answers the same people as the synchronization, who may still not see every
 * issue: a project administrator doesn't pass the project's issue security. So an issue is looked up in Jira
 * first, and a list keeps only the pairs whose issue Jira finds for the caller.
 */

const DEFAULT_PAIRS = 50;

async function syncInformation(connectorKey: string, query: Record<string, string | undefined>): Promise<unknown[]> {
  return asArray(await callBackbone({
    method: 'GET', url: '/connectors/{connectorKey}/syncInformation', path: { connectorKey }, query,
  }, `Connector ${connectorKey}`));
}

/** The issue's pairs in one synchronization, from each side whose project is the issue's. */
async function pairsInSynchronization(sync: Record<string, unknown>, projectKey: string, issueKey: string) {
  const sides = sidesOf(sync);
  const found = await Promise.all(sides.map(async (side, index) => {
    if (!sameKey(side.projectKey, projectKey)) return [];
    const pairs = await syncInformation(String(side.connectorKey), { localIssueKey: issueKey });
    const partner = shapeSide(sides[1 - index]);
    return pairs.map((pair) => defined({
      synchronizationKey: text(sync.integrationKey), synchronization: text(sync.summary), ...shapePair(pair), partner,
    }));
  }));
  return found.flat();
}

/** The issue as Jira shows it to the caller; Jira answers 404 for one they may not browse. */
async function browseIssue(issueKey: string): Promise<Record<string, unknown>> {
  try {
    return asRecord(await IssueService.getIssue1(issueKey, undefined, 'project'));
  } catch (error) {
    if (asRecord(error).status === 404) throw new Error(`Jira found no issue ${issueKey.toUpperCase()}, or you may not browse it.`);
    throw error;
  }
}

/** Each synchronization of the issue's project, and the issue it is paired with there. */
export async function getIssueSync(issueKey: string) {
  const issue = await browseIssue(issueKey);
  const key = String(issue.key ?? issueKey).toUpperCase();
  const projectKey = String(asRecord(asRecord(issue.fields).project).key ?? key.split('-')[0]);
  const synchronizations = await listSynchronizations(projectKey);
  const pairs = (await Promise.all(synchronizations.map((sync) => pairsInSynchronization(sync, projectKey, key)))).flat();
  return { issueKey: key, synced: pairs.length > 0, pairs };
}

/** The side to list: the one whose project is `projectKey`, or else the one Backbone says runs on this Jira. */
async function sideToList(sync: Record<string, unknown>, synchronizationKey: string, projectKey?: string) {
  const sides = sidesOf(sync);
  if (projectKey) {
    const side = sides.find((candidate) => sameKey(candidate.projectKey, projectKey));
    if (!side) throw new Error(`Synchronization ${synchronizationKey} doesn't sync project ${projectKey.toUpperCase()}.`);
    return side;
  }
  const local = await callBackbone({
    method: 'GET', url: '/connectors/connectorOfInstance/{integrationKey}', path: { integrationKey: synchronizationKey },
  }, `Synchronization ${synchronizationKey}`);
  return sides.find((side) => side.connectorKey === local) ?? sides[0];
}

const ISSUE_KEY = /^[A-Z][A-Z0-9_]*-\d+$/;

/** The keys among `issueKeys` that Jira finds for the caller; anything that isn't an issue key is left out. */
async function visibleKeys(issueKeys: string[]): Promise<Set<string>> {
  const keys = issueKeys.filter((key) => ISSUE_KEY.test(key));
  if (!keys.length) return new Set();
  const result = asRecord(await SearchService.searchUsingSearchRequest({
    jql: `key in (${keys.join(', ')})`, maxResults: keys.length, fields: ['key'], validateQuery: false,
  }));
  return new Set(asArray(result.issues).map((issue) => String(asRecord(issue).key).toUpperCase()));
}

export interface SyncedIssuesArgs {
  synchronizationKey: string;
  projectKey?: string;
  remoteIssueKey?: string;
  startAt?: number;
  maxResults?: number;
}

/** One side's issue pairs in a synchronization, a page at a time, keeping those whose issue the caller may see. */
export async function getSyncedIssues({ synchronizationKey, projectKey, remoteIssueKey, startAt = 0, maxResults = DEFAULT_PAIRS }: SyncedIssuesArgs) {
  const sync = await readSynchronization(synchronizationKey);
  const side = await sideToList(sync, synchronizationKey, projectKey);
  const all = await syncInformation(String(side.connectorKey), { remoteIssueKey: remoteIssueKey?.toUpperCase() });
  const page = all.slice(startAt, startAt + Math.min(maxResults, MAX_PAIRS)).map(shapePair);
  const visible = await visibleKeys([...new Set(page.map((pair) => pair.issueKey?.toUpperCase()).filter((key): key is string => !!key))]);
  const pairs = page.filter((pair) => pair.issueKey && visible.has(pair.issueKey.toUpperCase()));
  return defined({
    synchronizationKey, side: shapeSide(side), total: all.length, startAt, hidden: page.length - pairs.length || undefined, pairs,
  });
}
