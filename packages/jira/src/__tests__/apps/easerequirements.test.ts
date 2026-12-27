import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { EASE_REQUIREMENTS_CATALOG } from '../../apps/easerequirements/catalog.js';
import { probeEaseRequirements } from '../../apps/easerequirements/client.js';
import {
  CHILDREN, JIRA_ROUTES, MY_PERMISSIONS, PATHS, PROJECTS, SEARCH, TREE, VERSION, apiError, calls, mockedRequest,
  routeRequests, setup,
} from './easerequirements-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

/*
 * REQ's tree files REQ-1 and, in a subfolder, REQ-2 under Sign-in, and LIB-7 from another project under Shared. It
 * also holds SEC-4, which Jira doesn't show the caller, and an issue the app emptied because they may not browse it.
 */
const treeIssue = (id: number, key: string, issueType: string, position: number) => ({
  id: id + 100, issueId: id, key, summary: `${key} summary`, issueType, position,
  url: `https://jira.example.com/browse/${key}`, icon_url: 'https://jira.example.com/images/icon.png',
  assignee: 'jdoe', reporter: 'jdoe',
});
const RESET = {
  id: 69, name: 'Reset', name_display: '1.1 Reset', parent: 56, position: 2, folders: [],
  issues: [treeIssue(20002, 'REQ-2', 'Requirement', 1)],
};
const SIGN_IN = {
  id: 56, name: 'Sign-in', name_display: '1 Sign-in', description: '<p>All <b>sign-in</b> needs</p>', parent: -1,
  position: 1, folders: [RESET],
  issues: [treeIssue(20001, 'REQ-1', 'Requirement', 1), treeIssue(40004, 'SEC-4', 'Requirement', 3),
    { id: 141, issueId: 0, position: 4 }],
};
const SHARED = {
  id: 67, name: 'Shared', name_display: '2 Shared', parent: -1, position: 2, folders: [],
  issues: [treeIssue(30007, 'LIB-7', 'Rule', 1)],
};
const ROOT = { id: -1, name: 'Requirements', description: 'The project', folders: [SIGN_IN, SHARED], issues: [] };
const tree = (options: { path?: Record<string, unknown> }) => (options.path?.id === '56' ? SIGN_IN : ROOT);

const ROUTES = { ...JIRA_ROUTES, [TREE]: tree };

