import { asRecord } from '../../tools/context.js';
import { browsableProjects, type Projects } from '../browse-access.js';
import { callPortfolioRoadmaps } from './client.js';
import { idOf, laneShown, rowsOf, type Json } from './shape.js';

/*
 * The app answers a roadmap read by id only when the caller may see the roadmap, and 404 otherwise, but answers 403
 * for the roadmap's lanes, bars and releases when the roadmap exists and the caller may not see it. So every read of
 * a roadmap's parts asks for the roadmap first, and a roadmap the caller may not see reads as one that isn't there.
 * The app keeps a roadmap's lanes per view and leaves out the lanes of projects the caller may not browse; the tools
 * also keep a lane only when it belongs to no project or to one the caller may browse.
 */
export const FEATURES_TIMELINE = 'features_timeline_roadmap';
export const RELEASE_TIMELINE = 'release_timeline_roadmap';
export type View = typeof FEATURES_TIMELINE | typeof RELEASE_TIMELINE;

/** GET /roadmap/{id}: a roadmap the caller may see; any other is answered as not found. */
export async function readRoadmap(roadmapId: number): Promise<Json> {
  const missing = `Portfolio Roadmaps has no roadmap ${roadmapId}, or you may not see it.`;
  const roadmap = asRecord(await callPortfolioRoadmaps('/roadmap/{id}', { path: { id: roadmapId } },
    `roadmap ${roadmapId}`, missing));
  if (idOf(roadmap.id) !== String(roadmapId)) throw new Error(missing);
  return roadmap;
}

/** GET /lanes: a roadmap's lanes in one view, as the app gives them to the caller, highest ranked first. */
export async function lanesOf(roadmapId: number, view: View): Promise<Json[]> {
  const answer = await callPortfolioRoadmaps('/lanes', { query: { roadmapId, defaultRoadmapView: view } },
    `the lanes of roadmap ${roadmapId}`);
  return rowsOf(answer);
}

/** The lanes the caller may see, with the projects of theirs the caller may browse, and how many others there are. */
export async function shownLanes(rows: Json[], also: string[] = []): Promise<{ lanes: Json[]; projects: Projects;
  lanesHidden: number }> {
  const projects = await browsableProjects([...also, ...rows.map((row) => idOf(row.projectId))]);
  const lanes = rows.filter(laneShown(projects));
  return { lanes, projects, lanesHidden: rows.length - lanes.length };
}
