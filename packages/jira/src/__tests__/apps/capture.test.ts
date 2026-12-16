import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { CAPTURE_CATALOG } from '../../apps/capture/catalog.js';
import { probeCapture } from '../../apps/capture/client.js';
import { registerCaptureReadTools } from '../../apps/capture/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
}

const BASE = '/bonfire/1.0';
const DETAILS = `GET ${BASE}/plugin/details`;
const FILTERED = `GET ${BASE}/sessions/filtered`;
const SESSION = `GET ${BASE}/sessions/7`;
const PROJECT = 'GET /api/2/project/{projectIdOrKey}';
const MY_PERMISSIONS = 'GET /api/2/mypermissions';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

const calls = (route: string) => mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);
const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

/** Jira finds QA and MOB for the caller, and answers 404 for any other, as it does for a project they can't browse. */
const projects = (options: RequestOptions) => {
  const key = String(options.path?.projectIdOrKey);
  const known: Record<string, unknown> = { QA: { id: '10000', key: 'QA' }, MOB: { id: '10001', key: 'MOB' } };
  if (!known[key]) throw apiError(404);
  return known[key];
};

/*
 * Jira gives the caller Browse projects in QA and MOB. In ADM they administer the project without Browse projects, and
 * Jira answers 404 for a project key it doesn't know.
 */
const permissions = (options: RequestOptions) => {
  const key = String(options.query?.projectKey);
  if (!['QA', 'MOB', 'ADM'].includes(key)) throw apiError(404);
  return { permissions: {
    BROWSE_PROJECTS: { key: 'BROWSE_PROJECTS', havePermission: key !== 'ADM' },
    ADMINISTER_PROJECTS: { key: 'ADMINISTER_PROJECTS', havePermission: key === 'ADM' },
  } };
};

