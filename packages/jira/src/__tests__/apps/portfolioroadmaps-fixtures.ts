import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { registerPortfolioRoadmapsReadTools } from '../../apps/portfolioroadmaps/read-tools.js';

/*
 * Shared by the Portfolio Roadmaps tests, which mock request.js themselves. Routes are answered by `METHOD url`, with
 * URLs before their {placeholders} are filled; an Error answer is thrown and a function is called with the request.
 * Jira lets the caller browse WEB (10000) and OPS (10002), not SEC (10001); its search finds issues 20001 (WEB-1),
 * 20002 (WEB-2) and 20003 (OPS-3), never 20009; it shows versions 30001 and 30002, not 30003 of SEC; and it names user
 * JIRAUSER10100 Ana Lima and no one else. User keys, group names, mail addresses and field mappings appear only in the
 * plugin's answers, never in the tools'.
 */
export interface RequestOptions {
  method: string; url: string; path?: Record<string, unknown>; query?: Record<string, unknown>;
  body?: Record<string, unknown>;
}

export const mockedRequest = request as jest.Mock;
export const BASE = '/routemap/1.0';
export const PROBE = `GET ${BASE}/roadmap/is-show-leave-review-modal`;
export const ROADMAPS = `GET ${BASE}/roadmap`;
export const ROADMAP = `GET ${BASE}/roadmap/{id}`;
export const LANES = `GET ${BASE}/lanes`;
export const MILESTONES = `GET ${BASE}/milestone`;
export const CONTAINERS = `GET ${BASE}/containers`;
export const BARS = `GET ${BASE}/bar`;
export const RELEASES = `GET ${BASE}/releases/releases`;
export const SEARCH = 'POST /api/2/search';
export const VERSION = 'GET /api/2/version/{id}';
export const PRIVATE_DATA = /@|JIRAUSER|jira-developers|customfield_|no-restriction|SECRET-TRACE/;

export const apiError = (status: number, body?: unknown) =>
  Object.assign(new Error(String(status)), { status, statusText: 'Error', body });

const PROJECTS = [
  { id: '10000', key: 'WEB', name: 'Website', browse: true },
  { id: '10001', key: 'SEC', name: 'Security', browse: false },
  { id: '10002', key: 'OPS', name: 'Operations', browse: true },
];
const projectBy = (ref: unknown) => PROJECTS.find((project) => [project.key, project.id].includes(String(ref)));
const ISSUES: Record<string, { key: string; summary: string }> = {
  20001: { key: 'WEB-1', summary: 'Login fails' }, 20002: { key: 'WEB-2', summary: 'Checkout is slow' },
  20003: { key: 'OPS-3', summary: 'Build agent is full' },
};
const VERSIONS: Record<string, Record<string, unknown>> = {
  30001: { id: '30001', name: '1.0', projectId: 10000, releaseDate: '2027-03-01', released: false, archived: false,
    overdue: false, self: 'https://jira.example.com/rest/api/2/version/30001', userReleaseDate: '01/Mar/27' },
  30002: { id: '30002', name: '2.0', projectId: 10002, startDate: '2027-04-01', released: true, archived: false },
};

const permissions = (options: RequestOptions) => {
  const found = projectBy(options.query?.projectKey ?? options.query?.projectId);
  if (!found) throw apiError(404);
  return { permissions: { BROWSE_PROJECTS: { key: 'BROWSE_PROJECTS', havePermission: found.browse } } };
};
const project = (options: RequestOptions) => {
  const found = projectBy(options.path?.projectIdOrKey);
  if (!found) throw apiError(404);
  return { id: found.id, key: found.key, name: found.name };
};
const search = (options: RequestOptions) => {
  const wanted = String(options.body?.jql).match(/\d+/g) ?? [];
  const issues = wanted.filter((id) => ISSUES[id])
    .map((id) => ({ id, key: ISSUES[id].key, fields: { summary: ISSUES[id].summary } }));
  return { issues, total: issues.length };
};
const user = (options: RequestOptions) => {
  if (options.query?.key === 'JIRAUSER10100') return { key: 'JIRAUSER10100', displayName: 'Ana Lima' };
  throw apiError(404);
};
const version = (options: RequestOptions) => {
  const found = VERSIONS[String(options.path?.id)];
  if (!found) throw apiError(404);
  return found;
};

/** Jira's own routes, answered as for the caller described above. */
export const JIRA_ROUTES: Record<string, unknown> = {
  'GET /api/2/mypermissions': permissions, 'GET /api/2/project/{projectIdOrKey}': project, [SEARCH]: search,
  'GET /api/2/user': user, [VERSION]: version,
};

export function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const all: Record<string, unknown> = { ...JIRA_ROUTES, ...routes };
    const route = all[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

export const calls = (route: string) =>
  mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);
