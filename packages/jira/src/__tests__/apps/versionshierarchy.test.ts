import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { VERSIONS_HIERARCHY_CATALOG } from '../../apps/versionshierarchy/catalog.js';
import { probeVersionsHierarchy } from '../../apps/versionshierarchy/client.js';
import {
  FOLDERS, ITEMS, PRIVATE_DATA, PROBE, VERSION, apiError, appCalls, askedVersions, calls, mockedRequest,
  routeRequests, setup,
} from './versionshierarchy-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const V20001 = { type: 'version', name: '2.0', versionId: '20001', description: 'Ask an email address',
  releaseDate: '2027-03-01', released: false, archived: false };
const V20002 = { type: 'version', name: '2.0.1', versionId: '20002', startDate: '2027-01-04',
  releaseDate: '2027-01-29', released: true, archived: false };
const V20003 = { type: 'version', name: '2.0.2', versionId: '20003', released: false, archived: true };
const V20006 = { type: 'version', name: 'Ops 1.0', versionId: '20006', released: false, archived: false,
  projectId: '10001' };
const MOBILE = { type: 'folder', name: 'Mobile releases', folderId: '501', description: 'Owner an email address' };

describe('Versions Hierarchy tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  afterEach(() => {
    expect(mockedRequest.mock.calls.every((call) => call[1].method === 'GET')).toBe(true);
  });

  it('registers every catalogued tool, all reading, for anyone who may browse the project', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(VERSIONS_HIERARCHY_CATALOG.tools).sort());
    const tools = Object.values(VERSIONS_HIERARCHY_CATALOG.tools);
    expect(tools.every((tool) => tool.access === 'read' && tool.anyOfPermissions === undefined)).toBe(true);
    expect(VERSIONS_HIERARCHY_CATALOG.toolsets.versionshierarchy_tree.default).toBe(false);
  });

  it('probes with a read that changes nothing, and passes on the 404 that says the app is missing', async () => {
    routeRequests({ [PROBE]: { active: true } });
    await expect(probeVersionsHierarchy(1000)).resolves.toEqual({ active: true });
    routeRequests({ [PROBE]: apiError(404) });
    await expect(probeVersionsHierarchy(1000)).rejects.toMatchObject({ status: 404 });
    expect(calls(PROBE)).toHaveLength(2);
  });

  it('reads a project\'s tree with each version as Jira gives it, counting what it can\'t show', async () => {
    routeRequests({});

    const result = await setup().callJson('versionshierarchy_getTree', { projectKey: 'web' });

    expect(result.data).toEqual({
      project: 'WEB',
      items: [
        { ...V20001, items: [V20003, V20002] },
        { ...MOBILE, items: [V20006] },
        { type: 'version', name: '2.1', versionId: '20008', releaseDate: '2027-06-30', released: false,
          archived: false },
      ],
      versions: 5, folders: 1, versionsHidden: 2, foldersNotFound: 1, itemsUnderHidden: 3,
    });
    expect(askedVersions().sort()).toEqual(['20001', '20002', '20003', '20004', '20006', '20008', '20009']);
    expect(calls(ITEMS).map((call) => call[1].query)).toEqual([{ view: 'list' }]);
    expect(calls(FOLDERS)).toHaveLength(1);
    expect(appCalls()).toHaveLength(2);
    expect(JSON.stringify(result)).not.toMatch(PRIVATE_DATA);
  });

  it('reads the branch under a version, with the path above it', async () => {
    routeRequests({});
    const recorder = setup();

    const top = await recorder.callJson('versionshierarchy_getTree', { projectKey: 'WEB', versionId: '20001' });
    expect(top.data).toEqual({ project: 'WEB', version: { ...V20001, items: [V20003, V20002] }, versions: 3,
      folders: 0 });

    const inFolder = await recorder.callJson('versionshierarchy_getTree', { projectKey: 'WEB', versionId: '20006' });
    expect(inFolder.data).toEqual({
      project: 'WEB', path: [{ type: 'folder', name: 'Mobile releases', folderId: '501' }], version: V20006,
      versions: 1, folders: 0,
    });
    expect(JSON.stringify([top, inFolder])).not.toMatch(PRIVATE_DATA);
  });

  it('gives no branch of a version it can\'t show, or under one it can\'t', async () => {
    routeRequests({});
    const recorder = setup();

    const hidden = await recorder.callJson('versionshierarchy_getTree', { projectKey: 'WEB', versionId: '20004' });
    expect(JSON.stringify(hidden)).toContain('Version 20004 isn\'t in the version tree of project WEB, or Jira '
      + 'doesn\'t show it to you.');
    const absent = await recorder.callJson('versionshierarchy_getTree', { projectKey: 'WEB', versionId: '20099' });
    expect(JSON.stringify(absent)).toContain('Version 20099 isn\'t in the version tree of project WEB');
    const below = await recorder.callJson('versionshierarchy_getTree', { projectKey: 'WEB', versionId: '20005' });
    expect(JSON.stringify(below)).toContain('Version 20005 is under a version or folder of project WEB\'s version '
      + 'tree that can\'t be shown to you');

    expect([hidden, absent, below].every((result) => result.error !== undefined)).toBe(true);
    expect(JSON.stringify([hidden, absent, below])).not.toMatch(PRIVATE_DATA);
    expect(askedVersions()).not.toContain('20099');
  });

  it('reads the versions nearest the top first, up to 200, and counts the rest', async () => {
    const rows = Array.from({ length: 205 }, (_, index) => ({
      id: index + 1, refId: 40000 + index, refTypeId: 1, parentId: null, sequence: index,
    }));
    const shown = (options: { path?: Record<string, unknown> }) =>
      ({ id: String(options.path?.id), name: `v${String(options.path?.id)}`, projectId: 10000 });
    routeRequests({ [ITEMS]: rows, [FOLDERS]: [], [VERSION]: shown });

    const result = await setup().callJson('versionshierarchy_getTree', { projectKey: 'WEB' });

    expect(result.data).toMatchObject({ versions: 200, folders: 0, versionsNotChecked: 5 });
    expect(askedVersions()).toHaveLength(200);
    expect(askedVersions()).not.toContain('40200');
  });

  it('lists a project\'s folders, leaving out another project\'s', async () => {
    routeRequests({});

    const result = await setup().callJson('versionshierarchy_listFolders', { projectKey: 'WEB' });

    expect(result.data).toEqual({
      project: 'WEB',
      folders: [
        { name: 'Mobile releases', folderId: '501', description: 'Owner an email address' },
        { name: 'Under secret', folderId: '502', description: 'Secret plan' },
        { name: 'Unplaced', folderId: '503' },
      ],
    });
    expect(appCalls().map((call) => `GET ${call[1].url}`)).toEqual([FOLDERS]);
    expect(JSON.stringify(result)).not.toContain('@');
    expect(JSON.stringify(result)).not.toContain('Other project folder');
  });

  it('answers a project the caller may not browse as not found, without asking the app', async () => {
    routeRequests({});
    const recorder = setup();

    const ops = await recorder.callJson('versionshierarchy_getTree', { projectKey: 'OPS' });
    const unknown = await recorder.callJson('versionshierarchy_listFolders', { projectKey: 'NOPE' });

    expect(JSON.stringify(ops)).toContain('Project OPS was not found, or you may not browse it.');
    expect(JSON.stringify(unknown)).toContain('Project NOPE was not found, or you may not browse it.');
    expect(appCalls()).toHaveLength(0);
  });

  it('checks the project key and version id before asking', async () => {
    routeRequests({});
    const recorder = setup();
    await expect(recorder.callJson('versionshierarchy_getTree', { projectKey: 'WEB/../1' })).rejects.toThrow();
    await expect(recorder.callJson('versionshierarchy_listFolders', { projectKey: '1WEB' })).rejects.toThrow();
    await expect(recorder.callJson('versionshierarchy_getTree', { projectKey: 'WEB', versionId: '2 OR 1=1' }))
      .rejects.toThrow();
    await expect(recorder.callJson('versionshierarchy_getTree', { projectKey: 'WEB', versionId: '20001/items' }))
      .rejects.toThrow();
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('turns the app\'s failures into plain messages, never its own message', async () => {
    const recorder = setup();
    routeRequests({ [ITEMS]: apiError(500, 'java.lang.NullPointerException: SECRET-TRACE') });
    const failed = await recorder.callJson('versionshierarchy_getTree', { projectKey: 'WEB' });
    expect(JSON.stringify(failed))
      .toContain('Versions Hierarchy couldn\'t give the version tree of project WEB (500).');
    expect(JSON.stringify(failed)).not.toMatch(PRIVATE_DATA);

    routeRequests({ [FOLDERS]: apiError(401, { message: 'SECRET-TRACE' }) });
    const refused = await recorder.callJson('versionshierarchy_listFolders', { projectKey: 'WEB' });
    expect(JSON.stringify(refused)).toContain('check the personal access token');
    expect(JSON.stringify(refused)).not.toMatch(PRIVATE_DATA);

    routeRequests({ [FOLDERS]: apiError(404) });
    const missing = await recorder.callJson('versionshierarchy_listFolders', { projectKey: 'WEB' });
    expect(JSON.stringify(missing)).toContain('Check that Versions Hierarchy is installed and enabled.');
  });
});
