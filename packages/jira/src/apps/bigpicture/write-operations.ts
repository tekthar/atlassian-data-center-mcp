import { stripNoise } from '../../tools/context.js';
import type { AppRequest } from '../request.js';
import { callBigPicture, notFoundOrTooOld } from './client.js';
import { bigPictureTaskKey, notPlannedError } from './task-key.js';

type Body = Record<string, unknown>;
export type FieldValue = string | number | boolean | Record<string, unknown>;

/** BigPicture's own default box icon. Its API needs an icon and has no default of its own. */
export const DEFAULT_BOX_ICON = 'font-awesome-box-open@lightPurple';

/** The body without the fields left out, so BigPicture keeps its own defaults. */
const defined = (body: Body): Body => Object.fromEntries(Object.entries(body).filter(([, value]) => value !== undefined));

const send = async (method: 'POST' | 'PUT', url: string, subject: string, body: Body) =>
  stripNoise(await callBigPicture({ method, url, body: defined(body) }, subject));

interface ScalarType {
  key: 'value' | 'number';
  fits: (value: unknown) => boolean;
  expected: string;
}

const isString = (value: unknown) => typeof value === 'string';
const isNumber = (value: unknown) => typeof value === 'number';

/*
 * BigPicture reads a field's new value as a JSON string holding the type's value object, the shape a
 * field read returns: `{"value": ...}` for text, dates and yes/no, `{"number": ...}` for numbers and
 * percentages. A plain value is wrapped only for these types: BigPicture reads the JSON with Gson, which
 * skips keys a type doesn't have, so a value of the wrong kind would arrive as an empty one.
 */
const SCALAR_TYPES = new Map<string, ScalarType>([
  ['STRING', { key: 'value', fits: isString, expected: 'a string' }],
  ['DATE', { key: 'value', fits: (value) => isString(value) && /^\d{4}-\d{2}-\d{2}$/.test(value as string), expected: 'a date such as "2026-11-16"' }],
  ['BOOLEAN', { key: 'value', fits: (value) => typeof value === 'boolean', expected: 'true or false' }],
  ['NUMBER', { key: 'number', fits: isNumber, expected: 'a number' }],
  ['PERCENTAGE', { key: 'number', fits: isNumber, expected: 'a number' }],
]);

/** The JSON BigPicture reads as a field's value, or why the value doesn't fit the field's type. */
export function fieldValueJson(dataType: string, value: FieldValue): { json: string } | { error: string } {
  if (typeof value === 'object') return { json: JSON.stringify(value) };
  const scalar = SCALAR_TYPES.get(dataType);
  if (!scalar) return { error: `Give the value of a ${dataType} field as an object, in the shape bigpicture_getIssueFields returns it.` };
  if (!scalar.fits(value)) return { error: `A ${dataType} value must be ${scalar.expected}.` };
  return { json: JSON.stringify({ [scalar.key]: value }) };
}

export async function updateIssueField(issueKey: string, fieldName: string, dataType: string, valueJson: string) {
  const taskKey = await bigPictureTaskKey(issueKey);
  try {
    await callBigPicture({
      method: 'PUT', url: '/ppm/task/core/task/{taskKey}/field', path: { taskKey },
      body: { fieldName, fieldValue: valueJson, dataTypeId: dataType },
    }, `Issue ${issueKey}`);
  } catch (error) {
    throw notPlannedError(error, issueKey);
  }
  return { updated: true, issueKey, fieldName };
}

export interface BoxInput {
  parentBoxId: string;
  boxTypeId: string;
  name: string;
  startDate: string;
  endDate: string;
  iconId?: string;
}

export const addBox = ({ parentBoxId, boxTypeId, name, startDate, endDate, iconId }: BoxInput) =>
  send('POST', '/ppm/box', `Box ${parentBoxId}`, {
    parentBoxId, boxTypeId, boxName: name, boxStartDate: startDate, boxEndDate: endDate, boxIconId: iconId ?? DEFAULT_BOX_ICON,
  });

export interface MembershipInput extends Body {
  teamId: number;
  boxId?: string;
  individualId: string;
  startDate: string;
}

const MEMBERSHIPS = '/ppm/team/{teamId}/memberships';

/** Sends a change to a team's members, which older BigPicture versions can't make through their API. */
const changeMembers = async (teamId: number, request: Omit<AppRequest, 'path'>, individualId?: string) => {
  const subject = `Team ${teamId}`;
  const path = individualId === undefined ? { teamId } : { teamId, individualId };
  return stripNoise(await callBigPicture({ ...request, path }, subject, notFoundOrTooOld(subject)));
};

/*
 * A membership is a series of periods, each starting on a date with an availability that lasts until
 * the next one; BigPicture ignores an end date when one is added.
 */
export const addTeamMember = ({ teamId, boxId, ...membership }: MembershipInput) =>
  changeMembers(teamId, { method: 'POST', url: MEMBERSHIPS, body: defined({ boxId, membership: defined(membership) }) });

export const updateTeamMember = ({ teamId, boxId, ...membership }: MembershipInput) =>
  changeMembers(teamId, { method: 'PUT', url: MEMBERSHIPS, body: defined({ boxId, membership: defined(membership) }) });

export const removeTeamMember = (teamId: number, individualId: string, boxId?: string) =>
  changeMembers(teamId, { method: 'DELETE', url: `${MEMBERSHIPS}/{individualId}`, query: { boxId } }, individualId);
