import { asArray, asRecord } from '../../tools/context.js';
import { defined, isoTime, scalar, text } from '../shape.js';
import { named, userKeys, type UserNames } from './people.js';

/*
 * A read request asks people and groups to confirm they read a document's version; each confirmation says who
 * confirmed, when, and with what message. The people not yet confirmed are worked out only when the request came with
 * every one of its confirmations, and only for people named on it: members of its groups aren't listed.
 */

const MESSAGE_TEXT = 2000;

/** The user key of whoever confirmed. */
export const confirmationUserKey = (value: unknown) => {
  const key = asRecord(value).userId;
  return typeof key === 'string' ? key : undefined;
};

/** The user keys a read request names: its readers, those who confirmed, and its creator when unnamed. */
export const readRequestUserKeys = (value: unknown): string[] => {
  const request = asRecord(value);
  const confirmations = asArray(asRecord(request.confirmations).data);
  const creator = scalar(request.creatorDisplayName) === undefined ? userKeys([request.creatorId]) : [];
  return [...creator, ...userKeys(request.userIds), ...userKeys(confirmations.map(confirmationUserKey))];
};

/** One confirmation: who, when and their message. */
export function shapeConfirmation(value: unknown, users: UserNames) {
  const confirmation = asRecord(value);
  const key = confirmationUserKey(confirmation);
  return defined({
    id: scalar(confirmation.id), by: key === undefined ? undefined : users.get(key) ?? key,
    confirmed: isoTime(confirmation.creationDate), message: text(confirmation.message, MESSAGE_TEXT),
  });
}

/** A read request with its readers, deadline, confirmations and, when known, who hasn't confirmed yet. */
export function shapeReadRequest(value: unknown, users: UserNames) {
  const request = asRecord(value);
  const page = asRecord(request.confirmations);
  const confirmations = asArray(page.data);
  const confirmed = new Set(confirmations.map(confirmationUserKey));
  const complete = Array.isArray(page.data) && page.hasMore !== true;
  const creator = typeof request.creatorId === 'string' ? users.get(request.creatorId) : undefined;
  return defined({
    id: scalar(request.id), title: scalar(request.title), documentInstanceId: scalar(request.instanceId),
    requestedBy: scalar(request.creatorDisplayName) ?? creator, requested: isoTime(request.creationDate),
    deadline: isoTime(request.deadline), closed: isoTime(request.closingDate), message: text(request.message, MESSAGE_TEXT),
    readers: named(users, request.userIds), groups: userKeys(request.groupIdentifiers),
    confirmations: confirmations.map((entry) => shapeConfirmation(entry, users)),
    moreConfirmations: page.hasMore === true ? true : undefined,
    notYetConfirmed: complete ? named(users, userKeys(request.userIds).filter((key) => !confirmed.has(key))) : undefined,
  });
}
