import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../confluence-client/core/request.js';
import { VIEWTRACKER_CATALOG } from '../../apps/viewtracker/catalog.js';
import { registerViewtrackerReadTools } from '../../apps/viewtracker/read-tools.js';

jest.mock('../../confluence-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
}

const API = '/rest/viewtracker/1.0';
const PAGE = `${API}/report/contents/{contentId}`;
const VIEW_TIME = `${API}/report/view-time/contents/{contentId}/average`;
const SPACE = `${API}/report/space-status/{spaceKey}`;
const CONTENT = '/rest/api/content/{id}';

const failure = (status: number, statusText: string) => Object.assign(new Error(statusText), { status, statusText });

const PAGES: Record<string, unknown> = {
  555: { id: '555', type: 'page', title: 'Install', space: { key: 'DOCS', name: 'Documentation' } },
  556: { id: '556', type: 'blogpost', title: 'Release notes' },
};

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    if (options.url === CONTENT) {
      const page = PAGES[String(options.path?.id)];
      if (!page) throw failure(404, 'Not Found');
      return page;
    }
    if (!(options.url in routes)) throw new Error(`Unexpected request to ${options.url}`);
    const response = routes[options.url];
    if (response instanceof Error) throw response;
    return response;
  });
}

const sentTo = (url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.url === url);
const viewtrackerCalls = () => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.url.startsWith(API));

