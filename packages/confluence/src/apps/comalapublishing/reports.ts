import { asArray, asRecord } from '../../tools/context.js';
import { contentShown, titlesShown, type ContentShown } from '../content-access.js';
import { defined, scalar } from '../shape.js';
import { requireSpace } from '../space-access.js';
import { callPublishing, REPORT_PATH } from './client.js';
import { namedSpaceShown, publishSpaceData } from './operations.js';
import { reportChange } from './shape.js';

/*
 * The draft report checks a draft space's pages and blog posts in title order, up to 200 at a time from `index`, found
 * with Confluence's search as the caller, and lists those the next publish would copy or change, stopping once it has
 * `limit`. The public report lists the public space's pages, those the caller may view, that the next publish would
 * delete or that are out of sync. Both need the caller to be allowed to publish the space. They name a page by title
 * and link, not by id, so the tools find each page in its space with Confluence's search as the caller, or by the id a
 * link gives, and count the pages it doesn't find without naming them. Each report is read only once Confluence shows
 * the caller both the draft space and its public space.
 */
const MAX_PAGES = 50;
const LINKED_ID = /[?&]pageId=(\d{1,19})(?:&|$)/;
const BLOG_LINK = /\/\d{4}\/\d{2}\/\d{2}\/[^/]+$/;
const HIDDEN = 'Pages Confluence\'s search doesn\'t find for you are counted, not named: you may not see them, or the '
  + 'search index may not have caught up with them yet.';

export interface ReportRequest {
  spaceKey: string;
  start?: number;
  limit?: number;
}

interface ReportPage {
  title?: string;
  link?: string;
  version?: string | number | boolean;
  changes: unknown[];
}

const reportPages = (value: unknown): ReportPage[] => asArray(asRecord(value).results).map(asRecord).map((page) => ({
  title: scalar(page.pageName)?.toString(), link: scalar(page.pageLink)?.toString(), version: scalar(page.version),
  changes: asArray(page.changes),
}));

const sameText = (one: string | undefined, other: string | undefined) =>
  one !== undefined && other !== undefined && one.toLowerCase() === other.toLowerCase();

/** The content a report entry names: by the id its link gives, or by its title and type in the space. */
function matching(page: ReportPage, id: string | undefined, byId: Map<string, ContentShown>, byTitle: ContentShown[],
  spaceKey: string): ContentShown | undefined {
  if (id !== undefined) {
    const found = byId.get(id);
    return found && sameText(found.space, spaceKey) ? found : undefined;
  }
  const type = page.link === undefined ? undefined : BLOG_LINK.test(page.link) ? 'blogpost' : 'page';
  return byTitle.find((content) =>
    sameText(content.title, page.title) && (type === undefined || content.type === type));
}

/** The report's pages that Confluence shows the caller in the space, each with its id, and how many it doesn't. */
async function shownPages(spaceKey: string, pages: ReportPage[]) {
  const ids = pages.map((page) => LINKED_ID.exec(page.link ?? '')?.[1]);
  const [byId, byTitle] = await Promise.all([
    contentShown(ids.filter((id): id is string => id !== undefined)),
    titlesShown(spaceKey, pages.filter((_, index) => ids[index] === undefined).flatMap((page) => page.title ?? [])),
  ]);
  const shown = pages.flatMap((page, index) => {
    const content = matching(page, ids[index], byId, byTitle, spaceKey);
    if (!content) return [];
    return [defined({
      pageId: content.id, title: content.title, type: content.type === 'page' ? undefined : content.type,
      version: page.version, changes: page.changes.flatMap((change) => reportChange(change) ?? []),
    })];
  });
  const hidden = pages.length - shown.length;
  return { pages: shown, ...defined({ hidden: hidden || undefined, note: hidden ? HIDDEN : undefined }) };
}

/** The public space a draft space publishes to, once Confluence shows the caller both. */
async function shownPublicSpace(spaceKey: string): Promise<string> {
  await requireSpace(spaceKey);
  const publicSpace = scalar((await publishSpaceData(spaceKey)).publicSpace)?.toString();
  if (!publicSpace) throw new Error(`Space ${spaceKey} doesn't publish to a public space.`);
  if (!(await namedSpaceShown(publicSpace))) {
    throw new Error(`Space ${spaceKey} publishes to a space you may not see, so its changes aren't listed.`);
  }
  return publicSpace;
}

/** The draft space's pages the next publish would copy or change, a batch at a time, with what changed and who by. */
export async function listDraftChanges({ spaceKey, start, limit }: ReportRequest, pageSize: number) {
  const publicSpace = await shownPublicSpace(spaceKey);
  const index = start ?? 0;
  const report = asRecord(await callPublishing(REPORT_PATH, {
    url: '/{spaceKey}/draft', path: { spaceKey }, query: { index, limit: Math.min(limit ?? pageSize, MAX_PAGES) },
  }, `space ${spaceKey}'s changes`));
  const nextIndex = scalar(report.nextIndex);
  const total = scalar(report.spaceSize);
  const done = typeof nextIndex !== 'number' || typeof total !== 'number' || nextIndex >= total;
  return {
    spaceKey, publicSpace, start: index, ...defined({ pagesInSpace: total, nextStart: done ? undefined : nextIndex }),
    done, ...await shownPages(spaceKey, reportPages(report)),
  };
}

/** The public space's pages that the next publish would delete or that are out of sync with the draft space. */
export async function listPublicSpaceChanges({ spaceKey, start, limit }: ReportRequest, pageSize: number) {
  const publicSpace = await shownPublicSpace(spaceKey);
  const report = await callPublishing(REPORT_PATH, {
    url: '/{spaceKey}/public', path: { spaceKey },
  }, `space ${spaceKey}'s public space changes`);
  const all = reportPages(report);
  const from = start ?? 0;
  const size = Math.min(limit ?? pageSize, MAX_PAGES);
  const next = from + size < all.length ? from + size : undefined;
  return {
    spaceKey, publicSpace, total: all.length, start: from, ...defined({ nextStart: next }),
    ...await shownPages(publicSpace, all.slice(from, from + size)),
  };
}
