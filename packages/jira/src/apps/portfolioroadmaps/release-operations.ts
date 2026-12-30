import { VersionService } from '../../jira-client/services/VersionService.js';
import { asArray, asRecord } from '../../tools/context.js';
import { browsableProjects, type Projects } from '../browse-access.js';
import { callPortfolioRoadmaps } from './client.js';
import { lanesOf, readRoadmap, RELEASE_TIMELINE, shownLanes } from './roadmap-reads.js';
import { DEFAULT_RELEASES, MAX_VERSIONS } from './schemas.js';
import {
  count, dateOf, defined, flag, idOf, nonEmpty, plain, positive, rowsOf, titlesOf, type Json,
} from './shape.js';

/*
 * A release on a roadmap's release timeline is a group of Jira versions, from one or more of its projects, kept by the
 * versions' ids; the app gives no name or dates of its own for it. So the tools read each version from Jira as the
 * caller, which answers 404 for a version of a project they may not browse, and count those. A release is given only
 * when the caller may see its lane.
 */
/** A Jira version as Jira gave it to the caller, with its project's key. */
const versionView = (row: Json, projects: Projects) => defined({
  name: plain(row.name, 200), project: projects.get(idOf(row.projectId) ?? '')?.key,
  description: plain(row.description, 500), startDate: dateOf(row.startDate), releaseDate: dateOf(row.releaseDate),
  released: flag(row.released), archived: flag(row.archived), overdue: flag(row.overdue),
});
type Version = ReturnType<typeof versionView>;

async function versionOf(id: string): Promise<Json | undefined> {
  try {
    const version = asRecord(await VersionService.getVersion(id));
    return idOf(version.id) === id ? version : undefined;
  } catch (error) {
    if ([400, 404].includes(asRecord(error).status as number)) return undefined;
    throw error;
  }
}

/** The Jira versions among `ids` that Jira shows the caller, by id. */
async function versionsShown(ids: string[]): Promise<ReadonlyMap<string, Version>> {
  const answers = await Promise.all(ids.map(async (id) => [id, await versionOf(id)] as const));
  const found = answers.filter((entry): entry is readonly [string, Json] => entry[1] !== undefined);
  const projects = await browsableProjects(found.map(([, row]) => row.projectId));
  return new Map(found.map(([id, row]) => [id, versionView(row, projects)]));
}

const versionIdsOf = (release: Json) => asArray(release.releaseVersions).map((entry) => idOf(asRecord(entry).versionId))
  .filter((id): id is string => id !== undefined);

function releaseOf(row: Json, lanes: ReadonlyMap<string, string | undefined>, versions: ReadonlyMap<string, Version>,
  asked: ReadonlySet<string>) {
  const ids = versionIdsOf(row);
  const shown = ids.flatMap((id) => versions.get(id) ?? []);
  return defined({
    id: idOf(row.id), lane: lanes.get(idOf(row.laneId) ?? ''), versions: nonEmpty(shown),
    versionsHidden: positive(ids.filter((id) => asked.has(id)).length - shown.length),
    versionsNotRead: positive(ids.filter((id) => !asked.has(id)).length),
  });
}

export async function listRoadmapReleases(args: { roadmapId: number; startAt?: number; maxResults?: number }) {
  const { roadmapId } = args;
  const roadmap = await readRoadmap(roadmapId);
  const startAt = args.startAt ?? 0;
  const [laneRows, answer] = await Promise.all([lanesOf(roadmapId, RELEASE_TIMELINE),
    callPortfolioRoadmaps('/releases/releases', {
      query: { roadmapId, offset: startAt, limit: args.maxResults ?? DEFAULT_RELEASES },
    }, `the releases of roadmap ${roadmapId}`)]);
  const { lanes } = await shownLanes(laneRows);
  const laneIds = new Set(lanes.map((lane) => idOf(lane.id)));
  const rows = rowsOf(answer);
  const kept = rows.filter((row) => laneIds.has(idOf(row.laneId)));
  const asked = new Set([...new Set(kept.flatMap(versionIdsOf))].slice(0, MAX_VERSIONS));
  const versions = await versionsShown([...asked]);
  const laneTitles = titlesOf(lanes);
  return defined({
    roadmapId: String(roadmapId), title: plain(roadmap.title, 200), total: count(asRecord(answer).count), startAt,
    releases: kept.map((row) => releaseOf(row, laneTitles, versions, asked)),
    releasesHidden: positive(rows.length - kept.length),
  });
}
