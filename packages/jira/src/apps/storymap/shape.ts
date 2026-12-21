import { htmlToPlainText } from '@mcp-dc/common';
import { asArray, asRecord } from '../../tools/context.js';
import type { People } from '../people.js';

/*
 * The app names people by Jira user key; the tools name them by the display name Jira gives the caller and leave out
 * anyone Jira doesn't show them. Avatars, persona images, crop settings, the user keys themselves and the e-mail and
 * avatar the board sends with a note are never passed on. Descriptions and notes are HTML, given as plain text.
 */

type Json = Record<string, unknown>;

const MAX_TEXT = 20000;
const HTML_TAG = /<[a-z][^>]*>/i;
const TEXT_MODULES = ['TEXT', 'PARAGRAPH', 'TAG'];

const isSet = (entry: unknown) => entry !== undefined && entry !== null && entry !== '';
const isFilled = (entry: unknown) => isSet(entry) && !(Array.isArray(entry) && entry.length === 0);

export const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => isSet(entry))) as Partial<T>;

/** An item without the fields it leaves empty, lists included. */
const compact = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => isFilled(entry))) as Partial<T>;

export const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

/** An id the app gives as a number or a string of digits, as a string; anything else, such as "null", is none. */
export const idOf = (value: unknown) => {
  const id = typeof value === 'number' && Number.isSafeInteger(value) ? String(value) : text(value);
  return id && /^-?\d+$/.test(id) ? id : undefined;
};

/** HTML as plain text, other text as written, cut when very long. */
export function plainText(value: unknown): string | undefined {
  const raw = text(value);
  if (!raw) return undefined;
  const plain = HTML_TAG.test(raw) ? htmlToPlainText(raw).trim() : raw;
  if (!plain) return undefined;
  return plain.length > MAX_TEXT ? `${plain.slice(0, MAX_TEXT)}… (cut at ${MAX_TEXT} characters)` : plain;
}

const dateOf = (millis: unknown) =>
  (typeof millis === 'number' && Number.isFinite(millis) && millis > 0 ? new Date(millis).toISOString() : undefined);

const strings = (value: unknown) => asArray(value).map(text).filter((entry): entry is string => Boolean(entry));

const namesOf = (refs: unknown[], people: People) =>
  refs.map(text).map((ref) => ref && people.get(ref)).filter((name): name is string => Boolean(name));

/** The user keys a goal names: its lead and related members. */
export const goalPeople = (goal: Json) => [goal.leadId, ...asArray(goal.relatedMemberIds)].map(text)
  .filter((ref): ref is string => Boolean(ref));

export interface GoalContext {
  people: People;
  statuses: ReadonlyMap<string, string>;
  linkedIssue?: { key: string; summary?: string };
}

/** A goal on the story map, its people by display name and its linked issue only when Jira shows it. */
export function shapeGoal(goal: Json, context: GoalContext): Json {
  const fields = asRecord(goal.fields);
  const statusId = idOf(goal.statusId);
  return compact({
    goalId: idOf(goal.id), summary: text(fields.summary), description: plainText(fields.description),
    status: statusId ? context.statuses.get(statusId) : undefined, labels: strings(fields.labels),
    startDate: text(fields.startDate), endDate: text(fields.endDate), lead: namesOf([goal.leadId], context.people)[0],
    relatedMembers: namesOf(asArray(goal.relatedMemberIds), context.people),
    personaIds: asArray(goal.personas).map((persona) => idOf(asRecord(persona).id)).filter(Boolean),
    linkedIssue: context.linkedIssue, created: dateOf(goal.created), updated: dateOf(goal.modified),
  });
}

/** A module's settings, which the app keeps as JSON text. */
function moduleValue(value: unknown): Json {
  if (typeof value !== 'string') return asRecord(value);
  try {
    return asRecord(JSON.parse(value));
  } catch {
    return {};
  }
}

const tagOf = (tag: unknown) => {
  const entry = asRecord(tag);
  return text(tag) ?? text(entry.name) ?? text(entry.label) ?? text(entry.text);
};

/** A persona's text, paragraph or tag module; images, avatars, bars and others are left out. */
function shapeModule(module: Json): Json | undefined {
  const type = text(module.type);
  if (!type || !TEXT_MODULES.includes(type)) return undefined;
  const value = moduleValue(module.value);
  const title = text(value.title);
  const tags = asArray(value.tags).map(tagOf).filter((tag): tag is string => Boolean(tag));
  const shaped = compact({
    type: type.toLowerCase(), title: title && !/^persona\.[\w.]+$/.test(title) ? title : undefined,
    text: plainText(value.text), tags,
  });
  return shaped.text || shaped.tags ? shaped : undefined;
}

/** A persona: its name, properties and text modules, without its avatar, images or who wrote it. */
export function shapePersona(persona: Json, shared: boolean): Json {
  const properties = asArray(persona.properties).map(asRecord)
    .map((property) => compact({ name: text(property.name), description: plainText(property.description) }))
    .filter((property) => property.name || property.description);
  const modules = asArray(persona.modules).map(asRecord).map(shapeModule).filter(Boolean);
  return compact({
    personaId: idOf(persona.id), name: text(persona.name), shared: shared || undefined,
    template: text(persona.templateType), properties, modules,
  });
}

export const shapeMilestone = (milestone: Json): Json => compact({
  milestoneId: idOf(milestone.id), name: text(milestone.name),
  startDate: text(milestone.startDate), endDate: text(milestone.endDate),
});

/** A note on the story map, or a reply to one, its author by display name. */
export const shapeNote = (note: Json, people: People): Json => compact({
  noteId: idOf(note.id), replyTo: idOf(note.parentId), text: plainText(note.comment),
  author: namesOf([note.accountId], people)[0], created: text(note.createdAt), updated: text(note.updatedAt),
});
