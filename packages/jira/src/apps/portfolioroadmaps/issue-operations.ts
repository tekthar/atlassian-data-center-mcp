import { issuesShown } from '../issue-access.js';
import { callPortfolioRoadmaps } from './client.js';
import { FEATURES_TIMELINE, lanesOf, readRoadmap, shownLanes } from './roadmap-reads.js';
import { DEFAULT_ISSUES } from './schemas.js';
import { barOf, defined, idOf, plain, positive, rowsOf, titlesOf, type Json } from './shape.js';

/*
 * A roadmap's bars put issues from its projects on its timeline, each with its own dates, lane and container. The app
 * gives every bar of a roadmap the caller may see, whatever the issue, so the tools name an issue only when Jira's
 * search finds it for the caller, and count the rest. A lane or container is named only when the caller may see the
 * lane. When it lists a roadmap's bars, the app removes the bars of issues deleted from Jira, and gives a bar without
 * a created or updated time the roadmap's creation time, as its own roadmap page does each time it is opened.
 */

/** Bars in the order of their lanes, highest ranked first, then by their own rank; bars in other lanes come last. */
function inLaneOrder(bars: Json[], lanes: Json[]): Json[] {
  const place = new Map(lanes.map((lane, index) => [idOf(lane.id) ?? '', index] as const));
  const laneOf = (bar: Json) => place.get(idOf(bar.laneId) ?? '') ?? lanes.length;
  const rank = (bar: Json) => (typeof bar.rank === 'string' ? bar.rank : '');
  return [...bars].sort((left, right) => laneOf(left) - laneOf(right)
    || (rank(left) < rank(right) ? -1 : rank(left) > rank(right) ? 1 : 0));
}

export async function listRoadmapIssues(args: { roadmapId: number; laneId?: number; startAt?: number;
  maxResults?: number }) {
  const { roadmapId } = args;
  const roadmap = await readRoadmap(roadmapId);
  const subject = `the issues on roadmap ${roadmapId}`;
  const [laneRows, containers, barRows] = await Promise.all([
    lanesOf(roadmapId, FEATURES_TIMELINE), callPortfolioRoadmaps('/containers', { query: { roadmapId } }, subject),
    callPortfolioRoadmaps('/bar', { query: { roadmapId } }, subject),
  ]);
  const { lanes } = await shownLanes(laneRows);
  const laneId = args.laneId === undefined ? undefined : String(args.laneId);
  if (laneId && !lanes.some((lane) => idOf(lane.id) === laneId)) {
    throw new Error(`Roadmap ${roadmapId} has no lane ${laneId} you may see.`);
  }
  const bars = inLaneOrder(rowsOf(barRows).filter((bar) => !laneId || idOf(bar.laneId) === laneId), lanes);
  const startAt = args.startAt ?? 0;
  const page = bars.slice(startAt, startAt + (args.maxResults ?? DEFAULT_ISSUES));
  const shown = await issuesShown(page.map((bar) => bar.issueId));
  const laneIds = new Set(lanes.map((lane) => idOf(lane.id)));
  const containerTitles = titlesOf(rowsOf(containers).filter((row) => laneIds.has(idOf(row.laneId))));
  const laneTitles = titlesOf(lanes);
  const issues = page.filter((bar) => shown.has(idOf(bar.issueId) ?? ''))
    .map((bar) => barOf(bar, shown, laneTitles, containerTitles));
  return defined({
    roadmapId: String(roadmapId), title: plain(roadmap.title, 200), total: bars.length, startAt, issues,
    issuesHidden: positive(page.length - issues.length),
  });
}
