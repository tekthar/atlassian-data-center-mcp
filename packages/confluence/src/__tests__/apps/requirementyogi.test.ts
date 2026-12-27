import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../confluence-client/core/request.js';
import { REQUIREMENT_YOGI_CATALOG } from '../../apps/requirementyogi/catalog.js';
import { registerRequirementYogiReadTools } from '../../apps/requirementyogi/read-tools.js';
import {
  BASE, BASELINES, CQL_SEARCH, READ_REQUIREMENT, SEARCH_REQUIREMENTS, SPACE, USER_KEY, answer, failure,
  type RequestOptions,
} from './requirementyogi-fixtures.js';

jest.mock('../../confluence-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

const routeRequests = () =>
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => answer(options));

const sent = () => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions);
const sentTo = (url: string) => sent().filter((options) => options.url === url);
const sentToApp = () => sent().filter((options) => options.url.startsWith(BASE));

const LEAKS = [/aoSql|kept by the app/, /ff80808199aa77bb/, /Secret summary/, /b7c1a0e2-applink/, /jira\.example\.com/,
  /storageData|structured-macro/, /formattingCss|color: red/, /genericUrl|viewpage\.action/, /authorKey|history/];

function setup() {
  const recorder = createRecordingRegistrar();
  registerRequirementYogiReadTools(recorder.registrar, {
    instanceType: 'Confluence Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}

describe('Requirement Yogi tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(REQUIREMENT_YOGI_CATALOG.tools).sort());
    expect(Object.values(REQUIREMENT_YOGI_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(Object.values(REQUIREMENT_YOGI_CATALOG.toolsets).every((toolset) => !toolset.default)).toBe(true);
  });

  it('searches a space it may see, naming only the requirements on pages Confluence shows the caller', async () => {
    routeRequests();

    const result = await setup().callJson('requirementyogi_searchRequirements', {
      spaceKey: 'REQ', query: ' @Category = \'Security\' ', limit: 10, start: 20,
    });

    expect(sentTo(SPACE)[0]).toMatchObject({ path: { spaceKey: 'REQ' } });
    expect(sentTo(SEARCH_REQUIREMENTS)).toEqual([expect.objectContaining({
      method: 'GET', path: { spaceKey: 'REQ' },
      query: expect.objectContaining({ q: '@Category = \'Security\'', spaceKey: 'REQ', offset: 20, limit: 10,
        expand: 'description,origin,properties', includeArchived: false, baselineCondition: undefined }),
    })]);
    expect(sentTo(CQL_SEARCH)[0]).toMatchObject({ query: { cql: 'id in (100,200,102)' } });
    expect(result.data).toEqual({
      spaceKey: 'REQ', query: '@Category = \'Security\'', start: 20, total: 4,
      requirements: [
        { key: 'REQ-001', space: 'REQ', status: 'active', description: 'Sign in',
          page: { id: '100', title: 'Login requirements' }, properties: [{ name: 'Category', value: 'Security' }] },
        { key: 'REQ-003', space: 'REQ', status: 'active',
          page: { id: '102', title: 'requirements.xlsx', type: 'attachment' } },
      ],
      requirementsHidden: 2,
    });
    for (const leak of LEAKS) expect(JSON.stringify(result)).not.toMatch(leak);
  });

  it('searches every requirement of a baseline by the space key and number the app expects', async () => {
    routeRequests();

    await setup().callJson('requirementyogi_searchRequirements', {
      spaceKey: 'REQ', baseline: 3, includeArchived: true,
    });

    expect(sentTo(SEARCH_REQUIREMENTS)[0].query).toMatchObject({
      q: '', baselineCondition: 'REQ-3', includeArchived: true, offset: 0, limit: 25,
    });
  });

  it('refuses to search the baseline of a space whose key the app would split, before asking anything', async () => {
    routeRequests();

    const result = await setup().callJson('requirementyogi_searchRequirements', {
      spaceKey: '~ana-lopez', baseline: 2,
    });

    expect(result.error).toContain('Baselines of space ~ana-lopez can\'t be searched: its key has a dash.');
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('asks the app nothing about a space the caller may not see', async () => {
    routeRequests();

    const searched = await setup().callJson('requirementyogi_searchRequirements', { spaceKey: 'HR' });
    const read = await setup().callJson('requirementyogi_getRequirement', { spaceKey: 'HR', key: 'HR-1' });
    const baselines = await setup().callJson('requirementyogi_listBaselines', { spaceKey: 'HR' });

    for (const result of [searched, read, baselines]) {
      expect(result.error).toContain('Space HR was not found (404), or you may not see it.');
    }
    expect(sentToApp()).toEqual([]);
  });

  it('reads a requirement with pages, issue keys and dependencies the caller may see, counting others', async () => {
    routeRequests();

    const result = await setup().callJson('requirementyogi_getRequirement', { spaceKey: 'REQ', key: 'REQ-001' });

    expect(sentTo(READ_REQUIREMENT)[0]).toMatchObject({
      method: 'GET', path: { spaceKey: 'REQ', key: 'REQ-001' },
      query: { expand: 'description,origin,references,properties,dependencies' },
    });
    expect(result.data).toEqual({
      key: 'REQ-001', space: 'REQ', baseline: 3, status: 'active',
      description: 'The user must sign in & stay signed in',
      page: { id: '100', title: 'Login requirements' },
      properties: [{ name: 'Category', value: 'Security' }, { name: 'Owner', value: 'Ana Lopez' }],
      referredToBy: [{ id: '101', title: 'Design notes' }], pagesHidden: 1,
      jiraIssues: [{ key: 'PROJ-12', relationship: 'implements' }],
      dependsOn: [{ key: 'ENG-7', space: 'ENG', relationship: 'refines' }],
      dependenciesHidden: 5,
    });
    for (const leak of LEAKS) expect(JSON.stringify(result)).not.toMatch(leak);
  });

  it('looks dependencies up only in spaces the caller may see, by keys it checks and quotes', async () => {
    routeRequests();

    await setup().callJson('requirementyogi_getRequirement', { spaceKey: 'REQ', key: 'REQ-001' });

    expect(sentTo(SPACE).map((options) => options.path?.spaceKey)).toEqual(['REQ', 'ENG', 'HR', 'REQ']);
    const lookups = sentTo(SEARCH_REQUIREMENTS).map((options) => [options.path?.spaceKey, options.query?.q]);
    expect(lookups).toEqual([['ENG', 'key = \'ENG-7\' OR key = \'ENG-8\''], ['REQ', 'key = \'REQ-002\'']]);
    expect(sentTo(SEARCH_REQUIREMENTS).every((options) => options.query?.spaceKey === options.path?.spaceKey))
      .toBe(true);
    expect(sentTo(CQL_SEARCH).at(-1)).toMatchObject({ query: { cql: 'id in (300,301,200)' } });
  });

  it('reads a requirement in a baseline', async () => {
    routeRequests();

    await setup().callJson('requirementyogi_getRequirement', { spaceKey: 'REQ', key: 'REQ-001', baseline: 2 });

    expect(sentTo(READ_REQUIREMENT)[0].query).toMatchObject({ v: 2 });
  });

  it('answers alike for a requirement that is not there, on a page the caller may not see, or in another space',
    async () => {
      routeRequests();

      const missing = await setup().callJson('requirementyogi_getRequirement', { spaceKey: 'REQ', key: 'REQ-404' });
      const hidden = await setup().callJson('requirementyogi_getRequirement', { spaceKey: 'REQ', key: 'REQ-002' });
      const moved = await setup().callJson('requirementyogi_getRequirement', { spaceKey: 'REQ', key: 'MOVED-1' });
      const frozen = await setup().callJson('requirementyogi_getRequirement', {
        spaceKey: 'REQ', key: 'REQ-404', baseline: 7,
      });

      for (const [result, key] of [[missing, 'REQ-404'], [hidden, 'REQ-002'], [moved, 'MOVED-1']]) {
        expect(result.error).toContain(`Requirement ${key} of space REQ was not found (404), or you may not see the `
          + 'page it is defined on.');
        expect(result.error).not.toContain('installed');
      }
      expect(frozen.error).toContain('Requirement REQ-404 in baseline 7 of space REQ was not found (404)');
      expect(JSON.stringify(hidden)).not.toMatch(/must sign in|Security/);
    });

  it('refuses a key that is not a requirement key, before asking anything', async () => {
    routeRequests();

    await expect(setup().callJson('requirementyogi_getRequirement', { spaceKey: 'REQ', key: '../admin' }))
      .rejects.toThrow('Expected a requirement key such as REQ-001');
    await expect(setup().callJson('requirementyogi_getRequirement', { spaceKey: 'REQ', key: 'A\' OR key ~ \'%' }))
      .rejects.toThrow('Expected a requirement key such as REQ-001');
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('lists a space\'s baselines, naming the page each was frozen from only when the caller may see it', async () => {
    routeRequests();

    const result = await setup().callJson('requirementyogi_listBaselines', { spaceKey: 'REQ' });

    expect(sentTo(BASELINES)[0])
      .toMatchObject({ method: 'GET', path: { spaceKey: 'REQ' }, query: { expand: 'details' } });
    expect(result.data).toEqual({
      spaceKey: 'REQ',
      baselines: [
        { number: 3, name: 'Release 3', status: 'done', requirements: 42, pages: 5,
          frozen: '2026-12-01T09:00:00.000Z', comment: 'Signed off', query: 'key ~ \'REQ-%\'',
          page: { id: '100', title: 'Login requirements' } },
        { number: 2, name: 'Release 2', status: 'in_creation', requirements: 40, parentBaseline: 1 },
      ],
    });
    expect(JSON.stringify(result)).not.toContain(USER_KEY);
    for (const leak of LEAKS) expect(JSON.stringify(result)).not.toMatch(leak);
  });

  it('explains the app refusing a caller, and a missing app', async () => {
    mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
      if (options.url === BASELINES) throw failure(403, 'Forbidden');
      if (options.url === SEARCH_REQUIREMENTS) throw failure(404, 'Not Found');
      return answer(options);
    });

    const refused = await setup().callJson('requirementyogi_listBaselines', { spaceKey: 'REQ' });
    const missing = await setup().callJson('requirementyogi_searchRequirements', { spaceKey: 'REQ' });

    expect(refused.error).toContain('Requirement Yogi refused this (403)');
    expect(missing.error).toContain('Check that Requirement Yogi is installed and enabled here.');
  });
});