describe('easeRequirements tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(EASE_REQUIREMENTS_CATALOG.tools).sort());
    expect(Object.values(EASE_REQUIREMENTS_CATALOG.tools).every((tool) => tool.access === 'read')).toBe(true);
    expect(EASE_REQUIREMENTS_CATALOG.toolsets.easereq_requirements.default).toBe(false);
  });

  it('detects the app by its version, which reads none of its tables', async () => {
    routeRequests({ [VERSION]: { version: '5.6.1-1950-jira11' } });
    await expect(probeEaseRequirements(1000)).resolves.toEqual({ version: '5.6.1-1950-jira11' });

    routeRequests({ [VERSION]: apiError(404) });
    await expect(probeEaseRequirements(1000)).rejects.toMatchObject({ status: 404 });
  });

  it('reads a project\'s tree depth first, naming only issues Jira shows the caller, counting the others', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('easereq_getTree', { projectKey: 'req' });

    expect(data).toEqual({
      projectKey: 'REQ', total: 8, startAt: 0, issuesHidden: 2,
      nodes: [
        { folderId: '56', folder: 'Sign-in', description: 'All sign-in needs' },
        { issueKey: 'REQ-1', summary: 'Sign in', issueType: 'Requirement', path: 'Sign-in' },
        { folderId: '69', folder: 'Reset', path: 'Sign-in' },
        { issueKey: 'REQ-2', summary: 'Password reset', issueType: 'Requirement', path: 'Sign-in / Reset' },
        { folderId: '67', folder: 'Shared' },
        { issueKey: 'LIB-7', summary: 'Shared auth rule', issueType: 'Rule', path: 'Shared' },
      ],
    });
    expect(calls(MY_PERMISSIONS)[0][1].query).toMatchObject({ projectKey: 'REQ' });
    expect(calls(TREE)[0][1]).toMatchObject({ path: { prjKey: 'REQ', id: '-1' }, query: { folderOnly: '0', n: '0' } });
    expect(calls(SEARCH)[0][1].body).toMatchObject({ jql: 'id in (20001, 20002, 40004, 30007)' });
    expect(JSON.stringify(data)).not.toMatch(/SEC-4|40004|jdoe|example\.com|icon/);
  });

  it('reads one folder\'s part of the tree, numbered, folders only, a page at a time', async () => {
    routeRequests(ROUTES);

    const { data } = await setup().callJson('easereq_getTree', {
      projectKey: 'REQ', folderId: '56', foldersOnly: true, numbered: true, startAt: 0, maxResults: 1,
    });

    expect(data).toEqual({
      projectKey: 'REQ', folderId: '56', folder: '1 Sign-in', total: 1, startAt: 0,
      nodes: [{ folderId: '69', folder: '1.1 Reset' }],
    });
    expect(calls(TREE)[0][1]).toMatchObject({ path: { prjKey: 'REQ', id: '56' }, query: { folderOnly: '1', n: '1' } });
    expect(calls(SEARCH)).toHaveLength(0);
  });

  it('asks the app nothing about a project the caller may not browse, or an issue Jira hides', async () => {
    routeRequests(ROUTES);

    expect((await setup().callJson('easereq_getTree', { projectKey: 'ADM' })).error)
      .toContain('Project ADM was not found, or you may not browse it.');
    expect((await setup().callJson('easereq_getTree', { projectKey: 'SEC' })).error)
      .toContain('Project SEC was not found, or you may not browse it.');
    expect((await setup().callJson('easereq_listChildRequirements', { projectKey: 'REQ', issueKey: 'SEC-4' })).error)
      .toContain('Jira found no issue SEC-4, or you may not browse it.');
    expect((await setup().callJson('easereq_getRequirementPaths', { issueKey: 'SEC-4' })).error)
      .toContain('Jira found no issue SEC-4, or you may not browse it.');
    expect(calls(TREE)).toHaveLength(0);
    expect(calls(CHILDREN)).toHaveLength(0);
    expect(calls(PATHS)).toHaveLength(0);
  });

  it('refuses a folder id or project key that isn\'t one before asking anyone', async () => {
    routeRequests(ROUTES);

    await expect(setup().callJson('easereq_getTree', { projectKey: 'REQ', folderId: '../56' }))
      .rejects.toThrow(/A folder id such as 56/);
    await expect(setup().callJson('easereq_getTree', { projectKey: 'REQ/../ADM' }))
      .rejects.toThrow(/A Jira project key such as REQ/);
    await expect(setup().callJson('easereq_getRequirementPaths', { issueKey: 'REQ-1) OR (project = SEC' }))
      .rejects.toThrow(/A Jira issue key such as REQ-12/);
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('lists child requirements at every level, with the requirement each sits below', async () => {
    routeRequests({
      ...ROUTES,
      [CHILDREN]: {
        childReqs: [
          { issueId: 20002, key: 'REQ-2', issueType: 'Requirement', position: 1, url: 'https://jira.example.com/x',
            childReqs: { childReqs: [{ issueId: 40004, key: 'SEC-4', summary: 'Secret' },
              { issueId: 20003, key: 'REQ-3', issueType: 'Requirement' }] } },
          { issueId: 30007, key: 'LIB-7', issueType: 'Rule', position: 2 },
        ],
      },
    });

    const { data } = await setup().callJson('easereq_listChildRequirements', { projectKey: 'REQ', issueKey: 'req-1' });

    expect(data).toEqual({
      projectKey: 'REQ', issueKey: 'REQ-1', summary: 'Sign in', issuesHidden: 1,
      childRequirements: [
        { issueKey: 'REQ-2', summary: 'Password reset', issueType: 'Requirement', parent: 'REQ-1' },
        { issueKey: 'REQ-3', summary: 'Session timeout', issueType: 'Requirement', parent: 'REQ-2' },
        { issueKey: 'LIB-7', summary: 'Shared auth rule', issueType: 'Rule', parent: 'REQ-1' },
      ],
    });
    expect(calls(CHILDREN)[0][1].path).toEqual({ prjKey: 'REQ', parentKey: 'REQ-1' });
    expect(JSON.stringify(data)).not.toMatch(/SEC-4|Secret|example\.com/);
  });

  it('reads child requirements in the documented `childReq` form too', async () => {
    routeRequests({
      ...ROUTES, [CHILDREN]: { childReq: [{ issueId: 20003, key: 'REQ-3', issueType: 'Requirement' }] },
    });

    const { data } = await setup().callJson('easereq_listChildRequirements', { projectKey: 'REQ', issueKey: 'REQ-1' });

    expect(data).toMatchObject({ childRequirements: [{ issueKey: 'REQ-3', parent: 'REQ-1' }] });
  });

  it('finds where an issue sits in the trees, naming only projects the caller may browse', async () => {
    routeRequests({
      ...ROUTES,
      [PATHS]: [{
        issueKey: 'REQ-2',
        paths: [{ prjKey: 'REQ', path: ['/Sign-in/Reset'] }, { prjKey: 'ADM', path: ['/Admin only'] },
          { projectKey: 'LIB', path: '/Shared' }],
      }],
    });

    const { data } = await setup().callJson('easereq_getRequirementPaths', { issueKey: 'REQ-2' });

    expect(data).toEqual({
      issueKey: 'REQ-2', summary: 'Password reset', treesHidden: 1,
      trees: [{ projectKey: 'REQ', paths: ['/Sign-in/Reset'] }, { projectKey: 'LIB', paths: ['/Shared'] }],
    });
    expect(calls(PATHS)[0][1].path).toEqual({ jql: 'id = 20002' });
    expect(JSON.stringify(data)).not.toMatch(/ADM|Admin only/);
  });

  it('lists the projects the app is on for that the caller may browse, a page at a time', async () => {
    routeRequests({
      ...ROUTES,
      [PROJECTS]: [
        { prjID: 10000, prjKey: 'REQ', prjName: 'Requirements', prjIcon: 'https://jira.example.com/icon' },
        { prjID: 10001, prjKey: 'ADM', prjName: 'Administration' },
        { prjID: 10002, prjKey: 'LIB', prjName: 'Library' },
      ],
    });

    expect((await setup().callJson('easereq_listProjects', {})).data).toEqual({
      total: 3, startAt: 0, projectsHidden: 1,
      projects: [
        { projectKey: 'REQ', name: 'Requirements', id: '10000' },
        { projectKey: 'LIB', name: 'Library', id: '10002' },
      ],
    });
    expect((await setup().callJson('easereq_listProjects', { startAt: 1, maxResults: 1 })).data).toEqual({
      total: 3, startAt: 1, projects: [], projectsHidden: 1, nextStartAt: 2,
    });
  });
});
