import { asArray, asRecord } from '../../tools/context.js';
import { defined, isoTime, nonEmpty, scalar } from '../shape.js';

/*
 * Comala Publishing answers Jackson beans. A space's settings are its `PublishingSpaceConfiguration`, one boolean per
 * option, named here as the app's settings page names them. A change report names a page by title and link, with each
 * change typed; page changes also say who made the last one and when, by username, display name and profile picture,
 * of which only the display name is kept.
 */
type JsonRecord = Record<string, unknown>;

const SETTINGS: Record<string, string> = {
  copyPagesOpt: 'Copy pages',
  copyBlogPostsOpt: 'Copy blog posts',
  ignoreTopLevelOpt: 'Ignore top-level pages',
  copyLabelsOpt: 'Copy labels',
  replaceLabelsExactlyOpt: 'Replace labels exactly',
  deleteTargetPagesOpt: 'Delete public space content that is not in the draft space',
  overrideContentOpt: 'Override content (do not keep page history)',
  replaceModDateWithPubDateOption: 'Use the publishing date as the modification date',
  copyPropertiesOpt: 'Copy content properties',
  ignoreSyncLabelOpt: 'Ignore the sync label',
  includeChildPagesOpt: 'Include child pages of pages with the sync label',
  copyBlogIgnoreSyncLabelOpt: 'Copy blog posts without the sync label',
  removeSourceSyncLabelOpt: 'Delete the sync label in the draft space after publishing',
  onlySyncPagesWithNoSyncLabelOpt: 'Only publish pages without the sync label',
  ignoreManifestOpt: 'Ignore the manifest',
  copyScaffoldDataOpt: 'Copy Scaffolding data',
  copyVersionUpdateCommentsOpt: 'Copy version comments',
  copyWorkflowsFinalStateVersionOpt: 'Use the Comala Document Management final state version',
  draftWatermarkOpt: 'Draft watermark',
  displayStatusLozengeOpt: 'Display the publishing status lozenge',
  copyPageRestrictionsOpt: 'Copy page restrictions',
  singlePagePublishingOpt: 'Single page publishing',
};

const PAGE_CHANGES: Record<string, string> = {
  ADD: 'new, never published',
  UPDATE: 'content changed',
  PROPS_UPDATE: 'content properties changed',
  LABELS_UPDATE: 'labels changed',
  RESTRICTIONS_UPDATE: 'restrictions changed',
  DELETE: 'to be deleted',
  OUT_OF_SYNC: 'out of sync with the draft space',
  AWP_UNPUBLISHABLE: 'no Comala Document Management final state version to publish',
  RESTORATION_UPDATE: 'deleted in the public space, to be restored',
};

const ATTACHMENT_CHANGES: Record<string, string> = {
  ADD: 'added', UPDATE: 'changed', LABELS_UPDATE: 'labels changed', DELETE: 'deleted',
};

const SYNC_STATES: Record<string, string> = {
  synchronised: 'in sync', unsynchronised: 'out of sync', new: 'never published',
};

const MAX_PROPERTIES = 50;

/** Whether a draft and its published copy match, in words; a state the app adds later is given as it comes. */
export const syncState = (value: unknown): string | undefined => {
  const state = scalar(value)?.toString();
  return state === undefined ? undefined : SYNC_STATES[state] ?? state;
};

/** The options a space's publishing settings switch on and off, by the names the app's settings page gives them. */
export function publishingSettings(value: unknown) {
  const settings = asRecord(value);
  const known = Object.keys(SETTINGS).filter((key) => typeof settings[key] === 'boolean');
  return nonEmpty({
    on: known.filter((key) => settings[key] === true).map((key) => SETTINGS[key]),
    off: known.filter((key) => settings[key] === false).map((key) => SETTINGS[key]),
  });
}

/** The content property keys a space copies, at most 50. */
export const copiedProperties = (value: unknown): string[] =>
  asArray(value).map(scalar).filter((key): key is string => typeof key === 'string' && key !== '')
    .slice(0, MAX_PROPERTIES);

/** The change a report entry names, in words; the type id Jackson may also write as `type` is not a change. */
function changeOf(change: JsonRecord, attachment: boolean): string | undefined {
  const type = scalar(change.type)?.toString();
  if (type === undefined) return undefined;
  const words = (attachment ? ATTACHMENT_CHANGES : PAGE_CHANGES)[type];
  if (words) return words;
  return type.startsWith('publishingReport') ? undefined : type;
}

/** One change a report gives for a page or one of its attachments, with who made it by display name only. */
export function reportChange(value: unknown) {
  const change = asRecord(value);
  const attachment = typeof change.attachmentName === 'string';
  return nonEmpty({
    attachment: attachment ? change.attachmentName : undefined,
    attachmentVersion: attachment ? scalar(change.attachmentVersion) : undefined,
    change: changeOf(change, attachment),
    by: scalar(change.displayName),
    at: isoTime(change.date),
  });
}
