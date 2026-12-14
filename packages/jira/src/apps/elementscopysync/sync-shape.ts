import { asRecord } from '../../tools/context.js';
import type { JiraNames, Names } from './jira-names.js';
import { defined, linkTypes, remoteInstance, switchedOn, text, texts } from './shape.js';

/*
 * A synchronisation keeps linked issues alike: when an issue matching its source JQL changes, it copies the fields of
 * its mapping, and perhaps comments and attachments, to the issues linked to it by its link types that match its
 * target JQL, in this Jira or another. Enum values are the app's own: comment visibility AUTHOR, PUBLIC, PRIVATE or
 * ORIGINAL; comment author ORIGINAL, SYNCHRONISATION or COMMENTSYNCHRO; attachments ALL, ON_ADD or ON_DELETE.
 */

function shapeComments(sync: Record<string, unknown>) {
  if (sync.synchroniseComments !== true) return undefined;
  const only = sync.syncOnlyPublicComments === true ? 'public' : sync.syncOnlyRestrictedComments === true ? 'restricted' : undefined;
  return defined({
    only,
    visibility: text(sync.commentVisibility),
    author: text(sync.commentAuthorMode),
    showsOrigin: sync.displayOrigin === true
      ? defined({ where: text(sync.displayLocation)?.toLowerCase(), label: text(sync.customLabel) }) : undefined,
  });
}

/** A synchronisation, with its field mapping named from `mappings`. */
export function shapeSynchronisation(value: unknown, names: JiraNames, mappings: Names) {
  const sync = asRecord(value);
  const remote = Boolean(remoteInstance(sync.instanceId));
  const mappingId = sync.mappingId ?? undefined;
  return defined({
    id: sync.id ?? undefined,
    name: text(sync.name),
    active: sync.active === true,
    remoteInstance: remoteInstance(sync.instanceId),
    linkTypes: linkTypes(sync.linkTypeSelector, names, remote),
    sourceJql: text(sync.sourceJql),
    targetJql: text(sync.targetJql),
    fieldMapping: mappingId === undefined ? undefined : defined({ id: mappingId, name: mappings.get(String(mappingId)) }),
    syncs: switchedOn({ edits: sync.syncEdition, deletions: sync.syncDeletion, whenIssuesAreLinked: sync.synchronisationOnIssueLink, issueType: sync.synchroniseIssueType }),
    attachments: sync.attachmentSyncMode === 'NONE' ? undefined : text(sync.attachmentSyncMode),
    comments: shapeComments(sync),
    options: switchedOn({ followsLinksInCascade: sync.propagate, reindexes: sync.reindex, restrictedJsdUsers: sync.restrictedJsdUsers }),
    actsAs: sync.syncAuthorActive === true ? text(sync.syncAuthor) : undefined,
    excludedUsers: texts(sync.excludedUsers),
    excludedGroups: texts(sync.excludedGroups),
  });
}
