import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { BIGPICTURE_CATALOG } from '../../apps/bigpicture/catalog.js';
import { forgetBigPictureToken } from '../../apps/bigpicture/client.js';
import { registerBigPictureReadTools } from '../../apps/bigpicture/read-tools.js';
import { forgetJiraPlatformId } from '../../apps/bigpicture/task-key.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
  body?: Record<string, unknown>;
}


const APP = '/softwareplant-bigpicture/1.0';
const AUTH = `${APP}/system/auth`;
const ISSUE = '/api/2/issue/{issueIdOrKey}';
/** What BigPicture and Jira answer before a public API call: BigPicture's token, its id for Jira, and an issue's id. */
const SESSION_ROUTES: Record<string, unknown> = {
  [AUTH]: { authentication: 'bp-token', refresh: 'bp-refresh' },
  [`${APP}/extplatform`]: [{ id: 2, type: 'JiraServer' }],
  [ISSUE]: { id: '10012', key: 'PROJ-12' },
};

function routeRequests(appRoutes: Record<string, unknown>) {
  const routes = { ...SESSION_ROUTES, ...appRoutes };
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    if (!(options.url in routes)) throw new Error(`Unexpected request to ${options.url}`);
    const response = routes[options.url];
    if (response instanceof Error) throw response;
    return response;
  });
}

const BASE = '/softwareplant-bigpicture/1.0/public';
const calls = () => mockedRequest.mock.calls.map(([, options]) => options as RequestOptions & { headers?: Record<string, string> });
/** The calls to BigPicture's public API, leaving out the token, platform and issue reads before them. */
const appCalls = () => calls().filter((options) => options.url.startsWith(BASE));
const sent = (index = 0) => appCalls()[index];
const PERSON = 'EXT_USER@1@JIRAUSER10000';

