import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { PORTFOLIO_ROADMAPS_CATALOG } from '../../apps/portfolioroadmaps/catalog.js';
import { probePortfolioRoadmaps } from '../../apps/portfolioroadmaps/client.js';
import {
  BARS, CONTAINERS, LANES, PRIVATE_DATA, PROBE, PUBLIC_ROW, RELEASES, ROADMAP, ROADMAP_ROUTES, ROADMAP_ROW, ROADMAPS,
  SEARCH, VERSION, apiError, appCalls, calls, lanes, mockedRequest, routeRequests, setup,
} from './portfolioroadmaps-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

describe('Portfolio Roadmaps tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  afterEach(() => {
    expect(appCalls().every((call) => call[1].method === 'GET')).toBe(true);
  });

  it('registers every catalogued tool, all reading, for anyone the app answers', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(PORTFOLIO_ROADMAPS_CATALOG.tools).sort());
    const tools = Object.values(PORTFOLIO_ROADMAPS_CATALOG.tools);
    expect(tools.every((tool) => tool.access === 'read' && tool.anyOfPermissions === undefined)).toBe(true);
    expect(PORTFOLIO_ROADMAPS_CATALOG.toolsets.portfolioroadmaps_roadmaps.default).toBe(false);
  });

  it('probes with a read that changes nothing, and passes on the 404 that says the app is missing', async () => {
    routeRequests({ [PROBE]: { isShow: false } });
    await expect(probePortfolioRoadmaps(1000)).resolves.toEqual({ isShow: false });
    routeRequests({ [PROBE]: apiError(404) });
    await expect(probePortfolioRoadmaps(1000)).rejects.toMatchObject({ status: 404 });
    expect(calls(PROBE)).toHaveLength(2);
  });

  it('lists roadmaps newest first, naming owners and browsable projects and only counting the rest', async () => {
    routeRequests({ [ROADMAPS]: { count: 2, rows: [ROADMAP_ROW, PUBLIC_ROW] } });

    const result = await setup().callJson('portfolioroadmaps_listRoadmaps', {});

    expect(calls(ROADMAPS)[0][1].query).toEqual({ offset: 0, limit: 25, sortOption: 'desc', filterType: 'all' });
    expect(result.data).toEqual({
      total: 2, startAt: 0,
      roadmaps: [{
        id: '7', title: 'Platform 2027', description: 'Ask an email address before changing dates',
        startDate: '2027-01-01', endDate: '2027-12-31', private: true, owner: 'Ana Lima',
        projects: [{ key: 'WEB', name: 'Website' }, { key: 'OPS', name: 'Operations' }], projectsHidden: 1,
        sharedWith: { viewers: 2, editors: 1 }, views: ['features timeline', 'release timeline'],
        created: '2026-11-01T10:00:00Z', updated: '2026-12-01T10:00:00Z',
      }, {
        id: '8', title: 'Ops 2027', private: false, projects: [{ key: 'OPS', name: 'Operations' }],
        views: ['features timeline'],
      }],
    });
    expect(JSON.stringify(result)).not.toMatch(PRIVATE_DATA);
  });

  it('sends its own names for what to show, never a sort of the caller\'s, and keeps the project asked', async () => {
    routeRequests({ [ROADMAPS]: { count: 2, rows: [ROADMAP_ROW, { ...PUBLIC_ROW, projects: '100021' }] } });

    const { data } = await setup().callJson('portfolioroadmaps_listRoadmaps',
      { show: 'sharedWithMe', projectKey: 'web', title: 'platform', startAt: 5, maxResults: 10 });

    expect(calls(ROADMAPS)[0][1].query).toEqual({
      offset: 5, limit: 10, sortOption: 'desc', filterType: 'shared-with-me', projectIds: '10000', keyword: 'platform',
    });
    expect((data as { roadmaps: unknown[] }).roadmaps).toHaveLength(1);
    await setup().callJson('portfolioroadmaps_listRoadmaps', { show: 'mine' });
    expect(calls(ROADMAPS)[1][1].query).toMatchObject({ filterType: 'my-roadmap', sortOption: 'desc' });
  });

  it('asks the app nothing about a project the caller may not browse', async () => {
    routeRequests({ [ROADMAPS]: { count: 0, rows: [] } });

    const { error } = await setup().callJson('portfolioroadmaps_listRoadmaps', { projectKey: 'SEC' });

    expect(error).toContain('SEC');
    expect(appCalls()).toHaveLength(0);
  });

  it('reads a roadmap with the lanes, containers and milestones the caller may see, counting the others', async () => {
    routeRequests(ROADMAP_ROUTES);

    const result = await setup().callJson('portfolioroadmaps_getRoadmap', { roadmapId: 7 });

    expect(calls(ROADMAP)[0][1].path).toEqual({ id: 7 });
    expect(calls(LANES).map((call) => call[1].query.defaultRoadmapView).sort())
      .toEqual(['features_timeline_roadmap', 'release_timeline_roadmap']);
    expect(result.data).toMatchObject({
      id: '7', owner: 'Ana Lima', projectsHidden: 1, lanesHidden: 2, containersHidden: 1,
      featureLanes: [
        { id: '11', title: 'Web', description: 'Customer site', project: { key: 'WEB', name: 'Website' },
          containers: [{ id: '31', title: 'Q1 epics', startDate: '2027-01-01', endDate: '2027-03-31' }] },
        { id: '13', title: 'Cross-team' },
      ],
      releaseLanes: [{ id: '21', title: 'Releases' }],
      milestones: [{ id: '41', title: 'Beta', date: '2027-04-01' }],
    });
    expect(JSON.stringify(result)).not.toMatch(/Security|Audit|solid|#0052cc/);
    expect(JSON.stringify(result)).not.toMatch(PRIVATE_DATA);
  });

  it('answers a roadmap the caller may not see as not found, and reads none of its parts', async () => {
    routeRequests({ ...ROADMAP_ROUTES, [ROADMAP]: apiError(404, { message: 'SECRET-TRACE' }) });

    const result = await setup().callJson('portfolioroadmaps_listRoadmapIssues', { roadmapId: 9 });

    expect(result.error).toContain('Portfolio Roadmaps has no roadmap 9, or you may not see it.');
    expect(JSON.stringify(result)).not.toMatch(PRIVATE_DATA);
    expect(appCalls()).toHaveLength(1);
    routeRequests({ ...ROADMAP_ROUTES, [ROADMAP]: { ...ROADMAP_ROW, id: 8 } });
    expect((await setup().callJson('portfolioroadmaps_getRoadmap', { roadmapId: 7 })).error)
      .toContain('Portfolio Roadmaps has no roadmap 7, or you may not see it.');
  });

  it('names an issue on the timeline only when Jira\'s search finds it, in lane order, counting the rest', async () => {
    routeRequests(ROADMAP_ROUTES);

    const result = await setup().callJson('portfolioroadmaps_listRoadmapIssues', { roadmapId: 7 });

    expect(calls(BARS)[0][1].query).toEqual({ roadmapId: 7 });
    expect(calls(SEARCH)[0][1].body.jql).toBe('id in (20001, 20002, 20003, 20009)');
    expect(result.data).toEqual({
      roadmapId: '7', title: 'Platform 2027', total: 4, startAt: 0, issuesHidden: 1,
      issues: [
        { key: 'WEB-1', summary: 'Login fails', lane: 'Web', container: 'Q1 epics', startDate: '2027-01-05',
          endDate: '2027-01-20', progress: 40 },
        { key: 'WEB-2', summary: 'Checkout is slow', lane: 'Web', startDate: '2027-02-01', endDate: '2027-02-15' },
        { key: 'OPS-3', summary: 'Build agent is full', lane: 'Cross-team' },
      ],
    });
    expect(JSON.stringify(result)).not.toMatch(PRIVATE_DATA);
  });

  it('pages the issues and keeps to a lane the caller may see', async () => {
    routeRequests(ROADMAP_ROUTES);

    const { data } = await setup().callJson('portfolioroadmaps_listRoadmapIssues',
      { roadmapId: 7, laneId: 11, startAt: 1, maxResults: 1 });

    expect(data).toEqual({
      roadmapId: '7', title: 'Platform 2027', total: 2, startAt: 1,
      issues: [
        { key: 'WEB-2', summary: 'Checkout is slow', lane: 'Web', startDate: '2027-02-01', endDate: '2027-02-15' },
      ],
    });
    const hidden = await setup().callJson('portfolioroadmaps_listRoadmapIssues', { roadmapId: 7, laneId: 12 });
    expect(hidden.error).toContain('Roadmap 7 has no lane 12 you may see.');
  });

  it('gives releases with the Jira versions Jira shows the caller, counting hidden versions and lanes', async () => {
    routeRequests(ROADMAP_ROUTES);

    const result = await setup().callJson('portfolioroadmaps_listRoadmapReleases', { roadmapId: 7, maxResults: 5 });

    expect(calls(RELEASES)[0][1].query).toEqual({ roadmapId: 7, offset: 0, limit: 5 });
    expect(calls(VERSION).map((call) => call[1].path.id).sort()).toEqual(['30001', '30002', '30003']);
    expect(result.data).toEqual({
      roadmapId: '7', title: 'Platform 2027', total: 3, startAt: 0, releasesHidden: 1,
      releases: [
        { id: '61', lane: 'Releases', versionsHidden: 1,
          versions: [{ name: '1.0', project: 'WEB', releaseDate: '2027-03-01', released: false, archived: false,
            overdue: false }] },
        { id: '62', lane: 'Releases',
          versions: [{ name: '2.0', project: 'OPS', startDate: '2027-04-01', released: true, archived: false }] },
      ],
    });
    expect(JSON.stringify(result)).not.toMatch(/userReleaseDate|\/rest\/api/);
  });

  it('explains the app\'s refusals and failures without passing on its error body', async () => {
    const body = { message: 'SECRET-TRACE', user: 'ana.lima@example.com' };
    const cases: Array<[number, string]> = [
      [403, 'Portfolio Roadmaps refused this (403): it shows a roadmap to its owner'],
      [401, 'it answers only people who may use Jira Software or Jira Core.'],
      [500, 'Portfolio Roadmaps couldn\'t answer about the issues on roadmap 7 (500).'],
    ];
    for (const [status, message] of cases) {
      routeRequests({ ...ROADMAP_ROUTES, [CONTAINERS]: apiError(status, body), [LANES]: lanes });
      const result = await setup().callJson('portfolioroadmaps_listRoadmapIssues', { roadmapId: 7 });
      expect(result.error).toContain(message);
      expect(JSON.stringify(result)).not.toMatch(PRIVATE_DATA);
    }
    routeRequests({ [ROADMAPS]: apiError(404, body) });
    expect((await setup().callJson('portfolioroadmaps_listRoadmaps', {})).error)
      .toContain('Check that Portfolio Roadmaps, Kanban & Timeline Structure for Jira is installed and enabled.');
    expect(mockedRequest).toHaveBeenCalled();
  });
});
