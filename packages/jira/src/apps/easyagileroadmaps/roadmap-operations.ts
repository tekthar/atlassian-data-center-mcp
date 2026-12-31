import { shortText } from '../mail-text.js';
import { visibleVersion } from '../version-access.js';
import { boardMarkers, boardThemes, shownBoard } from './board-data.js';
import { MAX_VERSION_MARKERS } from './schemas.js';
import { dateMarkerOf, dayOf, defined, nonEmpty, positive, versionIdOf, type Json } from './shape.js';

/*
 * A version marker keeps a Jira version by id, whatever its project, so the tools read each version from Jira as the
 * caller, which answers 404 for a version of a project they may not browse, and count those.
 */
const flag = (value: unknown) => (typeof value === 'boolean' ? value : undefined);

const versionView = (version: Json) => defined({
  name: shortText(version.name, 200), startDate: dayOf(version.startDate), releaseDate: dayOf(version.releaseDate),
  released: flag(version.released), archived: flag(version.archived),
});

/** The version markers among `markers` whose versions Jira shows the caller, and how many others there are. */
async function versionMarkers(markers: Json[]) {
  const ids = [...new Set(markers.map(versionIdOf).filter((id): id is string => id !== undefined))];
  const asked = ids.slice(0, MAX_VERSION_MARKERS);
  const versions = (await Promise.all(asked.map(visibleVersion))).filter((row): row is Json => row !== undefined);
  return {
    versionMarkers: nonEmpty(versions.map(versionView)),
    versionMarkersHidden: positive(asked.length - versions.length),
    versionMarkersNotRead: positive(ids.length - asked.length),
  };
}

export async function getRoadmap(args: { boardId: number }) {
  const board = await shownBoard(args.boardId);
  const [themes, markers] = await Promise.all([boardThemes(board.id), boardMarkers(board.id)]);
  const dateMarkers = markers.map(dateMarkerOf).filter((marker) => marker !== undefined);
  return defined({
    boardId: board.id, board: board.name,
    themes: nonEmpty(themes.map((theme) => theme.name)),
    dateMarkers: nonEmpty(dateMarkers),
    ...(await versionMarkers(markers)),
  });
}