function setup() {
  const recorder = createRecordingRegistrar();
  registerCaptureReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const BEAN = {
  id: 7, name: 'Checkout on mobile', status: 'STARTED', prettyStatus: 'Started', user: 'jsmith', userDisplayName: 'Jane Smith',
  url: 'https://jira.example.com/secure/SessionNavigator.jspa#/session/7', shared: true, isActive: false,
  userAvatarSrc: 'https://jira.example.com/avatar?u=jsmith', userLargeAvatarSrc: 'https://jira.example.com/avatar?u=jsmith&s=48',
  projectId: '10000', projectKey: 'QA', projectName: 'Quality', permissions: { canEdit: true, canDelete: true },
};

const NOTE = (id: number, text: string) => ({
  id, sessionId: 7, projectId: 10000, createdDate: '16/Dec/26', createdTime: '10:15 AM', author: 'bwong',
  authorDisplayName: 'Ben Wong', noteData: `<p>${text} <b>fails</b></p>`, rawNoteData: `${text} *fails*`,
  resolutionState: 'INITIAL', tags: [{ id: 1, name: 'Issue' }], userIconUrl: 'https://jira.example.com/avatar?u=bwong', canEdit: false,
});

const FULL = {
  ...BEAN,
  noteCount: 3, issuesRaisedCount: 1, participantCount: 1, defaultTemplateId: '4',
  additionalInfo: '<p>Use the <i>staging</i> build</p>', rawAdditionalInfo: 'Use the _staging_ build',
  relatedIssues: [{ self: 'https://jira.example.com/rest/api/2/issue/1', id: '1', key: 'QA-1', summary: 'Checkout', issueIconUrl: '/icon.png' }],
  issuesRaised: [{ self: 'https://jira.example.com/rest/api/2/issue/2', id: '2', key: 'QA-2', parentKey: 'QA-1', summary: 'Pay button', issueIconUrl: '/icon.png' }],
  participants: [{ user: 'bwong', userDisplayName: 'Ben Wong', timeJoined: '16/Dec/26 10:00 AM', timeLeft: '', hasLeft: false }],
  sessionNotes: [NOTE(1, 'Card form'), NOTE(2, 'Wallet'), NOTE(3, 'Coupon')],
  estimatedTimeSpent: '1h 30m',
};

describe('Capture for Jira tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(CAPTURE_CATALOG.tools).sort());
    expect(Object.values(CAPTURE_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(CAPTURE_CATALOG.toolsets.capture_sessions.default).toBe(false);
  });

  it('detects the app by reading its version', async () => {
    routeRequests({ [DETAILS]: { version: '11.0.0', buildNumber: '1100245' } });
    await expect(probeCapture(1000)).resolves.toEqual({ version: '11.0.0', buildNumber: '1100245' });

    routeRequests({ [DETAILS]: apiError(404) });
    await expect(probeCapture(1000)).rejects.toMatchObject({ status: 404 });
    expect(mockedRequest.mock.calls.every((call) => call[1].method === 'GET')).toBe(true);
  });

  it('finds sessions with the app\'s permission-checked search, by name only and without avatars', async () => {
    routeRequests({ [FILTERED]: { sessions: [BEAN], hasAny: true, hasMore: false, nextStart: 1, totalFilteredCount: 1 } });

    const { data } = await setup().callJson('capture_findSessions', {});

    expect(data).toEqual({
      total: 1,
      startAt: 0,
      sessions: [{
        id: 7, name: 'Checkout on mobile', status: 'STARTED', project: 'QA', projectName: 'Quality',
        assignee: { name: 'jsmith', displayName: 'Jane Smith' }, shared: true, url: BEAN.url,
      }],
    });
    expect(calls(FILTERED)[0][1].query).toEqual({
      projectFilter: [], sortField: 'created', sortOrder: 'DESC', startAt: 0, size: 25,
      userFilter: undefined, statusFilter: undefined, searchTerm: undefined,
    });
    expect(JSON.stringify(data)).not.toMatch(/avatar|permissions|canDelete/);
  });

  it('passes the filters on, with the projects\' ids from Jira, and carries on from the app\'s next page', async () => {
    routeRequests({ [PROJECT]: projects, [FILTERED]: { sessions: [BEAN], hasMore: true, nextStart: 60, totalFilteredCount: 80 } });

    const { data } = await setup().callJson('capture_findSessions', {
      projectKeys: ['qa', 'MOB'], assignees: ['jsmith'], statuses: ['INCOMPLETE'], search: 'Checkout',
      sortBy: 'name', order: 'asc', startAt: 10, maxResults: 50,
    });

    expect(calls(FILTERED)[0][1].query).toEqual({
      projectFilter: ['10000', '10001'], userFilter: ['jsmith'], statusFilter: ['INCOMPLETE'], searchTerm: 'Checkout',
      sortField: 'sessionname', sortOrder: 'ASC', startAt: 10, size: 50,
    });
    expect(data).toMatchObject({ total: 80, startAt: 10, nextStartAt: 60 });
  });

  it('asks the app nothing for a project Jira doesn\'t find for the caller', async () => {
    routeRequests({ [PROJECT]: projects, [FILTERED]: { sessions: [] } });

    const result = await setup().callJson('capture_findSessions', { projectKeys: ['SEC'] });

    expect(result.error).toContain('Project SEC was not found, or you may not browse it.');
    expect(calls(FILTERED)).toHaveLength(0);
  });

  it('reads a session once Jira finds its project, with notes as text and people by name only', async () => {
    routeRequests({ [SESSION]: FULL, [MY_PERMISSIONS]: permissions });

    const { data } = await setup().callJson('capture_getSession', { sessionId: 7, maxNotes: 2 });

    expect(data).toEqual({
      id: 7, name: 'Checkout on mobile', status: 'STARTED', project: 'QA', projectName: 'Quality',
      assignee: { name: 'jsmith', displayName: 'Jane Smith' }, shared: true, url: BEAN.url,
      additionalInfo: 'Use the staging build',
      timeSpent: '1h 30m',
      relatedIssues: [{ key: 'QA-1', summary: 'Checkout' }],
      issuesRaised: [{ key: 'QA-2', summary: 'Pay button', parent: 'QA-1' }],
      participants: [{ name: 'bwong', displayName: 'Ben Wong', joined: '16/Dec/26 10:00 AM' }],
      noteCount: 3,
      notesStartAt: 0,
      notes: [
        { id: 1, author: { name: 'bwong', displayName: 'Ben Wong' }, created: '16/Dec/26 10:15 AM', text: 'Card form fails', resolution: 'INITIAL', tags: ['Issue'] },
        { id: 2, author: { name: 'bwong', displayName: 'Ben Wong' }, created: '16/Dec/26 10:15 AM', text: 'Wallet fails', resolution: 'INITIAL', tags: ['Issue'] },
      ],
      nextNotesStartAt: 2,
    });
    expect(calls(MY_PERMISSIONS)[0][1].query).toEqual(expect.objectContaining({ projectKey: 'QA' }));
    expect(JSON.stringify(data)).not.toMatch(/avatar|permissions|userIconUrl|canEdit|issueIconUrl|defaultTemplateId/);
  });

  it('reads the next page of notes, falling back to what was typed when nothing was rendered', async () => {
    const typedOnly = { ...NOTE(3, 'Coupon'), noteData: '' };
    routeRequests({ [SESSION]: { ...FULL, sessionNotes: [NOTE(1, 'Card form'), NOTE(2, 'Wallet'), typedOnly] }, [MY_PERMISSIONS]: permissions });

    const { data } = await setup().callJson('capture_getSession', { sessionId: 7, notesStartAt: 2 });

    expect(data.notes).toEqual([expect.objectContaining({ id: 3, text: 'Coupon *fails*' })]);
    expect(data.nextNotesStartAt).toBeUndefined();
  });

  it('shows nothing of a session in a project Jira doesn\'t find for the caller', async () => {
    routeRequests({ [SESSION]: { ...FULL, projectKey: 'SEC', projectName: 'Secret' }, [MY_PERMISSIONS]: permissions });

    const result = await setup().callJson('capture_getSession', { sessionId: 7 });

    expect(result.error).toContain('Test session 7 was not found, or you may not browse its project.');
    expect(JSON.stringify(result)).not.toMatch(/Secret|Card form|Checkout/);
  });

  it('shows nothing of a session in a project the caller administers but may not browse', async () => {
    routeRequests({ [SESSION]: { ...FULL, projectKey: 'ADM', projectName: 'Admin only' }, [MY_PERMISSIONS]: permissions });

    const result = await setup().callJson('capture_getSession', { sessionId: 7 });

    expect(result.error).toContain('Test session 7 was not found, or you may not browse its project.');
    expect(JSON.stringify(result)).not.toMatch(/Admin only|Card form|Checkout/);
  });

  it('shows nothing of a session without a project', async () => {
    routeRequests({ [SESSION]: { ...FULL, projectKey: undefined }, [MY_PERMISSIONS]: permissions });

    expect((await setup().callJson('capture_getSession', { sessionId: 7 })).error).toContain('Test session 7 was not found');
    expect(calls(MY_PERMISSIONS)).toHaveLength(0);
  });

  it('explains a session the app doesn\'t have, a missing app and a refusal', async () => {
    routeRequests({ [SESSION]: apiError(400) });
    expect((await setup().callJson('capture_getSession', { sessionId: 7 })).error).toContain('Test session 7 was not found');

    routeRequests({ [SESSION]: apiError(404) });
    expect((await setup().callJson('capture_getSession', { sessionId: 7 })).error).toContain('Check that Capture for Jira is installed');

    routeRequests({ [FILTERED]: apiError(403) });
    expect((await setup().callJson('capture_findSessions', {})).error).toContain('Capture for Jira refused this (403); its licence may not be valid.');
  });

  it('calls nothing but GET', async () => {
    routeRequests({ [SESSION]: FULL, [MY_PERMISSIONS]: permissions, [PROJECT]: projects, [FILTERED]: { sessions: [] } });

    await setup().callJson('capture_getSession', { sessionId: 7 });
    await setup().callJson('capture_findSessions', { projectKeys: ['QA'] });

    expect(mockedRequest.mock.calls.every((call) => call[1].method === 'GET')).toBe(true);
  });
});
