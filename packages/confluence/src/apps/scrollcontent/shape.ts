import { asArray, asRecord } from '../../tools/context.js';
import { defined, isoTime, scalar, text } from '../shape.js';
import { named, userKeys, type UserNames } from './people.js';

/*
 * Scroll Content Manager answers its JSON beans as Jackson writes their fields. Each shape keeps what the app's pages
 * show: a document's versions, variants, languages, owners and workflow, and a read request's readers and
 * confirmations. Avatars, image and space URLs, the bean versions the app uses to save safely, and what the reader
 * may do are left out.
 */

const SUMMARY_TEXT = 1000;
const MESSAGE_TEXT = 2000;

/* The two workflows the app ships, with the states its pages show. */
const WORKFLOWS: Record<string, string> = {
  simpleId: 'Simple Workflow (Draft, Approved)',
  approvalId: 'Approval Workflow (Draft, Under review, Approved)',
};

const strings = (value: unknown): string[] => userKeys(value);
const id = (value: unknown) => scalar(asRecord(value).id);

function version(value: unknown, names: Map<string, string>) {
  const entry = asRecord(value);
  const name = (key: string) => names.get(key) ?? key;
  const savedFrom = scalar(entry.savedFromVersionId);
  return defined({
    id: scalar(entry.id), name: scalar(entry.displayName), description: text(entry.description, SUMMARY_TEXT),
    basedOn: strings(entry.parents).map(name), savedFrom: typeof savedFrom === 'string' ? name(savedFrom) : undefined,
    roles: strings(entry.roles),
  });
}

const variant = (value: unknown) => {
  const entry = asRecord(value);
  return defined({ id: scalar(entry.id), name: scalar(entry.displayName), description: text(entry.description, SUMMARY_TEXT) });
};

const language = (value: unknown) => {
  const entry = asRecord(value);
  return defined({ id: scalar(entry.id), name: scalar(entry.displayName), code: scalar(entry.code), roles: strings(entry.roles) });
};

const attribute = (value: unknown) => {
  const entry = asRecord(value);
  return defined({ id: scalar(entry.id), name: scalar(entry.name), values: strings(entry.labels) });
};

function workflow(value: unknown) {
  return typeof value === 'string' && value ? WORKFLOWS[value] ?? value : undefined;
}

/** The user keys a document names: its owners and approvers. */
export const documentUserKeys = (value: unknown): string[] => {
  const document = asRecord(value);
  return [...userKeys(document.documentOwnerUserIds), ...userKeys(asRecord(document.workflowApprovers).userIds)];
};

/** A document with its versions, variants, languages, attributes, owners and workflow. */
export function shapeDocument(value: unknown, users: UserNames) {
  const document = asRecord(value);
  const versions = asArray(document.versions);
  const versionNames = new Map(versions.map((entry) => [String(id(entry)), String(scalar(asRecord(entry).displayName) ?? id(entry))]));
  const approvers = asRecord(document.workflowApprovers);
  return defined({
    id: scalar(document.id), title: scalar(document.title), space: scalar(document.spaceKey), spaceName: scalar(document.spaceName),
    summary: text(document.summary, SUMMARY_TEXT), labels: strings(document.labels),
    template: document.role === 'template' || document.role === 'TEMPLATE' ? true : undefined,
    createdBy: scalar(document.creatorDisplayName), created: isoTime(document.createdDate),
    owners: named(users, document.documentOwnerUserIds), workflow: workflow(document.workflowId),
    approvers: named(users, approvers.userIds), approverGroups: strings(approvers.groupIds),
    versions: versions.map((entry) => version(entry, versionNames)), variants: asArray(document.variants).map(variant),
    languages: asArray(document.languages).map(language), attributes: asArray(document.attributes).map(attribute),
    error: text(asRecord(document.error).message, SUMMARY_TEXT),
  });
}