function setup() {
  const recorder = createRecordingRegistrar();
  registerViewtrackerReadTools(recorder.registrar, { instanceType: 'Confluence Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const pageReports = {
  [`${PAGE}/visits/total`]: { total: 120, firstViewDate: Date.UTC(2026, 2, 1, 9), firstViewDateFormatted: 'Mar 1, 2026', success: true },
  [`${PAGE}/unique-users/total`]: { count: 31, success: true },
  [`${PAGE}/edits/total`]: { count: 7, success: true },
  [`${PAGE}/contributors/total`]: { count: 2, success: true },
  [`${PAGE}/comments/total`]: { total: 4, success: true },
  [`${PAGE}/content-likes`]: { total: 3, success: true },
  [`${PAGE}/watches/total`]: { total: 0, success: true },
  [VIEW_TIME]: { success: true, result: 95 },
};

describe('Viewtracker tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(VIEWTRACKER_CATALOG.tools).sort());
    expect(Object.values(VIEWTRACKER_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(Object.values(VIEWTRACKER_CATALOG.toolsets).every((toolset) => !toolset.default)).toBe(true);
  });

  it('reads a page\'s counts for the period once Confluence shows the page to the caller, without naming viewers', async () => {
    routeRequests(pageReports);

    const result = await setup().callJson('viewtracker_getPageAnalytics', { pageId: '555', startDate: '2026-01-01', endDate: '2026-03-31' });

    expect(sentTo(CONTENT)[0]).toMatchObject({ method: 'GET', path: { id: '555' }, query: { expand: 'space' } });
    expect(viewtrackerCalls()).toHaveLength(8);
    for (const options of viewtrackerCalls()) {
      expect(options).toMatchObject({ method: 'GET', path: { contentId: '555' }, query: { startDate: '2026-01-01', endDate: '2026-03-31' } });
    }
    expect(result.data).toEqual({
      pageId: '555', title: 'Install', type: 'page', space: 'DOCS', period: { from: '2026-01-01', to: '2026-03-31' },
      views: 120, uniqueViewers: 31, edits: 7, contributors: 2, comments: 4, likes: 3, watches: 0,
      firstViewed: '2026-03-01T09:00:00.000Z', averageViewSeconds: 95,
    });
  });

  it('refuses a page the caller may not see before asking Viewtracker', async () => {
    routeRequests(pageReports);

    const result = await setup().callJson('viewtracker_getPageAnalytics', { pageId: '999' });

    expect(result.error).toContain('Page 999 was not found (404), or you may not see it.');
    expect(viewtrackerCalls()).toEqual([]);
  });

  it('lists the counts Viewtracker would not give as unavailable, and fails only when it gives none', async () => {
    routeRequests({
      ...pageReports,
      [VIEW_TIME]: failure(401, 'Unauthorized'),
      [`${PAGE}/watches/total`]: { success: false, error: 'Watches are not tracked' },
    });

    const partial = await setup().callJson('viewtracker_getPageAnalytics', { pageId: '555' });

    expect(viewtrackerCalls()[0].query).toEqual({});
    expect(partial.data).toMatchObject({ period: { from: '90 days ago', to: 'today' }, views: 120, likes: 3 });
    expect(partial.data).not.toHaveProperty('watches');
    expect(partial.data).not.toHaveProperty('averageViewSeconds');
    expect(partial.data.unavailable).toEqual([
      'watches: Viewtracker could not report this: Watches are not tracked',
      expect.stringContaining('averageViewSeconds: Viewtracker refused this (401)'),
    ]);

    routeRequests({});
    const none = await setup().callJson('viewtracker_getPageAnalytics', { pageId: '555' });
    expect(none.error).toContain('Unexpected request');
  });

  it('reads a space\'s current totals and its activity in the period', async () => {
    routeRequests({
      [`${SPACE}/totals/current-status`]: { success: true, result: { pagesAndBlogPostsTotal: 410, attachmentsTotal: 52, attachmentsStorageTotal: 1048576 } },
      [`${SPACE}/totals/activity`]: { success: true, result: {
        activityUserAccountsTotal: 80, activityActiveUserAccountsTotal: 25, activityPagesAndBlogPostsTotal: 410,
        activityActivePagesAndBlogPostsTotal: 61, activityAttachmentsTotal: 9,
      } },
    });

    const result = await setup().callJson('viewtracker_getSpaceStatus', { spaceKey: 'DOCS', startDate: '2026-06-01' });

    expect(sentTo(`${SPACE}/totals/current-status`)[0]).toMatchObject({ method: 'GET', path: { spaceKey: 'DOCS' }, query: {} });
    expect(sentTo(`${SPACE}/totals/activity`)[0]).toMatchObject({ path: { spaceKey: 'DOCS' }, query: { startDate: '2026-06-01' } });
    expect(result.data).toEqual({
      spaceKey: 'DOCS',
      current: { pagesAndBlogPosts: 410, attachments: 52, attachmentStorageBytes: 1048576 },
      activity: {
        period: { from: '2026-06-01', to: 'today' }, userAccounts: 80, activeUserAccounts: 25,
        pagesAndBlogPosts: 410, activePagesAndBlogPosts: 61, attachments: 9,
      },
    });
  });

  it('lists a space\'s busiest pages with titles read as the caller, leaving out and counting those they may not see', async () => {
    routeRequests({
      [`${SPACE}/top-contents-based-on`]: { success: true, start: 0, limit: 10, results: [
        { contentId: 555, total: 12 }, { contentId: 777, total: 9 }, { contentId: 556, total: 4 },
      ] },
    });

    const result = await setup().callJson('viewtracker_getSpaceTopPages', { spaceKey: 'DOCS', metric: 'storageIncrease' });

    expect(sentTo(`${SPACE}/top-contents-based-on`)[0]).toMatchObject({ path: { spaceKey: 'DOCS' }, query: { metric: 'storageIncrease' } });
    expect(sentTo(CONTENT).map((options) => options.path?.id)).toEqual(['555', '777', '556']);
    expect(result.data).toEqual({
      spaceKey: 'DOCS', rankedBy: 'storageIncrease', period: { from: '90 days ago', to: 'today' },
      pages: [
        { pageId: '555', title: 'Install', type: 'page', storageAddedBytes: 12 },
        { pageId: '556', title: 'Release notes', type: 'blogpost', storageAddedBytes: 4 },
      ],
      leftOut: 1, note: '1 page(s) were left out: you may not see them, or they are no longer there.',
    });
  });

  it('ranks the busiest pages by active users by default', async () => {
    routeRequests({ [`${SPACE}/top-contents-based-on`]: { success: true, results: [{ contentId: 555, total: 12 }] } });

    const result = await setup().callJson('viewtracker_getSpaceTopPages', { spaceKey: 'DOCS' });

    expect(sentTo(`${SPACE}/top-contents-based-on`)[0].query).toEqual({ metric: 'activeUsers' });
    expect(result.data.pages).toEqual([{ pageId: '555', title: 'Install', type: 'page', activeUsers: 12 }]);
    expect(result.data).not.toHaveProperty('leftOut');
  });

  it('reads a space\'s timeline, one point per timespan', async () => {
    routeRequests({
      [`${SPACE}/timeline`]: { success: true, results: [
        { formattedDate: '2026-05', unixDate: Date.UTC(2026, 4, 1), amount: 400 },
        { unixDate: Date.UTC(2026, 5, 1), amount: 410 },
      ] },
    });

    const result = await setup().callJson('viewtracker_getSpaceTimeline', { spaceKey: 'DOCS', timespan: 'month', endDate: '2026-06-30' });

    expect(sentTo(`${SPACE}/timeline`)[0]).toMatchObject({ path: { spaceKey: 'DOCS' }, query: { endDate: '2026-06-30', timespan: 'month', metrics: 'contentTotal' } });
    expect(result.data).toEqual({
      spaceKey: 'DOCS', metric: 'contentTotal', timespan: 'month', period: { from: '90 days ago', to: '2026-06-30' },
      points: [{ date: '2026-05', value: 400 }, { date: '2026-06-01T00:00:00.000Z', value: 410 }],
    });
  });

  it('explains an unknown space and a refused space report', async () => {
    routeRequests({ [`${SPACE}/timeline`]: failure(404, 'Not Found'), [`${SPACE}/top-contents-based-on`]: failure(403, 'Forbidden') });

    const unknown = await setup().callJson('viewtracker_getSpaceTimeline', { spaceKey: 'NOPE' });
    const refused = await setup().callJson('viewtracker_getSpaceTopPages', { spaceKey: 'DOCS' });

    expect(unknown.error).toContain('Space NOPE was not found (404)');
    expect(unknown.error).toContain('Viewtracker is installed');
    expect(refused.error).toContain('Viewtracker refused this (403)');
    expect(refused.error).toContain('space\'s analytics administrators');
  });

  it('turns down dates that are not yyyy-MM-dd', async () => {
    await expect(setup().call('viewtracker_getSpaceStatus', { spaceKey: 'DOCS', startDate: '01/06/2026' })).rejects.toThrow('Expected a date');
    expect(mockedRequest).not.toHaveBeenCalled();
  });
});
