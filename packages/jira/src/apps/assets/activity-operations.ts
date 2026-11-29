import { asArray, asRecord } from '../../tools/context.js';
import { callAssets } from './client.js';
import { defined, isoTime, nameOf, objectRef, personOf } from './describe.js';
import { findObject } from './object-operations.js';

/*
 * GET /objectconnectedtickets/{id}/tickets answers { tickets: [TicketEntry], allTicketsQuery }, the JQL for all of
 * them; a ticket's reporter is the Jira user key, as TicketConverter sets it. GET /object/{id}/history answers a list of ObjectHistoryEntry, newest first when asc is false, with long
 * values shortened when abbreviate is set. The tickets route answered 500, not 404, for a missing object on Assets
 * 21.3.13, so the object is found first.
 */

function describeTicket(value: unknown) {
  const ticket = asRecord(value);
  return defined({
    key: ticket.key,
    title: ticket.title,
    status: nameOf(ticket.status),
    type: nameOf(ticket.type),
    priority: nameOf(ticket.priority),
    reporterKey: typeof ticket.reporter === 'string' ? ticket.reporter : undefined,
    created: isoTime(ticket.created),
    updated: isoTime(ticket.updated),
  });
}

/** The Jira issues linked to an object, with a JQL query that finds them all. */
export async function getObjectTickets(object: string, limit = 50) {
  const { entry } = await findObject(object);
  const id = asRecord(entry).id;
  const found = asRecord(await callAssets({
    method: 'GET', url: '/objectconnectedtickets/{id}/tickets', path: { id }, query: { limit },
  }, `Object ${object}`));
  const tickets = asArray(found.tickets);
  return defined({
    object: objectRef(entry),
    jql: found.allTicketsQuery,
    tickets: tickets.slice(0, limit).map(describeTicket),
    more: tickets.length > limit ? true : undefined,
  });
}

function describeChange(value: unknown) {
  const change = asRecord(value);
  return defined({
    at: isoTime(change.created),
    by: personOf(change.actor),
    attribute: change.affectedAttribute,
    from: change.oldValue,
    to: change.newValue,
  });
}

/** An object's change history, newest first: who changed which attribute, from what to what, and when. */
export async function getObjectHistory(object: string, limit = 50) {
  const { entry } = await findObject(object);
  const changes = asArray(await callAssets({
    method: 'GET', url: '/object/{id}/history', path: { id: asRecord(entry).id }, query: { asc: false, abbreviate: true },
  }, `Object ${object}`));
  return defined({
    object: objectRef(entry),
    total: changes.length,
    changes: changes.slice(0, limit).map(describeChange),
  });
}
