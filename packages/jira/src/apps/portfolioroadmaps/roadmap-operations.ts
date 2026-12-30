import { asRecord } from '../../tools/context.js';
import { browsableProjectId, browsableProjects, type Projects } from '../browse-access.js';
import { displayNames } from '../people.js';
import { callPortfolioRoadmaps } from './client.js';
import { FEATURES_TIMELINE, lanesOf, readRoadmap, RELEASE_TIMELINE, shownLanes } from './roadmap-reads.js';
import { DEFAULT_ROADMAPS, SHOWN } from './schemas.js';
import {
  containerOf, count, defined, idOf, idsIn, laneOf, milestoneOf, nonEmpty, positive, roadmapOf, rowsOf, type Json,
} from './shape.js';

/*
 * The app lists, and reads by id, only the roadmaps the caller may see: their own, those shared with them or a group
 * they are in, every one for Jira administrators, and the public ones. A roadmap can cover projects the caller may
 * not browse, so the tools name only the projects they may browse and count the others. The list is always asked to
 * sort newest first, as the app's own page asks; the caller can't choose another order.
 * Its project filter matches ids by their digits anywhere in the roadmap's list, so the tools keep only the roadmaps
 * that cover the project itself.
 */
const NEWEST_FIRST = 'desc';

const ownersOf = (rows: Json[]) => rows.flatMap((row) => (typeof row.owner === 'string' ? [row.owner] : []));

export async function listRoadmaps(args: { show?: keyof typeof SHOWN; projectKey?: string; title?: string;
  startAt?: number; maxResults?: number }) {
  const projectId = args.projectKey ? await browsableProjectId(args.projectKey) : undefined;
  const startAt = args.startAt ?? 0;
  const size = args.maxResults ?? DEFAULT_ROADMAPS;
  const query = defined({
    offset: startAt, limit: size, sortOption: NEWEST_FIRST, filterType: SHOWN[args.show ?? 'all'],
    projectIds: projectId, keyword: args.title,
  });
  const answer = asRecord(await callPortfolioRoadmaps('/roadmap', { query }, 'roadmaps'));
  const rows = rowsOf(answer).slice(0, size).filter((row) => !projectId || idsIn(row.projects).includes(projectId));
  const [projects, people] = await Promise.all([
    browsableProjects(rows.flatMap((row) => idsIn(row.projects))), displayNames(ownersOf(rows)),
  ]);
  const roadmaps = rows.map((row) => roadmapOf(row, projects, people));
  return defined({ total: count(answer.count), startAt, roadmaps });
}

/** A roadmap's lanes the caller may see in each timeline, with the containers in its features lanes. */
function lanesWithContainers(features: Json[], releases: Json[], containers: Json[], projects: Projects) {
  const inLane = (lane: Json) => containers.filter((row) => idOf(row.laneId) === idOf(lane.id)).map(containerOf);
  const withContainers = (lane: Json) => defined({ ...laneOf(lane, projects), containers: nonEmpty(inLane(lane)) });
  const laneIds = new Set(features.map((lane) => idOf(lane.id)));
  return {
    featureLanes: nonEmpty(features.map(withContainers)),
    releaseLanes: nonEmpty(releases.map((lane) => laneOf(lane, projects))),
    containersHidden: positive(containers.filter((row) => !laneIds.has(idOf(row.laneId))).length),
  };
}

export async function getRoadmap({ roadmapId }: { roadmapId: number }) {
  const roadmap = await readRoadmap(roadmapId);
  const subject = `the parts of roadmap ${roadmapId}`;
  const [featureRows, releaseRows, milestones, containers] = await Promise.all([
    lanesOf(roadmapId, FEATURES_TIMELINE), lanesOf(roadmapId, RELEASE_TIMELINE),
    callPortfolioRoadmaps('/milestone', { query: { roadmapId } }, subject),
    callPortfolioRoadmaps('/containers', { query: { roadmapId } }, subject),
  ]);
  const shown = await shownLanes([...featureRows, ...releaseRows], idsIn(roadmap.projects));
  const kept = new Set(shown.lanes);
  const people = await displayNames(ownersOf([roadmap]));
  return defined({
    ...roadmapOf(roadmap, shown.projects, people),
    ...lanesWithContainers(featureRows.filter((row) => kept.has(row)), releaseRows.filter((row) => kept.has(row)),
      rowsOf(containers), shown.projects),
    lanesHidden: positive(shown.lanesHidden),
    milestones: nonEmpty(rowsOf(milestones).map(milestoneOf)),
  });
}
