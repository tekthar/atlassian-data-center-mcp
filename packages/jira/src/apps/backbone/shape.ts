import { asArray, asRecord } from '../../tools/context.js';

/*
 * A synchronization's connectors carry the connection to each Jira: the sync user, proxy and message queues, and
 * notification settings that name the people to tell. Backbone leaves the password out; the shapes here also leave
 * out the rest of the connection and the notifications, keeping each side's project, Jira address and settings.
 */

const MAX_TEXT = 2000;

export const defined = <T extends Record<string, unknown>>(value: T) =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')) as Partial<T>;

export function text(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  return value.length > MAX_TEXT ? `${value.slice(0, MAX_TEXT)}… (cut at ${MAX_TEXT} characters)` : value;
}

/** Epoch milliseconds become ISO; a string is passed on as it came. */
export function isoTime(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return new Date(value).toISOString();
  return typeof value === 'string' && value ? value : undefined;
}

const nonEmpty = <T>(items: T[]) => (items.length ? items : undefined);
const onlyTrue = (value: unknown) => (value === true ? true : undefined);
const onlyFalse = (value: unknown) => (value === false ? false : undefined);

/** A synchronization's two connectors, first and second, as records. */
export const sidesOf = (sync: Record<string, unknown>) => [asRecord(sync.firstConnector), asRecord(sync.secondConnector)];

export const sameKey = (left: unknown, right: string) => String(left ?? '').toUpperCase() === right.toUpperCase();

/** One side of a synchronization: its connector, project and Jira, and when it last synced. */
export function shapeSide(value: unknown) {
  const connector = asRecord(value);
  return defined({
    connectorKey: text(connector.connectorKey),
    projectKey: text(connector.projectKey),
    jiraUrl: text(asRecord(asRecord(connector.connection).application).baseUrl),
    lastSync: isoTime(connector.lastSync),
  });
}

function shapeSideStatus(value: unknown) {
  const side = asRecord(value);
  return defined({
    connectorKey: text(side.connectorKey),
    online: side.online,
    reconnecting: onlyTrue(side.reconnecting),
    startedAt: isoTime(side.startTime),
    incoming: defined({ route: text(side.incomingRouteStatus), processing: text(side.incomingProcessingStatus), details: text(side.incomingDetails) }),
    outgoing: defined({ route: text(side.outgoingRouteStatus), processing: text(side.outgoingProcessingStatus), details: text(side.outgoingDetails) }),
    issueAndMessageErrors: side.issueAndMessageErrors,
    licenseError: text(side.licenseError),
  });
}

/** IntegrationStatus: the synchronization's state and how each side's incoming and outgoing routes are doing. */
export function shapeStatus(value: unknown) {
  const status = asRecord(value);
  if (!Object.keys(status).length) return undefined;
  return defined({
    state: text(status.status),
    sides: [status.firstConnector, status.secondConnector].filter((side) => side).map(shapeSideStatus),
  });
}

const shapeOutgoingType = (value: unknown) => {
  const mapping = asRecord(value);
  return defined({ issueTypeIds: nonEmpty(asArray(mapping.issueTypeIds).map(String)), sentAs: text(mapping.messageValue), enabled: onlyFalse(mapping.enabled) });
};

const shapeIncomingType = (value: unknown) => {
  const mapping = asRecord(value);
  return defined({ receivedAs: text(mapping.messageValue), issueTypeId: text(mapping.issueTypeId), enabled: onlyFalse(mapping.enabled) });
};

/** A field mapping: the Jira field, the name it travels under, and whether it is sent, received, both or ignored. */
const shapeField = (value: unknown) => {
  const field = asRecord(value);
  return defined({
    fieldId: text(field.fieldId),
    messageField: text(field.messageFieldName),
    direction: text(field.fieldSynchMode),
    outgoingChanges: text(field.outgoingChangeMode),
    issueTypeIds: nonEmpty(asArray(field.issueTypeIds).map(String)),
    enabled: onlyFalse(field.enabled),
  });
};

/** A side's settings: which issues it sends, how often, and how issue types and fields are mapped. */
export function shapeConfiguration(value: unknown) {
  const config = asRecord(value);
  const sync = asRecord(config.sync);
  const types = asRecord(config.issueTypeMappings);
  const shaped = defined({
    outgoingJql: nonEmpty(asArray(sync.outgoingJqls).map((query) => text(asRecord(query).jql)).filter(Boolean)),
    incomingJql: text(sync.incomingJql),
    outgoingInterval: text(sync.outgoingInterval),
    incomingInterval: text(sync.incomingInterval),
    automaticConflictResolution: sync.automaticConflictResolution,
    outgoingIssueTypes: nonEmpty(asArray(types.outgoing).map(shapeOutgoingType)),
    incomingIssueTypes: nonEmpty(asArray(types.incoming).map(shapeIncomingType)),
    fields: nonEmpty(asArray(config.fieldMappings).map(shapeField)),
  });
  return Object.keys(shaped).length ? shaped : undefined;
}

/** A synchronization as Backbone's JaxbIntegration gives it, with each side's settings when `withSettings` is set. */
export function shapeSynchronization(value: unknown, withSettings = false) {
  const sync = asRecord(value);
  const side = (connector: Record<string, unknown>) =>
    (withSettings ? { ...shapeSide(connector), settings: shapeConfiguration(connector.configuration) } : shapeSide(connector));
  return defined({
    key: text(sync.integrationKey),
    name: text(sync.summary),
    description: text(sync.description),
    distributed: onlyTrue(sync.distributed),
    sides: sidesOf(sync).map(side),
    status: shapeStatus(sync.status),
    createdBy: text(sync.createdUser),
    created: text(sync.createdDate),
    lastModifiedBy: text(sync.lastModifiedUser),
    lastModified: text(sync.lastModifiedDate),
  });
}

/** A sync information entry: which issue on the other side an issue is paired with, and when they last synced. */
export function shapePair(value: unknown) {
  const pair = asRecord(value);
  return defined({
    issueKey: text(pair.localIssueKey),
    remoteIssueKey: text(pair.remoteIssueKey),
    firstSynced: isoTime(pair.firstSyncDate),
    lastOutgoingChange: isoTime(pair.lastOutgoingChange),
    lastIncomingChange: isoTime(pair.lastIncomingChange),
    incomingChangesIgnored: onlyTrue(pair.incomingChangesIgnored),
  });
}