export const appCalls = () => mockedRequest.mock.calls.filter((call) => String(call[1].url).startsWith(BASE));

export function setup(): ReturnType<typeof createRecordingRegistrar> {
  const recorder = createRecordingRegistrar();
  registerPortfolioRoadmapsReadTools(recorder.registrar, {
    instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}

/** A private roadmap covering WEB, SEC and OPS, owned by Ana Lima, shared with a person and a group to view. */
export const ROADMAP_ROW = {
  id: 7, title: 'Platform 2027', description: '<p>Ask <b>ana.lima@example.com</b> before changing dates</p>',
  startDate: '2027-01-01', endDate: '2027-12-31', owner: 'JIRAUSER10100', projects: '10000,10001,10002',
  adminRole: 'JIRAUSER10101', members: 'JIRAUSER10102,jira-developers', isPrivate: true,
  startDateMapping: 'customfield_10015', endDateMapping: 'duedate', progressMapping: 'customfield_10016',
  activeFeature: true, activeRelease: true, activeKanbanRelease: false, activeKanbanSprint: null, isolated: false,
  createdAt: '2026-11-01T10:00:00Z', updatedAt: '2026-12-01T10:00:00Z', editorPermissions: 'no-restriction',
};
/** A public roadmap covering OPS, owned by someone Jira doesn't name to the caller. */
export const PUBLIC_ROW = {
  id: 8, title: 'Ops 2027', description: '', projects: '10002', owner: 'JIRAUSER10103', isPrivate: false,
  members: '', adminRole: '', activeFeature: true,
};

const lane = (id: number, title: string, projectId: string | null, view: string) =>
  ({ id, title, projectId, roadmapId: 7, rank: String(id), owner: 'JIRAUSER10100', defaultRoadmapView: view });
export const FEATURE_LANES = [
  { ...lane(11, 'Web', '10000', 'features_timeline_roadmap'), description: 'Customer site' },
  lane(12, 'Security', '10001', 'features_timeline_roadmap'),
  lane(13, 'Cross-team', null, 'features_timeline_roadmap'),
];
export const RELEASE_LANES = [
  lane(21, 'Releases', null, 'release_timeline_roadmap'),
  lane(22, 'Security releases', '10001', 'release_timeline_roadmap'),
];
export const lanes = (options: RequestOptions) =>
  (options.query?.defaultRoadmapView === 'features_timeline_roadmap' ? FEATURE_LANES : RELEASE_LANES);
export const CONTAINERS_ANSWER = {
  count: 0,
  rows: [
    { id: 31, laneId: 11, title: 'Q1 epics', startDate: '2027-01-01', endDate: '2027-03-31', owner: 'JIRAUSER10100' },
    { id: 32, laneId: 12, title: 'Audit', startDate: '2027-02-01', endDate: '2027-02-28', owner: 'JIRAUSER10100' },
  ],
};
export const MILESTONES_ANSWER = [
  { id: 41, title: 'Beta', date: '2027-04-01', roadmapId: 7, owner: 'JIRAUSER10100', milestoneLineType: 'solid' },
];
const bar = (id: number, laneId: number, issueId: string, rank: string, extra: Record<string, unknown> = {}) =>
  ({ id, laneId, issueId, rank, owner: 'JIRAUSER10100', color: '#0052cc', isolated: false, ...extra });
export const BARS_ANSWER = [
  bar(53, 12, '20009', 'a', { containerId: 32, projectId: '10001' }), bar(52, 13, '20003', 'b', { projectId: '10002' }),
  bar(54, 11, '20002', 'b', { startDate: '2027-02-01', endDate: '2027-02-15' }),
  bar(51, 11, '20001', 'a', { containerId: 31, startDate: '2027-01-05', endDate: '2027-01-20', progress: 40 }),
];
const release = (id: number, laneId: number, versions: Array<[number, number]>) => ({
  id, laneId, color: '#36b37e', owner: 'JIRAUSER10100', name: null, startDate: null,
  releaseVersions: versions
    .map(([projectId, versionId], index) => ({ id: index + 1, releaseId: id, projectId, versionId })),
});
export const RELEASES_ANSWER = {
  count: 3,
  rows: [
    release(61, 21, [[10000, 30001], [10001, 30003]]), release(62, 21, [[10002, 30002]]),
    release(63, 22, [[10001, 30003]]),
  ],
};

/** Every app route a roadmap's tools read, answered as above. */
export const ROADMAP_ROUTES: Record<string, unknown> = {
  [ROADMAP]: ROADMAP_ROW, [LANES]: lanes, [MILESTONES]: MILESTONES_ANSWER, [CONTAINERS]: CONTAINERS_ANSWER,
  [BARS]: BARS_ANSWER, [RELEASES]: RELEASES_ANSWER,
};
