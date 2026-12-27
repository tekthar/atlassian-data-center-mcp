import { asRecord } from '../../tools/context.js';
import { userKeyFor } from '../user-key.js';
import { requireOboardAccess } from './access.js';
import { callOboard } from './client.js';
import { defined, listFrom, shapeElement, shapeInterval, shapeWorkspace } from './shape.js';
import { visibilityOf } from './visibility.js';

/*
 * The workspace list and intervals are read with POSTs that only read, as the app's own pages do; the elements with
 * GETs. Every route runs the app's sign-in, which for someone it hasn't seen before adds them to its public
 * workspaces, as opening its pages does, so each tool first checks the app's access permission; see access.ts.
 */

const DEFAULT_ELEMENTS = 50;

export async function getWorkspaces(query?: string) {
  await requireOboardAccess();
  const workspaces = listFrom(await callOboard({
    method: 'POST', url: '/getAllUserWorkspaces', body: { searchString: query ?? '' },
  }, 'The workspace list'), 'workspaces', 'items');
  return { total: workspaces.length, workspaces: workspaces.map(shapeWorkspace) };
}

export async function getIntervals(workspaceId: number) {
  await requireOboardAccess();
  const intervals = listFrom(await callOboard({
    method: 'POST', url: '/getAllIntervals', body: { workspaceId },
  }, `Workspace ${workspaceId}`), 'intervals', 'items');
  return { workspaceId, total: intervals.length, intervals: intervals.map(shapeInterval) };
}

export interface ElementSearchArgs {
  workspaceId: number;
  intervalIds?: number[];
  query?: string;
  owners?: string[];
  groupIds?: number[];
  levelIds?: number[];
  labelIds?: number[];
  withChildren?: boolean;
  maxResults?: number;
  startAt?: number;
}

async function searchQuery(args: ElementSearchArgs) {
  const ownerIds = args.owners ? await Promise.all(args.owners.map(userKeyFor)) : undefined;
  return defined({
    workspaceId: args.workspaceId, intervalIds: args.intervalIds, searchString: args.query, ownerIds,
    groupIds: args.groupIds, levelIds: args.levelIds, labelIds: args.labelIds,
    expandAll: args.withChildren ? true : undefined,
    limit: args.maxResults ?? DEFAULT_ELEMENTS, offset: args.startAt ?? 0,
  });
}

/** The elements matching the filters that the caller may see; the others are counted as hidden. */
export async function searchElements(args: ElementSearchArgs) {
  await requireOboardAccess();
  const elements = listFrom(await callOboard({
    method: 'GET', url: '/elements', query: await searchQuery(args),
  }, `Workspace ${args.workspaceId}`), 'elements', 'items');
  const show = await visibilityOf(elements);
  const shown = elements.map(asRecord).filter(show);
  const startAt = args.startAt ?? 0;
  const pageSize = args.maxResults ?? DEFAULT_ELEMENTS;
  return defined({
    workspaceId: args.workspaceId, startAt, returned: elements.length,
    hidden: elements.length > shown.length ? elements.length - shown.length : undefined,
    nextStartAt: elements.length >= pageSize ? startAt + pageSize : undefined,
    elements: shown.map((element) => shapeElement(element, show)),
  });
}

/** One element as the app gives it, once the caller has the app's access permission, refused unless they may see it. */
export async function readElement(workspaceId: number, elementId: number) {
  await requireOboardAccess();
  const subject = `Element ${elementId} in workspace ${workspaceId}`;
  const element = asRecord(await callOboard({
    method: 'GET', url: '/elements/{elementId}', path: { elementId }, query: { workspaceId },
  }, subject));
  const show = await visibilityOf([element]);
  if (!show(element)) throw new Error(`${subject} was not found, or you may not see it.`);
  return { element, show };
}

export async function getElement(workspaceId: number, elementId: number) {
  const { element, show } = await readElement(workspaceId, elementId);
  return shapeElement(element, show);
}
