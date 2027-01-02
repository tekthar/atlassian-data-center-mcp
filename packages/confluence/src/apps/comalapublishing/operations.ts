import { asRecord } from '../../tools/context.js';
import { contentShown } from '../content-access.js';
import { defined, isoTime, scalar } from '../shape.js';
import { requireSpace, spaceShown } from '../space-access.js';
import { callPublishing, NEEDS_PUBLISHER, PUBLISHING_PATH } from './client.js';
import { copiedProperties, publishingSettings, syncState } from './shape.js';

/*
 * A space's details route says whether it is a draft space, and its settings route, for those who may publish it,
 * which public space it publishes to and how. A page's route gives its side of the link: for a draft page the public
 * space and the published copy, for a published page the draft space and the draft, neither of which the app checks
 * the caller may see, so the tools ask Confluence first and leave out what it doesn't show.
 */
const SPACE_KEY = /^~?[A-Za-z0-9_-]{1,255}$/;
const HIDDEN_LINK = 'The other side of this page\'s link is in a space or page you may not see, so it is left out.';
const NO_LINK = 'Comala Publishing gives no publishing details for this page: its space neither publishes nor is '
  + 'published to, or its draft is in a space you may not see.';

/** Whether Confluence shows the caller a space the app names; a key that isn't one is never shown. */
export const namedSpaceShown = async (spaceKey: string | undefined): Promise<boolean> =>
  spaceKey !== undefined && SPACE_KEY.test(spaceKey) && spaceShown(spaceKey);

/** A draft space's publishing settings as the app answers them, for those who may publish it. */
export const publishSpaceData = async (spaceKey: string) => asRecord(asRecord(await callPublishing(PUBLISHING_PATH, {
  url: '/publish/space/{spaceKey}', path: { spaceKey },
}, `space ${spaceKey}'s publishing settings`)).publishSpaceData);

/** A draft space's publishing settings; the public space only when Confluence shows it. */
async function publicSpaceSettings(spaceKey: string) {
  const answer = await publishSpaceData(spaceKey);
  const publicSpace = scalar(answer.publicSpace)?.toString();
  const shown = await namedSpaceShown(publicSpace);
  return defined({
    publicSpace: shown ? publicSpace : undefined,
    note: publicSpace !== undefined && !shown ? 'It publishes to a space you may not see.' : undefined,
    lastPublished: isoTime(answer.lastSync),
    syncLabel: scalar(answer.syncLabel),
    copiedProperties: copiedProperties(answer.contentPropertiesToCopy),
    settings: publishingSettings(answer.settings),
  });
}

/** Whether a space is a draft space, and, for those who may publish it, where it publishes to and how. */
export async function getSpacePublishing(spaceKey: string) {
  await requireSpace(spaceKey);
  const info = asRecord(await callPublishing(PUBLISHING_PATH, {
    url: '/space/{spaceKey}', path: { spaceKey },
  }, `space ${spaceKey}`));
  if (info.draft !== true) {
    const note = 'This space doesn\'t publish to another space. A public space\'s pages name their draft space.';
    return { spaceKey, draft: false, note };
  }
  const space = { spaceKey, draft: true, watermark: info.watermark === true };
  try {
    return { ...space, ...await publicSpaceSettings(spaceKey) };
  } catch (error) {
    if (asRecord(error).status !== 403) throw error;
    return { ...space, note: `Its publishing settings aren't shown: ${NEEDS_PUBLISHER}` };
  }
}

/** The other side of a page's link, kept only when Confluence shows the caller both the space and the page. */
async function linkShown(spaceKey: unknown, pageId: unknown): Promise<boolean> {
  const space = scalar(spaceKey)?.toString();
  const page = scalar(pageId)?.toString();
  if (space !== undefined && !(await namedSpaceShown(space))) return false;
  return page === undefined || (await contentShown([page])).has(page);
}

async function draftSide(value: unknown) {
  const draft = asRecord(value);
  if (!(await linkShown(draft.publishSpace, draft.publishedPageId))) return { note: HIDDEN_LINK };
  return defined({
    syncState: syncState(draft.syncState), publicSpace: scalar(draft.publishSpace),
    publicSpaceName: scalar(draft.publishSpaceName), publishedPageId: scalar(draft.publishedPageId)?.toString(),
    canPublish: draft.canPublish === true, watermark: draft.watermark === true,
  });
}

async function publishedSide(value: unknown) {
  const published = asRecord(value);
  if (!(await linkShown(published.draftSpace, published.draftPageId))) return { note: HIDDEN_LINK };
  return defined({
    syncState: syncState(published.syncState), draftSpace: scalar(published.draftSpace),
    draftPageId: scalar(published.draftPageId)?.toString(),
  });
}

/** Whether a page is a draft or a published copy, whether the two are in sync, and where the other one is. */
export async function getPagePublishing(pageId: string) {
  const page = (await contentShown([pageId])).get(pageId);
  if (!page) throw new Error(`Page ${pageId} was not found (404), or you may not see it.`);
  const info = asRecord(await callPublishing(PUBLISHING_PATH, {
    url: '/{pageId}', path: { pageId },
  }, `page ${pageId}`));
  const base = defined({ pageId, title: page.title, type: page.type, space: page.space });
  if (info.draftPageInfo) return { ...base, role: 'draft', draft: await draftSide(info.draftPageInfo) };
  if (info.publishedPageInfo) {
    return { ...base, role: 'published', published: await publishedSide(info.publishedPageInfo) };
  }
  return { ...base, role: 'neither', note: NO_LINK };
}
