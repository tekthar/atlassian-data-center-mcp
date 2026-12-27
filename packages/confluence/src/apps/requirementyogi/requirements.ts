import { asArray, asRecord } from '../../tools/context.js';
import { contentShown } from '../content-access.js';
import { defined } from '../shape.js';
import { requireSpace } from '../space-access.js';
import { callRy, orNotInstalled } from './client.js';
import { dependenciesOf } from './dependencies.js';
import { issuesOf, originId, pageOf, referenceIds, requirementOf } from './shape.js';

/*
 * The app answers a space's requirements to anyone who may view the space, without checking a page's restrictions.
 * So the tools ask Confluence for the space first, as the caller, and then name a requirement only when Confluence's
 * search shows the caller the page it is defined on; the pages that refer to it are named the same way. The rest are
 * counted as hidden.
 */
type Json = Record<string, unknown>;

const SEARCH_EXPAND = 'description,origin,properties';
const READ_EXPAND = 'description,origin,references,properties,dependencies';

export interface RequirementSearch {
  spaceKey: string;
  query?: string;
  baseline?: number;
  includeArchived?: boolean;
  limit?: number;
  start?: number;
}

const sameSpace = (requirement: Json, spaceKey: string) =>
  String(requirement.spaceKey ?? '').toLowerCase() === spaceKey.toLowerCase();

/** The app's search takes a baseline as "<space key>-<number>", splitting at the first dash. */
function baselineCondition(spaceKey: string, baseline?: number): string | undefined {
  if (baseline === undefined) return undefined;
  if (spaceKey.includes('-')) throw new Error(`Baselines of space ${spaceKey} can't be searched: its key has a dash.`);
  return `${spaceKey}-${baseline}`;
}

export async function searchRequirements(search: RequirementSearch, pageSize: number) {
  const { spaceKey, query, baseline, includeArchived } = search;
  const condition = baselineCondition(spaceKey, baseline);
  await requireSpace(spaceKey);
  const limit = search.limit ?? pageSize;
  const start = search.start ?? 0;
  const answer = asRecord(await callRy({
    method: 'GET', url: '/requirement2/{spaceKey}', path: { spaceKey },
    query: { q: query?.trim() ?? '', spaceKey, offset: start, limit, expand: SEARCH_EXPAND,
      includeArchived: includeArchived ?? false, baselineCondition: condition },
  }, orNotInstalled(`The requirements of space ${spaceKey} were not found.`)));
  const found = asArray(answer.results).map(asRecord).filter((requirement) => sameSpace(requirement, spaceKey));
  const pages = await contentShown(found.map(originId).filter((id): id is string => id !== undefined));
  const requirements = found.flatMap((requirement) => {
    const page = pages.get(originId(requirement) ?? '');
    return page ? [requirementOf(requirement, page)] : [];
  });
  const returned = asArray(answer.results).length;
  return defined({
    spaceKey, query: query?.trim() || undefined, baseline, start,
    total: typeof answer.count === 'number' ? answer.count : undefined,
    requirements, requirementsHidden: returned - requirements.length || undefined,
  });
}

export interface RequirementRead { spaceKey: string; key: string; baseline?: number }

const unseen = ({ spaceKey, key, baseline }: RequirementRead) =>
  `Requirement ${key}${baseline === undefined ? '' : ` in baseline ${baseline}`} of space ${spaceKey} was not found `
  + '(404), or you may not see the page it is defined on.';

export async function getRequirement(read: RequirementRead) {
  const { spaceKey, key, baseline } = read;
  await requireSpace(spaceKey);
  const requirement = asRecord(await callRy({
    method: 'GET', url: '/requirement2/{spaceKey}/{key}', path: { spaceKey, key },
    query: { expand: READ_EXPAND, v: baseline },
  }, unseen(read)));
  const origin = originId(requirement);
  const references = referenceIds(requirement);
  const pages = await contentShown(origin === undefined ? references : [origin, ...references]);
  const page = pages.get(origin ?? '');
  if (!page || !sameSpace(requirement, spaceKey)) throw new Error(unseen(read));
  const referredToBy = references.flatMap((id) => pages.get(id) ?? []).map(pageOf);
  return defined({
    ...requirementOf(requirement, page),
    referredToBy, pagesHidden: references.length - referredToBy.length || undefined,
    jiraIssues: issuesOf(requirement),
    ...await dependenciesOf(requirement),
  });
}
