import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { EASY_AGILE_ROADMAPS_CATALOG } from '../../apps/easyagileroadmaps/catalog.js';
import { probeEasyAgileRoadmaps } from '../../apps/easyagileroadmaps/client.js';
import {
  BOARD, BOARD_CONFIGURATION, BOARD_PROPERTY, ISSUE_PROPERTY, ISSUES, ISSUES_ANSWER, PRIVATE_DATA, PROBE, SEARCH,
  VERSION, apiError, appCalls, boardProperties, calls, mockedRequest, routeRequests, setup,
} from './easyagileroadmaps-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

describe('Easy Agile Roadmaps tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  afterEach(() => {
    expect(mockedRequest.mock.calls.every((call) => call[1].method === 'GET' || `POST ${call[1].url}` === SEARCH))
      .toBe(true);
  });

  it('registers every catalogued tool, all reading, for anyone the app answers', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(EASY_AGILE_ROADMAPS_CATALOG.tools).sort());
    const tools = Object.values(EASY_AGILE_ROADMAPS_CATALOG.tools);
    expect(tools.every((tool) => tool.access === 'read' && tool.anyOfPermissions === undefined)).toBe(true);
    expect(EASY_AGILE_ROADMAPS_CATALOG.toolsets.easyagileroadmaps_roadmaps.default).toBe(false);
  });

  it('probes with a read that changes nothing, and passes on the 404 that says the app is missing', async () => {
    routeRequests({ [PROBE]: { startDateFieldId: 'customfield_10015', dueDateFieldId: 'duedate' } });
    await expect(probeEasyAgileRoadmaps(1000)).resolves.toMatchObject({ dueDateFieldId: 'duedate' });
    routeRequests({ [PROBE]: apiError(404) });
    await expect(probeEasyAgileRoadmaps(1000)).rejects.toMatchObject({ status: 404 });
    expect(calls(PROBE)).toHaveLength(2);
  });

  it('reads a board\'s roadmap: its themes, its date markers, and the version markers Jira shows', async () => {
    routeRequests({});

    const result = await setup().callJson('easyagileroadmaps_getRoadmap', { boardId: 12 });

    expect(result.data).toEqual({
      boardId: '12', board: 'Web team', themes: ['Issues without themes', 'Checkout', 'Mail to an email address'],
      dateMarkers: [
        { title: 'Code freeze', startDate: '2027-02-01', endDate: '2027-02-15' },
        { title: 'Launch', startDate: '1999-04-01' },
      ],
      versionMarkers: [{ name: '1.0', releaseDate: '2027-03-01', released: false, archived: false }],
      versionMarkersHidden: 1,
    });
    expect(calls(BOARD_PROPERTY).map((call) => [call[1].path.boardId, call[1].path.propertyKey]).sort())
      .toEqual([['12', 'EA-themes'], ['12', 'ear-markers']]);
    expect(calls(VERSION).map((call) => call[1].path.id).sort()).toEqual(['30001', '30003']);
    expect(JSON.stringify(result)).not.toMatch(PRIVATE_DATA);
    expect(appCalls()).toHaveLength(0);
  });

  it('reads the themes and markers an older roadmap kept together, spelled out', async () => {
    routeRequests({
      [BOARD_PROPERTY]: boardProperties({ 14: { 'ear-themes': {
        dataVersion: 1, version: 0, themes: [{ id: 'theme-1', name: 'My Theme', version: 0 }],
        markers: [
          { id: 'm-1', type: 'ARBITRARY_MARKER_TYPE', startDate: '2027-05-01', endDate: '2027-05-03', title: 'Offsite',
            color: '#0052cc' },
          { id: 'm-2', type: 'VERSION_MARKER_TYPE', versionId: 30001 },
        ],
      } } }),
    });

    const result = await setup().callJson('easyagileroadmaps_getRoadmap', { boardId: 14 });

    expect(result.data).toEqual({
      boardId: '14', board: 'Ops team', themes: ['My Theme'],
      dateMarkers: [{ title: 'Offsite', startDate: '2027-05-01', endDate: '2027-05-03' }],
      versionMarkers: [{ name: '1.0', releaseDate: '2027-03-01', released: false, archived: false }],
    });
  });

  it('answers a board Jira Software doesn\'t show as not found, and reads nothing of it', async () => {
    routeRequests({});

    const result = await setup().callJson('easyagileroadmaps_getRoadmap', { boardId: 13 });

    expect(result.error).toContain('Jira Software found no board 13, or you may not see it.');
    expect(calls(BOARD_PROPERTY)).toHaveLength(0);
  });

  it('lists the issues scheduled on a board with their bars there, counting the hidden ones', async () => {
    routeRequests({ [ISSUES]: ISSUES_ANSWER });

    const result = await setup().callJson('easyagileroadmaps_listScheduledIssues', { boardId: 12 });

    expect(calls(ISSUES)[0][1].query).toEqual({
      jql: 'filter = 10400 AND issue.property[EA-schedules].tags is not empty', properties: 'ear-schedules',
      startAt: 0, maxResults: 50,
    });
    expect(result.data).toEqual({
      boardId: '12', board: 'Web team', total: 4, startAt: 0,
      issues: [
        { key: 'WEB-1', summary: 'Login fails', bars: [{ start: '2027-01-04', end: '2027-01-29', theme: 'Checkout' }] },
        { key: 'WEB-2', summary: 'Checkout is slow', bars: [{ start: '2027-02-01', theme: 'Issues without themes' }] },
      ],
      issuesHidden: 1, issuesOnOtherBoardsOnly: 1,
    });
    expect(String(calls(SEARCH)[0][1].body.jql)).toBe('id in (20001, 20002, 20009, 20003)');
    expect(JSON.stringify(result)).not.toMatch(PRIVATE_DATA);
  });

  it('pages the scheduled issues as asked, and finds a bar\'s theme by its row', async () => {
    routeRequests({ [ISSUES]: { startAt: 50, maxResults: 10, total: 51, issues: [ISSUES_ANSWER.issues[3]] } });

    const result = await setup().callJson('easyagileroadmaps_listScheduledIssues',
      { boardId: 14, startAt: 50, maxResults: 10 });

    expect(calls(ISSUES)[0][1].query).toMatchObject({ jql: expect.stringContaining('filter = 10401 '), startAt: 50,
      maxResults: 10 });
    expect(result.data).toEqual({
      boardId: '14', board: 'Ops team', total: 51, startAt: 50,
      issues: [{ key: 'OPS-3', summary: 'Build agent is full', bars: [{ start: '2027-01-10', end: '2027-01-20' }] }],
    });
  });

  it('refuses a page beyond its limits before asking anything', async () => {
    routeRequests({});

    await expect(setup().call('easyagileroadmaps_listScheduledIssues', { boardId: 12, maxResults: 101 })).rejects
      .toThrow();
    await expect(setup().call('easyagileroadmaps_listScheduledIssues', { boardId: 0 })).rejects.toThrow();
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('gives an issue\'s bars on the boards Jira Software shows, counting the others', async () => {
    routeRequests({ [ISSUE_PROPERTY]: { key: 'ear-schedules', value: ISSUES_ANSWER.issues[0].properties['ear-schedules'] } });

    const result = await setup().callJson('easyagileroadmaps_getIssueSchedule', { issueKey: 'web-1' });

    expect(result.data).toEqual({
      issueKey: 'WEB-1', summary: 'Login fails',
      bars: [{ boardId: '12', board: 'Web team', start: '2027-01-04', end: '2027-01-29', theme: 'Checkout' }],
      boardsHidden: 1,
    });
    expect(calls(ISSUE_PROPERTY)[0][1].path).toEqual({ issueIdOrKey: 'WEB-1', propertyKey: 'ear-schedules' });
    expect(calls(BOARD).map((call) => call[1].path.boardId).sort()).toEqual([12, 13]);
    expect(appCalls()).toHaveLength(0);
  });

  it('answers an issue with no bars plainly, and one the caller may not browse as not found', async () => {
    routeRequests({ [ISSUE_PROPERTY]: apiError(404) });
    expect((await setup().callJson('easyagileroadmaps_getIssueSchedule', { issueKey: 'WEB-2' })).data)
      .toEqual({ issueKey: 'WEB-2', summary: 'Checkout is slow' });

    const hidden = await setup().callJson('easyagileroadmaps_getIssueSchedule', { issueKey: 'SEC-9' });
    expect(hidden.error).toContain('Jira found no issue SEC-9, or you may not browse it.');
    expect(calls(ISSUE_PROPERTY)).toHaveLength(1);
  });

  it('refuses a malformed issue key before asking anything', async () => {
    routeRequests({});

    await expect(setup().call('easyagileroadmaps_getIssueSchedule', { issueKey: 'WEB-1 OR project = SEC' })).rejects
      .toThrow();
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it.each([
    [401, 'answers only signed-in users'], [400, 'Jira refused the board\'s search'], [404, 'is installed and enabled'],
    [500, '(500)'],
  ])('explains a %s from the app without its error body', async (status, message) => {
    routeRequests({ [ISSUES]: apiError(status as number, { message: 'SECRET-TRACE at com.arijea' }) });

    const result = await setup().callJson('easyagileroadmaps_listScheduledIssues', { boardId: 12 });

    expect(result.error).toContain(message);
    expect(JSON.stringify(result)).not.toMatch(PRIVATE_DATA);
  });

  it('asks Jira Software for the board\'s filter as the caller', async () => {
    routeRequests({ [ISSUES]: { startAt: 0, maxResults: 50, total: 0, issues: [] } });

    await setup().callJson('easyagileroadmaps_listScheduledIssues', { boardId: 12 });

    expect(calls(BOARD_CONFIGURATION)[0][1].path).toEqual({ boardId: 12 });
    expect(calls(SEARCH)).toHaveLength(0);
  });
});
