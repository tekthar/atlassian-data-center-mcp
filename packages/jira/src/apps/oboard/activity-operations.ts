import { asArray, asRecord } from '../../tools/context.js';
import { callOboard } from './client.js';
import { readElement } from './operations.js';
import { defined, listFrom, shapeCheckin, shapeComment } from './shape.js';

/*
 * The app reads check-ins and comments by the element's id. Both are asked for only once the element itself has been
 * read and may be shown, so a private objective's or a hidden Jira issue's activity never comes back. A check-in the
 * app marks without READ is dropped too.
 */

const DEFAULT_PAGE = 20;

export interface ActivityArgs { workspaceId: number; elementId: number; maxResults?: number; startAt?: number }

const mayRead = (value: unknown) => {
  const permissions = asArray(asRecord(value).permissions);
  return !permissions.length || permissions.includes('READ');
};

export async function getCheckins({ workspaceId, elementId, maxResults = DEFAULT_PAGE, startAt = 0 }: ActivityArgs) {
  await readElement(workspaceId, elementId);
  const result = asRecord(await callOboard({
    method: 'POST', url: '/checkin/search',
    body: { elementIds: [elementId], startAt, limit: maxResults, includeElementData: false, includeCommentsData: true },
  }, `Element ${elementId}'s check-ins`));
  const checkins = listFrom(result, 'checkins');
  const shown = checkins.filter(mayRead);
  return defined({
    elementId, total: result.total, startAt,
    hidden: checkins.length > shown.length ? checkins.length - shown.length : undefined,
    nextStartAt: checkins.length >= maxResults ? startAt + maxResults : undefined,
    checkins: shown.map(shapeCheckin),
  });
}

export async function getComments({ workspaceId, elementId, maxResults = DEFAULT_PAGE, startAt = 0 }: ActivityArgs) {
  await readElement(workspaceId, elementId);
  const comments = listFrom(await callOboard({
    method: 'GET', url: '/comments', query: { objectiveId: elementId, limit: maxResults, offset: startAt },
  }, `Element ${elementId}'s comments`), 'comments', 'items');
  return defined({
    elementId, startAt,
    nextStartAt: comments.length >= maxResults ? startAt + maxResults : undefined,
    comments: comments.map(shapeComment),
  });
}
