import { ContentResourceService } from '../../confluence-client/services/ContentResourceService.js';
import { asArray, asRecord } from '../../tools/context.js';
import { defined, isoTime, scalar } from '../shape.js';
import { readReport } from './client.js';
import { describePeriod, periodQuery, type Period } from './period.js';
import type { TimelineMetric, Timespan, TopPageMetric } from './schemas.js';

/*
 * A space's status report, which Viewtracker shows to the groups its administrators chose for space reports and to the
 * space's analytics administrators. It answers counts, and its busiest pages by id; each page's title is read through
 * Confluence's own content API as the caller, and pages they may not see are left out and counted.
 */

const SPACE = '/report/space-status/{spaceKey}';

const subject = (spaceKey: string) => `Space ${spaceKey}`;

/* The key each busiest page's figure is given, by what the pages were ranked on. */
const MEASURES: Record<TopPageMetric, string> = {
  activeUsers: 'activeUsers', attachments: 'attachmentsAdded', storageIncrease: 'storageAddedBytes',
};

/** A space's pages, attachments and storage now, and its activity in the period. */
export async function getSpaceStatus(spaceKey: string, period: Period) {
  const [current, activity] = await Promise.all([
    readReport(`${SPACE}/totals/current-status`, { spaceKey }, {}, subject(spaceKey)),
    readReport(`${SPACE}/totals/activity`, { spaceKey }, periodQuery(period), subject(spaceKey)),
  ]);
  const now = asRecord(current.result);
  const active = asRecord(activity.result);
  return {
    spaceKey,
    current: defined({
      pagesAndBlogPosts: scalar(now.pagesAndBlogPostsTotal), attachments: scalar(now.attachmentsTotal),
      attachmentStorageBytes: scalar(now.attachmentsStorageTotal),
    }),
    activity: defined({
      period: describePeriod(period),
      userAccounts: scalar(active.activityUserAccountsTotal), activeUserAccounts: scalar(active.activityActiveUserAccountsTotal),
      pagesAndBlogPosts: scalar(active.activityPagesAndBlogPostsTotal),
      activePagesAndBlogPosts: scalar(active.activityActivePagesAndBlogPostsTotal), attachments: scalar(active.activityAttachmentsTotal),
    }),
  };
}

/** A busiest page with its title, or nothing when the caller may not see it or it is gone. */
async function visiblePage(entry: Record<string, unknown>, measure: string) {
  const pageId = scalar(entry.contentId);
  if (pageId === undefined) return undefined;
  try {
    const page = asRecord(await ContentResourceService.getContentById(String(pageId)));
    return defined({ pageId: String(pageId), title: scalar(page.title), type: scalar(page.type), [measure]: scalar(entry.total) });
  } catch (error) {
    if (asRecord(error).status === 404) return undefined;
    throw error;
  }
}

/** A space's ten busiest pages in the period, ranked on `metric`. */
export async function getSpaceTopPages(spaceKey: string, metric: TopPageMetric, period: Period) {
  const report = await readReport(`${SPACE}/top-contents-based-on`, { spaceKey }, { ...periodQuery(period), metric }, subject(spaceKey));
  const entries = asArray(report.results).map(asRecord);
  const pages = (await Promise.all(entries.map((entry) => visiblePage(entry, MEASURES[metric]))))
    .filter((page): page is NonNullable<typeof page> => page !== undefined);
  const leftOut = entries.length - pages.length;
  return defined({
    spaceKey, rankedBy: metric, period: describePeriod(period), pages,
    leftOut: leftOut || undefined,
    note: leftOut ? `${leftOut} page(s) were left out: you may not see them, or they are no longer there.` : undefined,
  });
}

/** How a space's pages, active users, attachments or storage changed over the period, one point per timespan. */
export async function getSpaceTimeline(spaceKey: string, metric: TimelineMetric, timespan: Timespan, period: Period) {
  const query = { ...periodQuery(period), timespan, metrics: metric };
  const report = await readReport(`${SPACE}/timeline`, { spaceKey }, query, subject(spaceKey));
  const points = asArray(report.results).map(asRecord)
    .map((point) => defined({ date: scalar(point.formattedDate) ?? isoTime(point.unixDate), value: scalar(point.amount) }));
  return { spaceKey, metric, timespan, period: describePeriod(period), points };
}