function setup() {
  const recorder = createRecordingRegistrar();
  registerBigPictureReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const HIERARCHY = [{
  boxId: '1', boxName: 'Portfolio', boxArchived: false, boxChildren: [
    { boxId: '2', boxName: 'Live program', boxArchived: false, boxChildren: [] },
    { boxId: '3', boxName: 'Old program', boxArchived: true, boxChildren: [{ boxId: '4', boxName: 'Old project', boxArchived: false, boxChildren: [] }] },
  ],
}];

describe('BigPicture tools', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    forgetBigPictureToken();
    forgetJiraPlatformId();
  });

  it('registers every catalogued read tool, in toolsets that are off by default', () => {
    const reads = Object.entries(BIGPICTURE_CATALOG.tools).filter(([, entry]) => entry.access === 'read').map(([name]) => name);

    expect(setup().registrar.registeredTools().sort()).toEqual(reads.sort());
    expect(Object.values(BIGPICTURE_CATALOG.toolsets).every((toolset) => !toolset.default)).toBe(true);
  });

  it('gets the box hierarchy from the public API, leaving out archived boxes and what they hold', async () => {
    routeRequests({ [`${BASE}/ppm/box/box-hierarchy`]: HIERARCHY });

    const result = await setup().callJson('bigpicture_getBoxHierarchy', {});

    expect(sent()).toMatchObject({ method: 'GET', url: `${BASE}/ppm/box/box-hierarchy` });
    expect(result.data).toEqual([{ boxId: '1', boxName: 'Portfolio', boxArchived: false, boxChildren: [{ boxId: '2', boxName: 'Live program', boxArchived: false, boxChildren: [] }] }]);
  });

  it('keeps archived boxes when asked', async () => {
    routeRequests({ [`${BASE}/ppm/box/box-hierarchy`]: HIERARCHY });

    const result = await setup().callJson('bigpicture_getBoxHierarchy', { includeArchived: true });

    expect(result.data).toEqual(HIERARCHY);
  });

  it('reads one box, and box types and statuses together', async () => {
    routeRequests({
      [`${BASE}/ppm/box/boxes/{boxId}`]: { boxId: '2' },
      [`${BASE}/ppm/box/box-types`]: [{ id: 'PROGRAM' }],
      [`${BASE}/ppm/box/boxes/statuses`]: [{ id: 'ACTIVE' }],
    });
    const tools = setup();

    await tools.callJson('bigpicture_getBox', { boxId: '2' });
    const meta = await tools.callJson('bigpicture_getBoxTypesAndStatuses', {});

    expect(sent(0).path).toEqual({ boxId: '2' });
    expect(meta.data).toEqual({ types: [{ id: 'PROGRAM' }], statuses: [{ id: 'ACTIVE' }] });
  });

  it('reads a Jira issue\'s boxes and BigPicture fields by its BigPicture task key, naming only the fields asked for', async () => {
    routeRequests({ [`${BASE}/ppm/boxarea/task/{taskKey}/boxes`]: [], [`${BASE}/ppm/task/core/task/{taskKey}/field`]: { fields: [] } });
    const tools = setup();

    await tools.callJson('bigpicture_getIssueBoxes', { issueKey: 'PROJ-12' });
    await tools.callJson('bigpicture_getIssueFields', { issueKey: 'PROJ-12', fieldNames: ['startDate', 'endDate'] });

    expect(sent(0).path).toEqual({ taskKey: '2@1@10012' });
    expect(sent(1)).toMatchObject({ path: { taskKey: '2@1@10012' }, query: { fieldNames: ['startDate', 'endDate'] } });
    expect(calls().filter((options) => options.url === `${APP}/extplatform`)).toHaveLength(1);
  });

  it('lists the teams of boxes, global teams, and a team\'s members in a box', async () => {
    routeRequests({ [`${BASE}/ppm/teams`]: {}, [`${BASE}/ppm/global-teams`]: {}, [`${BASE}/ppm/team/{teamId}/memberships`]: {} });
    const tools = setup();

    await tools.callJson('bigpicture_getBoxTeams', { boxIds: ['2', '5'] });
    await tools.callJson('bigpicture_getGlobalTeams', {});
    await tools.callJson('bigpicture_getTeamMembers', { teamId: 7, boxId: '2' });

    expect(sent(0).query).toEqual({ boxIds: ['2', '5'] });
    expect(sent(2)).toMatchObject({ path: { teamId: 7 }, query: { boxId: '2' } });
  });

  it('reads skills, and a person\'s skills and absences by individualId', async () => {
    routeRequests({
      [`${BASE}/ppm/skills`]: [{ id: 1, code: 'JAVA', name: 'Java' }],
      [`${BASE}/ppm/resources/{individualId}/skills`]: { items: [] },
      [`${BASE}/ppm/resources/{individualId}/absences`]: { individualId: PERSON, absences: [] },
    });
    const tools = setup();

    const skills = await tools.callJson('bigpicture_getSkills', {});
    await tools.callJson('bigpicture_getPersonSkills', { individualId: PERSON });
    await tools.callJson('bigpicture_getPersonAbsences', { individualId: PERSON });

    expect(skills.data).toEqual([{ id: 1, code: 'JAVA', name: 'Java' }]);
    expect(sent(1).path).toEqual({ individualId: PERSON });
    expect(sent(2).path).toEqual({ individualId: PERSON });
  });

  it('lists holiday and workload plans, gets one by id, and lists who each applies to', async () => {
    routeRequests({
      [`${BASE}/ppm/holiday-plans`]: [], [`${BASE}/ppm/holiday-plans/{holidayPlanId}`]: {},
      [`${BASE}/ppm/resources/holiday-plans/{holidayPlanId}/assigned-resources`]: { assignedResources: [] },
      [`${BASE}/ppm/workload-plans`]: [], [`${BASE}/ppm/workload-plans/{workloadPlanId}`]: {},
      [`${BASE}/ppm/resources/workload-plans/{workloadPlanId}/assigned-resources`]: { assignedResources: [] },
    });
    const tools = setup();

    await tools.callJson('bigpicture_getHolidayPlans', {});
    await tools.callJson('bigpicture_getHolidayPlans', { holidayPlanId: 3 });
    await tools.callJson('bigpicture_getHolidayPlanPeople', { holidayPlanId: 3 });
    await tools.callJson('bigpicture_getWorkloadPlans', { workloadPlanId: 4 });
    await tools.callJson('bigpicture_getWorkloadPlanPeople', { workloadPlanId: 4 });

    expect(sent(0).path).toBeUndefined();
    expect(sent(1).path).toEqual({ holidayPlanId: 3 });
    expect(sent(2)).toMatchObject({ url: `${BASE}/ppm/resources/holiday-plans/{holidayPlanId}/assigned-resources`, path: { holidayPlanId: 3 } });
    expect(sent(3).path).toEqual({ workloadPlanId: 4 });
    expect(sent(4).path).toEqual({ workloadPlanId: 4 });
  });

  it('asks for capacity by Jira user keys and adds each total in hours', async () => {
    routeRequests({
      [`${BASE}/ppm/resources/capacity`]: {
        startDate: '2026-12-01', capacityInSeconds: [{ userKey: 'JIRAUSER10000', dailyValues: [28800, 14400], sum: 43200 }], unknownUserKeys: ['nobody'],
      },
    });

    const result = await setup().callJson('bigpicture_getCapacity', { userKeys: ['JIRAUSER10000', 'nobody'], startDate: '2026-12-01', endDate: '2026-12-02', daily: true });

    expect(sent()).toMatchObject({ method: 'POST' });
    expect(sent().body).toEqual({ userKeys: ['JIRAUSER10000', 'nobody'], startDate: '2026-12-01', endDate: '2026-12-02', provideDailyValues: true });
    expect(result.data.capacityInSeconds).toEqual([{ userKey: 'JIRAUSER10000', dailyValues: [28800, 14400], sum: 43200, hours: 12 }]);
    expect(result.data.unknownUserKeys).toEqual(['nobody']);
  });

  it('refuses a capacity request with no people or a badly written date', async () => {
    const tools = setup();

    await expect(tools.call('bigpicture_getCapacity', { userKeys: [], startDate: '2026-12-01', endDate: '2026-12-02' })).rejects.toThrow();
    await expect(tools.call('bigpicture_getCapacity', { userKeys: ['JIRAUSER10000'], startDate: '1.12.2026', endDate: '2026-12-02' })).rejects.toThrow();
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('lists a page of the issues a box plans, with their Key and Summary as plain values by default', async () => {
    routeRequests({
      [`${BASE}/ppm/boxarea/task/scope`]: { taskInBoxes: [{ boxId: '2', tasks: [{ taskId: '11', childTaskIds: ['15'] }, { taskId: '12' }, { taskId: '13' }] }] },
      [`${BASE}/ppm/task/core/task/field/bulk`]: { tasksFields: [
        { taskId: '11', fields: [{ name: 'Key', value: { dataTypeId: 'STRING', value: 'PROJ-1' } }, { name: 'Summary', value: { dataTypeId: 'STRING', value: 'Checkout' } }] },
        { taskId: '12', fields: [{ name: 'Key', value: { dataTypeId: 'STRING', value: 'PROJ-2' } }] },
      ] },
    });

    const result = await setup().callJson('bigpicture_getBoxIssues', { boxId: '2', limit: 2 });

    expect(sent(0)).toMatchObject({ method: 'POST', body: { boxIds: ['2'] } });
    expect(sent(1)).toMatchObject({ method: 'POST', body: { taskIdOrExtPlatformTaskKeys: ['11', '12'], fieldNames: ['Key', 'Summary'] } });
    expect(result.data).toEqual({
      boxId: '2', total: 3, startAt: 0,
      issues: [
        { taskId: '11', fields: { Key: 'PROJ-1', Summary: 'Checkout' }, childTaskIds: ['15'] },
        { taskId: '12', fields: { Key: 'PROJ-2' } },
      ],
    });
  });

  it('reads the fields asked for from where the page starts, keeping richer values as objects', async () => {
    routeRequests({
      [`${BASE}/ppm/boxarea/task/scope`]: { taskInBoxes: [{ boxId: '2', tasks: [{ taskId: '11' }, { taskId: '12' }] }] },
      [`${BASE}/ppm/task/core/task/field/bulk`]: { tasksFields: [{ taskId: '12', fields: [
        { name: 'Story Points', value: { dataTypeId: 'NUMBER', number: 5 } },
        { name: 'Assignee', value: { dataTypeId: 'USER', key: 'JIRAUSER10000', name: 'Dana' } },
      ] }] },
    });

    const result = await setup().callJson('bigpicture_getBoxIssues', { boxId: '2', startAt: 1, fieldNames: ['Story Points', 'Assignee'] });

    expect(sent(1).body).toEqual({ taskIdOrExtPlatformTaskKeys: ['12'], fieldNames: ['Story Points', 'Assignee'] });
    expect(result.data.issues).toEqual([{ taskId: '12', fields: { 'Story Points': 5, Assignee: { key: 'JIRAUSER10000', name: 'Dana' } } }]);
  });

  it('reads no fields for a box that plans nothing', async () => {
    routeRequests({ [`${BASE}/ppm/boxarea/task/scope`]: { taskInBoxes: [{ boxId: '2', tasks: [] }] } });

    const result = await setup().callJson('bigpicture_getBoxIssues', { boxId: '2' });

    expect(result.data).toEqual({ boxId: '2', total: 0, startAt: 0, issues: [] });
    expect(appCalls()).toHaveLength(1);
  });

  it('sends BigPicture\'s own token from /system/auth with each call, fetching it once', async () => {
    routeRequests({ [`${BASE}/ppm/box/boxes/{boxId}`]: { boxId: '2' }, [`${BASE}/ppm/global-teams`]: { teams: [] } });
    const tools = setup();

    await tools.callJson('bigpicture_getBox', { boxId: '2' });
    await tools.callJson('bigpicture_getGlobalTeams', {});

    expect(calls().filter((options) => options.url === AUTH)).toHaveLength(1);
    expect(appCalls().map((options) => options.headers?.['bp-authorization'])).toEqual(['Bearer bp-token', 'Bearer bp-token']);
  });

  it('fetches a new token and tries once more when BigPicture refuses one', async () => {
    let refused = false;
    routeRequests({});
    const routed = mockedRequest.getMockImplementation() as (config: unknown, options: RequestOptions) => Promise<unknown>;
    mockedRequest.mockImplementation(async (config: unknown, options: RequestOptions) => {
      if (options.url !== `${BASE}/ppm/box/boxes/{boxId}`) return routed(config, options);
      if (!refused) {
        refused = true;
        throw Object.assign(new Error('Unauthorized'), { status: 401 });
      }
      return { boxId: '2' };
    });

    const result = await setup().callJson('bigpicture_getBox', { boxId: '2' });

    expect(result.data).toEqual({ boxId: '2' });
    expect(calls().filter((options) => options.url === AUTH)).toHaveLength(2);
  });

  it('answers with what BigPicture wraps in cargo, so archived boxes are still left out', async () => {
    routeRequests({ [`${BASE}/ppm/box/box-hierarchy`]: { currentVersion: 1, latestVersion: 1, cargo: HIERARCHY[0] } });

    const result = await setup().callJson('bigpicture_getBoxHierarchy', {});

    expect(result.data).toEqual({ boxId: '1', boxName: 'Portfolio', boxArchived: false, boxChildren: [{ boxId: '2', boxName: 'Live program', boxArchived: false, boxChildren: [] }] });
  });

  it('tells BigPicture\'s 410 for a box as not found', async () => {
    routeRequests({ [`${BASE}/ppm/box/boxes/{boxId}`]: Object.assign(new Error('Gone'), { status: 410, body: { key: 'BOX_NOT_FOUND' } }) });

    const result = await setup().callJson('bigpicture_getBox', { boxId: 'NOPE-9' });

    expect(result.error).toContain('Box NOPE-9 was not found (410)');
  });

  it('reads every field BigPicture lists when none are named, leaving out the empty ones', async () => {
    routeRequests({
      [`${BASE}/ppm/task/fields/available`]: { currentVersion: 1, latestVersion: 1, cargo: { globalFieldDefinitions: [{ fieldName: 'Start Date' }, { fieldName: 'Story Points' }] } },
      [`${BASE}/ppm/task/core/task/{taskKey}/field`]: { fields: [{ name: 'Start Date', value: { dataTypeId: 'DATE', value: '2026-12-02' } }, { name: 'Story Points' }] },
    });

    const result = await setup().callJson('bigpicture_getIssueFields', { issueKey: 'PROJ-12' });

    expect(sent(1).query).toEqual({ fieldNames: ['Start Date', 'Story Points'] });
    expect(result.data).toEqual({ fields: [{ name: 'Start Date', value: { dataTypeId: 'DATE', value: '2026-12-02' } }] });
  });

  it('says an issue no box plans isn\'t planned in BigPicture', async () => {
    routeRequests({
      [`${BASE}/ppm/boxarea/task/{taskKey}/boxes`]: Object.assign(new Error('Bad Request'), {
        status: 400, body: { currentVersion: 1, latestVersion: 1, cargo: { errorMessages: ['Not found taskId for extPlatformTaskKey 2@1@10012'] } },
      }),
    });

    const result = await setup().callJson('bigpicture_getIssueBoxes', { issueKey: 'PROJ-12' });

    expect(result.error).toBe('Issue PROJ-12 isn\'t planned in BigPicture: no box has it in its scope.');
  });

  it('says an issue Jira doesn\'t know was not found, before asking BigPicture', async () => {
    routeRequests({ [ISSUE]: Object.assign(new Error('Not Found'), { status: 404 }) });

    const result = await setup().callJson('bigpicture_getIssueBoxes', { issueKey: 'PROJ-404' });

    expect(result.error).toContain('Issue PROJ-404 was not found (404)');
    expect(appCalls()).toHaveLength(0);
  });

  it.each([
    ['bigpicture_getGlobalTeams', {}, '/ppm/global-teams', 'The list of global teams'],
    ['bigpicture_getTeamMembers', { teamId: 7 }, '/ppm/team/{teamId}/memberships', 'Team 7'],
    ['bigpicture_getHolidayPlans', {}, '/ppm/holiday-plans', 'The list of holiday plans'],
    ['bigpicture_getHolidayPlans', { holidayPlanId: 3 }, '/ppm/holiday-plans/{holidayPlanId}', 'Holiday plan 3'],
    ['bigpicture_getHolidayPlanPeople', { holidayPlanId: 3 }, '/ppm/resources/holiday-plans/{holidayPlanId}/assigned-resources', 'Holiday plan 3'],
    ['bigpicture_getWorkloadPlans', {}, '/ppm/workload-plans', 'The list of workload plans'],
    ['bigpicture_getWorkloadPlans', { workloadPlanId: 4 }, '/ppm/workload-plans/{workloadPlanId}', 'Workload plan 4'],
    ['bigpicture_getWorkloadPlanPeople', { workloadPlanId: 4 }, '/ppm/resources/workload-plans/{workloadPlanId}/assigned-resources', 'Workload plan 4'],
  ])('says which BigPicture version %s needs when %j answers 404', async (tool, args, route, subject) => {
    routeRequests({ [`${BASE}${route}`]: Object.assign(new Error('Not Found'), { status: 404 }) });

    const result = await setup().callJson(tool, args);

    expect(result.error).toContain(`${subject} was not found (404). This needs BigPicture 8.70.1.3 or later on Jira 10, or 8.70.11.3 or later on Jira 11`);
  });

  it('points to the box teams for team members on older versions', async () => {
    routeRequests({ [`${BASE}/ppm/team/{teamId}/memberships`]: Object.assign(new Error('Not Found'), { status: 404 }) });

    expect((await setup().callJson('bigpicture_getTeamMembers', { teamId: 7 })).error).toContain('bigpicture_getBoxTeams lists the members');
  });

  it('explains a 404 in terms of the subject and BigPicture', async () => {
    routeRequests({ [`${BASE}/ppm/box/boxes/{boxId}`]: Object.assign(new Error('Not Found'), { status: 404 }) });

    const result = await setup().callJson('bigpicture_getBox', { boxId: '99' });

    expect(result.error).toContain('Box 99 was not found (404)');
    expect(result.error).not.toContain('8.70');
  });
});
