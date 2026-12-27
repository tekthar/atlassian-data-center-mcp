import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { RISK_REGISTER_CATALOG } from '../../apps/riskregister/catalog.js';
import { probeRiskRegister } from '../../apps/riskregister/client.js';
import { registerRiskRegisterReadTools } from '../../apps/riskregister/read-tools.js';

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

const BASE = '/projectbalm/riskregister/1.0';
const MODELS = `GET ${BASE}/models`;
const MODEL = `GET ${BASE}/models/2`;
const SECRET_MODEL = `GET ${BASE}/models/3`;
const RELEVANT = `GET ${BASE}/models/relevant`;
const FIELDS = `GET ${BASE}/fields`;
const PROJECTS = 'GET /api/2/project';
const PROJECT = 'GET /api/2/project/{projectIdOrKey}';
const ISSUE = 'GET /api/2/issue/{issueIdOrKey}';
const SEARCH = 'POST /api/2/search';
const PERMISSIONS = 'GET /api/2/mypermissions';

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
const permissions = (admin: boolean) => ({ permissions: { ADMINISTER: { havePermission: admin }, SYSTEM_ADMIN: { havePermission: false } } });

function setup() {
  const recorder = createRecordingRegistrar();
  registerRiskRegisterReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const FINANCE = { id: 10000, key: 'FIN', name: 'Finance' };
const SECRET = { id: 10001, key: 'SEC', name: 'Secret' };
const expanded = (...projects: unknown[]) => ({ 'project-expanded': { projects } });

const SCALES = {
  orientation: 'rowsareimpact',
  impacts: [{ id: 11, name: 'Minor', description: 'Small loss', rank: 1, magnitude: 1 }, { id: 12, name: 'Severe', rank: 2, magnitude: 5 }],
  probabs: [{ id: 21, name: 'Rare', rank: 1, magnitude: 0.1 }, { id: 22, name: 'Likely', rank: 2, magnitude: 0.7 }],
  levelsOfRisk: [
    { id: 31, name: 'Low', rank: 1, 'bg-color': { r: 0, g: 200, b: 0 }, 'fg-color': { r: 0, g: 0, b: 0 } },
    { id: 32, name: 'High', rank: 2, 'bg-color': { r: 200, g: 0, b: 0 }, 'fg-color': { r: 255, g: 255, b: 255 } },
  ],
  mappings: [{ id: 41, i: 12, p: 22, l: 32 }, { id: 42, i: 12, p: 21, l: 31 }, { id: 43, i: 11, p: 22, l: 31 }, { id: 44, i: 11, p: 21, l: 31 }],
};

const MODEL_2 = { id: 2, name: 'Finance model', context: { project: { projectIds: [10000] } }, ...SCALES };

const LISTED = [
  { id: 1, name: 'Default', context: { singleton: {} }, health: 'HEALTHY' },
  { id: 2, name: 'Finance model', context: expanded(FINANCE, SECRET), health: 'UNHEALTHY' },
  { id: 3, name: 'Secret model', context: expanded(SECRET), health: 'HEALTHY' },
];

const option = (id: number, value: string, seq: number) => ({ id, value, seq, globalScope: null, projectScopes: [{ projectId: 10001, attributes: [] }] });
const scale = (id: number, first: number, high: string, low: string) => ({ id, name: `Field ${id}`, options: [option(first, high, 0), option(first + 1, low, 1)] });

const RISK_FIELDS = {
  inherentImpact: scale(10100, 20100, 'Severe', 'Minor'),
  inherentProbab: scale(10101, 20110, 'Likely', 'Rare'),
  residualImpact: scale(10102, 20120, 'Severe', 'Minor'),
  residualProbab: scale(10103, 20130, 'Likely', 'Rare'),
  inherentRisk: { id: 10104, options: [] },
  residualRisk: { id: 10105, options: [] },
  treatment: { id: 10106, options: [option(20140, 'Reduce', 0)] },
  treatmentPlan: { id: 10107, options: [] },
  contingencyPlan: { id: 10108, options: [] },
  realization: { id: 10109, options: [] },
};

const ISSUE_FIELDS = {
  summary: 'Supplier insolvency', status: { name: 'Open' }, project: { id: '10000', key: 'FIN' }, issuetype: { name: 'Risk' },
  customfield_10100: { id: '20100', value: 'Severe' }, customfield_10101: { id: '20110', value: 'Likely' },
  customfield_10102: { id: '20121', value: 'Minor' }, customfield_10103: { id: '20130', value: 'Likely' },
  customfield_10106: { id: '20140', value: 'Reduce' }, customfield_10107: 'Find a second supplier.',
  customfield_10108: 'Draw on the reserve.', customfield_10109: { name: 'jsmith', emailAddress: 'jane@example.com' },
};

describe('Risk Register tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(RISK_REGISTER_CATALOG.tools).sort());
    expect(Object.values(RISK_REGISTER_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(RISK_REGISTER_CATALOG.toolsets.riskregister_risks.default).toBe(false);
  });

  it('detects the app by listing its risk models', async () => {
    routeRequests({ [MODELS]: LISTED });
    await expect(probeRiskRegister(1000)).resolves.toEqual(LISTED);

    routeRequests({ [MODELS]: apiError(404) });
    await expect(probeRiskRegister(1000)).rejects.toMatchObject({ status: 404 });
    expect(mockedRequest.mock.calls.every((call) => call[1].method === 'GET')).toBe(true);
  });

  it('lists the default model and those of projects the caller may browse, naming only those projects', async () => {
    routeRequests({ [MODELS]: LISTED, [PROJECTS]: [FINANCE], [PERMISSIONS]: permissions(false) });

    const { data } = await setup().callJson('riskregister_getRiskModels', {});

    expect(data).toEqual({
      total: 2,
      models: [
        { id: 1, name: 'Default', default: true, health: 'healthy' },
        { id: 2, name: 'Finance model', projects: [{ key: 'FIN', name: 'Finance' }], otherProjects: 1, health: 'unhealthy' },
      ],
      note: '1 more risk model(s) apply only to projects you can\'t browse, and aren\'t shown.',
    });
    expect(JSON.stringify(data)).not.toContain('Secret');
  });

  it('lists every model for a Jira administrator, still naming only the projects they may browse', async () => {
    routeRequests({ [MODELS]: LISTED, [PROJECTS]: [FINANCE], [PERMISSIONS]: permissions(true) });

    const { data } = await setup().callJson('riskregister_getRiskModels', {});

    expect(data.total).toBe(3);
    expect(data.models[2]).toEqual({ id: 3, name: 'Secret model', otherProjects: 1, health: 'healthy' });
    expect(JSON.stringify(data)).not.toContain('SEC');
  });

  it('asks nothing about the caller\'s permissions when every model is in view', async () => {
    routeRequests({ [MODELS]: LISTED.slice(0, 2), [PROJECTS]: [FINANCE] });

    expect((await setup().callJson('riskregister_getRiskModels', {})).data.total).toBe(2);
    expect(calls(PERMISSIONS)).toHaveLength(0);
  });

  it('reads a model\'s scales, levels and matrix, highest first, without its colours', async () => {
    routeRequests({ [MODEL]: { ...MODEL_2, context: expanded(FINANCE, SECRET) }, [PROJECTS]: [FINANCE] });

    const { data } = await setup().callJson('riskregister_getRiskModel', { modelId: 2 });

    expect(data).toEqual({
      id: 2, name: 'Finance model', projects: [{ key: 'FIN', name: 'Finance' }], otherProjects: 1,
      probabilities: [{ name: 'Likely', magnitude: 0.7 }, { name: 'Rare', magnitude: 0.1 }],
      impacts: [{ name: 'Severe', magnitude: 5 }, { name: 'Minor', description: 'Small loss', magnitude: 1 }],
      levels: [{ name: 'High' }, { name: 'Low' }],
      matrix: {
        rowsAre: 'impact', columns: ['Likely', 'Rare'],
        rows: [{ name: 'Severe', levels: ['High', 'Low'] }, { name: 'Minor', levels: ['Low', 'Low'] }],
      },
    });
    expect(calls(MODEL)[0][1].query).toEqual({ expand: 'context' });
    expect(JSON.stringify(data)).not.toMatch(/color|SEC/);
  });

  it('lays the matrix out with a row per probability when the model is turned that way', async () => {
    routeRequests({ [MODEL]: { ...MODEL_2, orientation: 'rowsareprobab', context: expanded(FINANCE) }, [PROJECTS]: [FINANCE] });

    const { data } = await setup().callJson('riskregister_getRiskModel', { modelId: 2 });

    expect(data.matrix).toEqual({
      rowsAre: 'probability', columns: ['Severe', 'Minor'],
      rows: [{ name: 'Likely', levels: ['High', 'Low'] }, { name: 'Rare', levels: ['Low', 'Low'] }],
    });
  });

  it('refuses a model that applies only to projects the caller can\'t browse, unless they are a Jira administrator', async () => {
    routeRequests({ [SECRET_MODEL]: { ...MODEL_2, id: 3, context: expanded(SECRET) }, [PROJECTS]: [FINANCE], [PERMISSIONS]: permissions(false) });
    expect(JSON.stringify(await setup().callJson('riskregister_getRiskModel', { modelId: 3 }))).toContain('applies only to projects you can\'t browse');

    routeRequests({ [SECRET_MODEL]: { ...MODEL_2, id: 3, context: expanded(SECRET) }, [PROJECTS]: [FINANCE], [PERMISSIONS]: permissions(true) });
    const { data } = await setup().callJson('riskregister_getRiskModel', { modelId: 3 });
    expect(data).toMatchObject({ id: 3, otherProjects: 1 });
    expect(data.projects).toBeUndefined();
  });

  it('reads the model that scores a project\'s risks only once Jira has found the project for the caller', async () => {
    routeRequests({ [PROJECT]: FINANCE, [RELEVANT]: MODEL_2 });

    const { data } = await setup().callJson('riskregister_getRiskModel', { projectKey: 'fin' });

    expect(data).toMatchObject({ id: 2, name: 'Finance model', project: 'FIN', matrix: { rowsAre: 'impact' } });
    expect(calls(PROJECT)[0][1].path).toEqual({ projectIdOrKey: 'FIN' });
    expect(calls(RELEVANT)[0][1].query).toEqual({ project: 10000 });

    mockedRequest.mockClear();
    routeRequests({ [PROJECT]: apiError(404), [RELEVANT]: MODEL_2 });
    expect(JSON.stringify(await setup().callJson('riskregister_getRiskModel', { projectKey: 'SEC' }))).toContain('error');
    expect(calls(RELEVANT)).toHaveLength(0);
  });

  it('says the default model scores a project without a model of its own', async () => {
    routeRequests({ [PROJECT]: FINANCE, [RELEVANT]: { ...MODEL_2, id: 1, name: 'Default', context: { singleton: {} } } });

    expect((await setup().callJson('riskregister_getRiskModel', { projectKey: 'FIN' })).data).toMatchObject({ id: 1, default: true, project: 'FIN' });
  });

  it.each([[{}], [{ modelId: 2, projectKey: 'FIN' }]])('asks for either a model id or a project key (%j)', async (args) => {
    routeRequests({});

    expect(JSON.stringify(await setup().callJson('riskregister_getRiskModel', args))).toContain('Give either a modelId or a projectKey');
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('works out a risk\'s inherent and residual level from its options\' positions, as the app does', async () => {
    routeRequests({ [FIELDS]: RISK_FIELDS, [ISSUE]: { key: 'FIN-7', fields: ISSUE_FIELDS }, [RELEVANT]: MODEL_2 });

    const { data } = await setup().callJson('riskregister_getRisk', { issueKey: 'fin-7' });

    expect(data).toEqual({
      key: 'FIN-7', summary: 'Supplier insolvency', status: 'Open',
      inherent: { probability: 'Likely', impact: 'Severe', level: 'High' },
      residual: { probability: 'Likely', impact: 'Minor', level: 'Low' },
      treatment: 'Reduce', treatmentPlan: 'Find a second supplier.', contingencyPlan: 'Draw on the reserve.',
      project: 'FIN', issueType: 'Risk', model: { id: 2, name: 'Finance model' },
    });
    const [, options] = calls(ISSUE)[0];
    expect(options.path).toEqual({ issueIdOrKey: 'FIN-7' });
    expect(options.query.fields.split(',').sort()).toEqual(['customfield_10100', 'customfield_10101', 'customfield_10102', 'customfield_10103',
      'customfield_10106', 'customfield_10107', 'customfield_10108', 'customfield_10109', 'issuetype', 'project', 'status', 'summary']);
    expect(calls(RELEVANT)[0][1].query).toEqual({ project: '10000' });
    expect(JSON.stringify(data)).not.toMatch(/jsmith|example\.com/);
  });

  it('says when an issue has no risk assessment', async () => {
    routeRequests({ [FIELDS]: RISK_FIELDS, [ISSUE]: { key: 'FIN-8', fields: { summary: 'Not a risk', project: { id: '10000', key: 'FIN' } } }, [RELEVANT]: MODEL_2 });

    const { data } = await setup().callJson('riskregister_getRisk', { issueKey: 'FIN-8' });

    expect(data).toMatchObject({ key: 'FIN-8', note: 'This issue has no risk assessment: its Impact and Probability fields are empty.' });
    expect(data.inherent).toBeUndefined();
  });

  it('reads no model for an issue Jira doesn\'t show the caller', async () => {
    routeRequests({ [FIELDS]: RISK_FIELDS, [ISSUE]: apiError(404), [RELEVANT]: MODEL_2 });

    expect(JSON.stringify(await setup().callJson('riskregister_getRisk', { issueKey: 'SEC-1' }))).toContain('error');
    expect(calls(RELEVANT)).toHaveLength(0);
  });

  it('lists a project\'s assessed risks through Jira\'s search, a page at a time', async () => {
    const issues = [{ key: 'FIN-7', fields: ISSUE_FIELDS }, { key: 'FIN-9', fields: { summary: 'Fraud', status: { name: 'Mitigated' }, customfield_10100: { id: '20101' }, customfield_10101: { id: '20111' } } }];
    routeRequests({ [FIELDS]: RISK_FIELDS, [PROJECT]: FINANCE, [RELEVANT]: MODEL_2, [SEARCH]: { total: 5, startAt: 2, issues } });

    const { data } = await setup().callJson('riskregister_findRisks', { projectKey: 'fin', startAt: 2, maxResults: 2 });

    expect(data).toEqual({
      project: 'FIN', model: { id: 2, name: 'Finance model' }, total: 5, startAt: 2, nextStartAt: 4,
      risks: [
        { key: 'FIN-7', summary: 'Supplier insolvency', status: 'Open', inherent: { probability: 'Likely', impact: 'Severe', level: 'High' }, residual: { probability: 'Likely', impact: 'Minor', level: 'Low' }, treatment: 'Reduce' },
        { key: 'FIN-9', summary: 'Fraud', status: 'Mitigated', inherent: { probability: 'Rare', impact: 'Minor', level: 'Low' } },
      ],
    });
    expect(calls(SEARCH)[0][1].body).toEqual({
      jql: 'project = 10000 AND (cf[10100] is not EMPTY OR cf[10101] is not EMPTY) ORDER BY key ASC', startAt: 2, maxResults: 2,
      fields: ['summary', 'status', 'customfield_10100', 'customfield_10101', 'customfield_10102', 'customfield_10103', 'customfield_10106'],
    });
    expect(calls(RELEVANT)[0][1].query).toEqual({ project: 10000 });
  });

  it('only reads from the app, through GETs', async () => {
    routeRequests({ [FIELDS]: RISK_FIELDS, [PROJECT]: FINANCE, [RELEVANT]: MODEL_2, [SEARCH]: { total: 0, issues: [] }, [ISSUE]: { key: 'FIN-7', fields: ISSUE_FIELDS }, [MODELS]: LISTED, [PROJECTS]: [FINANCE], [PERMISSIONS]: permissions(false) });

    await setup().callJson('riskregister_findRisks', { projectKey: 'FIN' });
    await setup().callJson('riskregister_getRisk', { issueKey: 'FIN-7' });
    await setup().callJson('riskregister_getRiskModels', {});

    const appCalls = mockedRequest.mock.calls.filter((call) => String(call[1].url).startsWith(BASE));
    expect(appCalls.length).toBeGreaterThan(0);
    expect(appCalls.every((call) => call[1].method === 'GET')).toBe(true);
  });
});
