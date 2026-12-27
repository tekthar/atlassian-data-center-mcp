import { ContentResourceService } from '../../confluence-client/services/ContentResourceService.js';
import { asRecord } from '../../tools/context.js';
import { defined, isoTime, scalar } from '../shape.js';
import { readReport } from './client.js';
import { describePeriod, periodQuery, type Period } from './period.js';

/*
 * A page's analytics are counts only; who viewed it is left to Viewtracker's own pages. The page is first read through
 * Confluence's own content API as the caller, which answers 404 for a page they may not see, so such a page is
 * refused before Viewtracker is asked. Each count is read on its own, so one Viewtracker can't give, such as the view
 * time when time tracking is off or unlicensed, is listed as unavailable instead of failing the rest.
 */

const PAGE = '/report/contents/{contentId}';

const COUNTS: Record<string, string> = {
  views: `${PAGE}/visits/total`,
  uniqueViewers: `${PAGE}/unique-users/total`,
  edits: `${PAGE}/edits/total`,
  contributors: `${PAGE}/contributors/total`,
  comments: `${PAGE}/comments/total`,
  likes: `${PAGE}/content-likes`,
  watches: `${PAGE}/watches/total`,
};

const READS: [string, string][] = [...Object.entries(COUNTS), ['averageViewSeconds', '/report/view-time/contents/{contentId}/average']];

async function readPage(pageId: string): Promise<Record<string, unknown>> {
  try {
    return asRecord(await ContentResourceService.getContentById(pageId, 'space'));
  } catch (error) {
    if (asRecord(error).status === 404) throw new Error(`Page ${pageId} was not found (404), or you may not see it.`);
    throw error;
  }
}

const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Every report Viewtracker answered, by name, and why the others are missing; fails only when none answered. */
async function readReports(pageId: string, period: Period) {
  const settled = await Promise.allSettled(
    READS.map(([, url]) => readReport(url, { contentId: pageId }, periodQuery(period), `Page ${pageId}`)),
  );
  const reports: Record<string, Record<string, unknown>> = {};
  const unavailable: string[] = [];
  settled.forEach((outcome, index) => {
    const name = READS[index][0];
    if (outcome.status === 'fulfilled') reports[name] = outcome.value;
    else unavailable.push(`${name}: ${reason(outcome.reason)}`);
  });
  if (!Object.keys(reports).length) throw (settled[0] as PromiseRejectedResult).reason;
  return { reports, unavailable };
}

const count = (report: Record<string, unknown> | undefined) => scalar(report?.count ?? report?.total);

/** How often a page was viewed, by how many people, and how often it was edited, commented on, liked and watched. */
export async function getPageAnalytics(pageId: string, period: Period) {
  const page = await readPage(pageId);
  const { reports, unavailable } = await readReports(pageId, period);
  const counts = Object.fromEntries(Object.keys(COUNTS).map((name) => [name, count(reports[name])]));
  return defined({
    pageId: scalar(page.id) ?? pageId, title: scalar(page.title), type: scalar(page.type),
    space: scalar(asRecord(page.space).key), period: describePeriod(period), ...counts,
    firstViewed: isoTime(reports.views?.firstViewDate), averageViewSeconds: scalar(reports.averageViewSeconds?.result),
    unavailable,
  });
}
