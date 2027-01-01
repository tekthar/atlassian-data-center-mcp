import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { registerVersionsHierarchyReadTools } from '../../apps/versionshierarchy/read-tools.js';

/*
 * Shared by the Versions Hierarchy tests, which mock request.js themselves. Routes are answered by `METHOD url`, with
 * URLs before their {placeholders} are filled; an Error answer is thrown and a function is called with the request.
 * The caller may browse WEB (10000), not OPS (10001), whose administrators Jira still shows it to. Jira shows versions
 * 20001 to 20003 and 20005 to 20008, 20006 of OPS, and answers 404 for 20004, which they may not see, and 20009, which
 * is gone.
 */
export interface RequestOptions {
  method: string; url: string; path?: Record<string, unknown>; query?: Record<string, unknown>;
}

export const mockedRequest = request as jest.Mock;
export const BASE = '/net.brokenbuild.versions-hierarchy/1.0';
export const PROBE = `GET ${BASE}/license`;
export const ITEMS = `GET ${BASE}/versions-hierarchy/10000`;
export const FOLDERS = `GET ${BASE}/folder/10000`;
export const VERSION = 'GET /api/2/version/{id}';
export const PERMISSIONS = 'GET /api/2/mypermissions';
export const PRIVATE_DATA = /@|SECRET-TRACE|Secret plan|Under secret|Other project folder|3\.0-beta/;

export const apiError = (status: number, body?: unknown) =>
  Object.assign(new Error(String(status)), { status, statusText: 'Error', body });

const PROJECTS = [
  { id: '10000', key: 'WEB', name: 'Web', browse: true }, { id: '10001', key: 'OPS', name: 'Ops', browse: false },
];
const projectBy = (value: unknown) =>
  PROJECTS.find((found) => found.id === String(value) || found.key === String(value).toUpperCase());

const version = (id: string, name: string, extra: Record<string, unknown> = {}) => ({
  id, name, projectId: 10000, archived: false, released: false,
  self: `https://jira.example.com/rest/api/2/version/${id}`, ...extra,
});
const VERSIONS: Record<string, Record<string, unknown>> = {
  20001: version('20001', '2.0', { description: 'Ask ana.lima@example.com', releaseDate: '2027-03-01' }),
  20002: version('20002', '2.0.1', { released: true, startDate: '2027-01-04', releaseDate: '2027-01-29' }),
  20003: version('20003', '2.0.2', { archived: true }),
  20005: version('20005', '3.0-beta'),
  20006: version('20006', 'Ops 1.0', { projectId: 10001 }),
  20007: version('20007', '3.0-beta'),
  20008: version('20008', '2.1', { releaseDate: '2027-06-30T00:00:00.000+0000' }),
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
const jiraVersion = (options: RequestOptions) => {
  const found = VERSIONS[String(options.path?.id)];
  if (!found) throw apiError(404);
  return found;
};

const item = (id: number, refTypeId: number, refId: number, parentId: number | null, sequence: number) =>
  ({ id, refId, refTypeId, parentId, sequence, projectId: 10000 });

/**
 * WEB's tree as the app's list gives it: 2.0 with 2.0.1 and 2.0.2 under it; the folder Mobile releases with OPS's
 * version and a version that is gone; a version the caller may not see, with a folder and a version under it; another
 * project's folder with a version under it; a version whose parent is gone; two items in a loop; and a broken row.
 */
export const ITEM_ROWS = [
  item(1, 1, 20001, null, 0), item(2, 1, 20002, 1, 1), item(3, 1, 20003, 1, 0), item(4, 2, 501, null, 1),
  item(5, 1, 20006, 4, 0), item(6, 1, 20004, null, 2), item(7, 2, 502, 6, 0), item(8, 1, 20005, 7, 0),
  item(9, 1, 20009, 4, 1), item(10, 2, 599, null, 3), item(11, 1, 20007, 10, 0), item(12, 1, 20008, 99, 4),
  item(13, 1, 20001, 14, 0), item(14, 2, 501, 13, 0), { id: 'x', refTypeId: 1 },
];
export const FOLDER_ROWS = [
  { id: 501, name: 'Mobile releases', description: 'Owner ana.lima@example.com', projectId: 10000 },
  { id: 502, name: 'Under secret', description: 'Secret plan', projectId: 10000 },
  { id: 503, name: 'Unplaced', projectId: 10000 },
  { id: 599, name: 'Other project folder', projectId: 10001 },
];

export function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const all: Record<string, unknown> = {
      [PERMISSIONS]: permissions, 'GET /api/2/project/{projectIdOrKey}': project, [VERSION]: jiraVersion,
      [ITEMS]: ITEM_ROWS, [FOLDERS]: FOLDER_ROWS, ...routes,
    };
    const route = all[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

export const calls = (route: string) =>
  mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);
export const askedVersions = () => calls(VERSION).map((call) => String(call[1].path.id));
export const appCalls = () => mockedRequest.mock.calls.filter((call) => String(call[1].url).startsWith(BASE));

export function setup(): ReturnType<typeof createRecordingRegistrar> {
  const recorder = createRecordingRegistrar();
  registerVersionsHierarchyReadTools(recorder.registrar, {
    instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}
