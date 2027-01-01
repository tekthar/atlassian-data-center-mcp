import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { EXPORTER_CATALOG } from '../../apps/exporter/catalog.js';
import { probeExporter } from '../../apps/exporter/client.js';
import {
  LIST, LOG, PRIVATE_DATA, PROBE, RUN_LOG, SCHEDULES, USER, apiError, calls, mockedRequest, routeRequests, setup,
} from './exporter-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

describe('Exporter tools', () => {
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

  it('registers every catalogued tool, all reading, for anyone the app answers', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(EXPORTER_CATALOG.tools).sort());
    const tools = Object.values(EXPORTER_CATALOG.tools);
    expect(tools.every((tool) => tool.access === 'read' && tool.anyOfPermissions === undefined)).toBe(true);
    expect(EXPORTER_CATALOG.toolsets.exporter_schedules.default).toBe(false);
  });

  it('probes with a read that changes nothing, and passes on the 404 that says the app is missing', async () => {
    routeRequests({ [PROBE]: true });
    await expect(probeExporter(1000)).resolves.toBe(true);
    routeRequests({ [PROBE]: apiError(404) });
    await expect(probeExporter(1000)).rejects.toMatchObject({ status: 404 });
    expect(calls(PROBE)).toHaveLength(2);
  });

  it('lists scheduled exports with people by display name, and nothing the app adds about them', async () => {
    routeRequests({ [LIST]: SCHEDULES });

    const result = await setup().callJson('exporter_listScheduledExports', {});

    expect(result.data).toEqual({
      startAt: 0,
      schedules: [
        { id: 7, name: 'Weekly bugs for an email address', active: true, owner: 'Ana Lima',
          runsOn: { weekdays: ['Monday', 'Friday'] }, timeZone: 'Europe/Madrid',
          created: '2027-01-01T00:00:00.000Z', lastRun: '2027-01-08T00:00:00.000Z',
          jql: 'project = WEB AND reporter = "an email address"', format: 'csv', csvDelimiter: ';', columns: 'user',
          extras: ['comments', 'transitions'], recipients: ['Ben Koch'], recipientsHidden: 1 },
        { id: 9, name: 'Monthly report', active: false, ownerHidden: true, runsOn: { monthDays: [1, 15] },
          timeZone: 'UTC', created: '2027-01-01T00:00:00.000Z', jql: 'filter = 10400', filterId: '10400',
          format: 'pdf', pdfPageSize: 'a4', pdfOrientation: 'landscape', columns: 'filter', recipientsHidden: 1 },
        { id: 11, active: true, owner: 'Ben Koch', recipients: ['Ana Lima'] },
      ],
    });
    expect(calls(LIST)[0][1].query).toEqual({ start: 0, limit: 21 });
    expect(JSON.stringify(result)).not.toMatch(PRIVATE_DATA);
    expect(calls(USER).every((call) => call[1].query.username === undefined)).toBe(true);
    expect(calls(USER).map((call) => call[1].query.key).sort()).toEqual(['JIRAUSER10100', 'JIRAUSER10900', 'bkoch']);
  });

  it('pages by the start and size given, reading one more to say whether there are more', async () => {
    routeRequests({ [LIST]: SCHEDULES.slice(0, 2) });

    const result = await setup().callJson('exporter_listScheduledExports', { startAt: 20, maxResults: 1 });

    expect(calls(LIST)[0][1].query).toEqual({ start: 20, limit: 2 });
    expect((result.data.schedules as unknown[]).length).toBe(1);
    expect(result.data.more).toBe(true);
  });

  it('refuses paging out of range before asking', async () => {
    routeRequests({ [LIST]: [] });
    const recorder = setup();
    await expect(recorder.callJson('exporter_listScheduledExports', { maxResults: 51 })).rejects.toThrow();
    await expect(recorder.callJson('exporter_listScheduledExports', { startAt: -1 })).rejects.toThrow();
    expect(calls(LIST)).toHaveLength(0);
  });
});

describe('Exporter scheduled export run tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('lists a schedule\'s runs with what went wrong in plain words, without file names or the schedule', async () => {
    routeRequests({ [LOG]: RUN_LOG });

    const result = await setup().callJson('exporter_listScheduledExportRuns', { scheduleId: 7 });

    expect(result.data).toEqual({
      scheduleId: 7,
      runs: [
        { queued: '2027-01-08T00:00:00.000Z', started: '2027-01-08T00:00:01.000Z', ended: '2027-01-08T00:00:30.000Z',
          byHand: false, fileMade: true, mailed: true, timeZone: 'Europe/Madrid' },
        { queued: '2027-01-07T00:00:00.000Z', started: '2027-01-07T00:00:01.000Z', ended: '2027-01-07T00:00:20.000Z',
          byHand: true, fileMade: true, mailed: false, timeZone: 'Europe/Madrid',
          problem: 'Jira\'s mail server isn\'t set up.' },
        { queued: '2027-01-06T00:00:00.000Z', byHand: false, fileMade: false, mailed: false, timeZone: 'Europe/Madrid',
          problem: 'It failed, for a reason this version of the tools doesn\'t know.' },
      ],
    });
    expect(JSON.stringify(result)).not.toMatch(PRIVATE_DATA);
    expect(calls(USER)).toHaveLength(0);
  });

  it('answers a schedule the app doesn\'t give the caller as not found', async () => {
    routeRequests({ [LOG]: {} });

    const result = await setup().callJson('exporter_listScheduledExportRuns', { scheduleId: 7 });

    expect(result.error).toBeDefined();
    expect(JSON.stringify(result)).toContain('Scheduled export 7 was not found, or it isn\'t yours');
  });

  it('checks the schedule id before asking', async () => {
    routeRequests({});
    const recorder = setup();
    await expect(recorder.callJson('exporter_listScheduledExportRuns', { scheduleId: 0 })).rejects.toThrow();
    await expect(recorder.callJson('exporter_listScheduledExportRuns', { scheduleId: 1.5 })).rejects.toThrow();
    await expect(recorder.callJson('exporter_listScheduledExportRuns', { scheduleId: '7/../1' })).rejects.toThrow();
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('turns the app\'s failures into plain messages, never its own message', async () => {
    const recorder = setup();
    routeRequests({ [LOG]: apiError(500, 'java.lang.NullPointerException: SECRET-TRACE') });
    const failed = await recorder.callJson('exporter_listScheduledExportRuns', { scheduleId: 7 });
    expect(JSON.stringify(failed)).toContain('Exporter couldn\'t give the runs of scheduled export 7 (500).');
    expect(JSON.stringify(failed)).not.toMatch(PRIVATE_DATA);

    routeRequests({ [LIST]: apiError(401, { message: 'SECRET-TRACE' }) });
    const refused = await recorder.callJson('exporter_listScheduledExports', {});
    expect(JSON.stringify(refused)).toContain('check the personal access token');
    expect(JSON.stringify(refused)).not.toMatch(PRIVATE_DATA);

    routeRequests({ [LIST]: apiError(404) });
    const missing = await recorder.callJson('exporter_listScheduledExports', {});
    expect(JSON.stringify(missing)).toContain('Check that Exporter for Jira is installed and enabled.');
  });
});
