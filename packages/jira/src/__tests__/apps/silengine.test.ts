import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { SIL_ENGINE_CATALOG } from '../../apps/silengine/catalog.js';
import { probeSilEngine } from '../../apps/silengine/client.js';
import {
  ALIASES, apiError, calls, CHILDREN, children, CONTENT, FIELDS, HELP_ARTICLE, HELP_SEARCH, HOME, keysAsked,
  mockedRequest, PROBE, ROOTS, routeRequests, SCRIPT, setup, TREES, USAGE,
} from './silengine-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const NODES = [
  { key: `${HOME}/onboarding.sil`, name: 'onboarding.sil', type: 'file', properties: [], children: null },
  { key: `${HOME}/listeners`, name: 'listeners', type: 'directory', properties: [], children: null },
  { key: `${HOME}/archive.sil`, name: 'archive.sil', type: 'file', properties: [], children: null },
  { name: 'no key', type: 'file' },
];

const ROUTINE = {
  id: 'routines:addComment', title: 'addComment', availability: '2.5',
  url: 'https://appfire.atlassian.net/wiki/spaces/PSJ/pages/1/addComment', parentId: null,
  keywords: ['comment', 'add'], relatedIds: ['routines:getComments'], references: null,
  sections: [
    { title: 'Syntax', type: 'CODE', body: 'addComment(issue, user, comment);' },
    { title: 'Return type', type: 'PARA', body: 'Nothing' },
    { title: 'Description', type: 'PARA', body: '<p>Adds a <b>comment</b> to the issue.</p>' },
    { title: 'Parameters', type: 'LIST', body: '', items: ['issue - the issue key', '<i>user</i> - who comments'] },
    { title: 'Example', type: 'CODE', body: null },
  ],
};

describe('SIL Engine tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(SIL_ENGINE_CATALOG.tools).sort());
    expect(Object.values(SIL_ENGINE_CATALOG.tools).every((tool) => tool.access === 'read')).toBe(true);
    expect(SIL_ENGINE_CATALOG.toolsets.silengine_scripts.default).toBe(false);
  });

  it('detects the app by a route that answers anyone signed in and reads nothing', async () => {
    routeRequests({ [PROBE]: [] });
    await expect(probeSilEngine(1000)).resolves.toEqual([]);
    expect(calls(PROBE)[0][1].query).toBeUndefined();

    routeRequests({ [PROBE]: apiError(404) });
    await expect(probeSilEngine(1000)).rejects.toMatchObject({ status: 404 });
  });

  it('lists the SIL Manager trees, leaving out a label the app has no text for', async () => {
    routeRequests({
      [TREES]: [
        { name: 'kepler.home', i18nName: 'SIL Programs' },
        { name: 'sil.scripts', i18nName: 'kr.tree.sil.scripts' },
      ],
    });

    const { data } = await setup().callJson('silengine_listScriptFiles', {});

    expect(data).toEqual({ trees: [{ tree: 'kepler.home', label: 'SIL Programs' }, { tree: 'sil.scripts' }] });
  });

  it('lists a directory, directories first and then files by name, a page at a time', async () => {
    routeRequests({ [CHILDREN]: children(NODES) });

    const { data } = await setup()
      .callJson('silengine_listScriptFiles', { tree: 'kepler.home', directory: HOME, maxResults: 2 });

    expect(data).toEqual({
      tree: 'kepler.home', directory: HOME, total: 3, startAt: 0, nextStartAt: 2,
      entries: [
        { path: `${HOME}/listeners`, name: 'listeners', type: 'directory' },
        { path: `${HOME}/archive.sil`, name: 'archive.sil', type: 'file' },
      ],
    });
    expect(keysAsked(CHILDREN)).toEqual([undefined, HOME]);
    expect(calls(CHILDREN)[1][1]).toMatchObject({ path: { tree: 'kepler.home' }, query: { key: HOME } });
  });

  it('lists the top of a tree without a key, and asks nothing for a directory without its tree', async () => {
    routeRequests({ [CHILDREN]: NODES.slice(0, 1) });

    const { data } = await setup().callJson('silengine_listScriptFiles', { tree: 'sil.scripts' });
    expect(data.entries).toEqual([{ path: `${HOME}/onboarding.sil`, name: 'onboarding.sil', type: 'file' }]);
    expect(calls(CHILDREN)[0][1].query).toEqual({ key: undefined });

    mockedRequest.mockClear();
    const refused = await setup().callJson('silengine_listScriptFiles', { directory: HOME });
    expect(refused.error).toContain('Name the tree the directory is in');
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('reads a script file as stored, with its line count and when it last changed', async () => {
    routeRequests({ [CHILDREN]: ROOTS, [CONTENT]: { text: SCRIPT, timeStamp: Date.UTC(2026, 10, 30, 9) } });

    const { data } = await setup()
      .callJson('silengine_getScriptFile', { tree: 'kepler.home', path: `${HOME}/onboarding.sil` });

    expect(data).toEqual({
      tree: 'kepler.home',
      path: `${HOME}/onboarding.sil`,
      lastModified: '2026-11-30T09:00:00.000Z',
      lineCount: 4,
      text: SCRIPT,
    });
    expect(calls(CONTENT)[0][1])
      .toMatchObject({ path: { tree: 'kepler.home' }, query: { key: `${HOME}/onboarding.sil` } });
  });

  it('explains a refusal, which the app gives anyone but an administrator, and a file it does not have', async () => {
    routeRequests({ [CHILDREN]: ROOTS, [CONTENT]: apiError(403), [TREES]: apiError(401) });
    expect((await setup().callJson('silengine_getScriptFile', { tree: 'kepler.home', path: `${HOME}/x.sil` })).error)
      .toContain('SIL Engine refused this (403): only Jira administrators may read');
    expect((await setup().callJson('silengine_listScriptFiles', {})).error).toContain('SIL Engine refused this (401)');

    // The app answers a path its tree doesn't have with an empty answer, and a 404 is taken the same way.
    for (const missing of [() => undefined, apiError(404)]) {
      routeRequests({ [CHILDREN]: ROOTS, [CONTENT]: missing });
      expect((await setup().callJson('silengine_getScriptFile', { tree: 'kepler.home', path: `${HOME}/x.sil` })).error)
        .toContain(`File ${HOME}/x.sil was not found in the SIL Manager tree kepler.home`);
    }
  });

  it('looks up the documentation by one word', async () => {
    routeRequests({
      [HELP_SEARCH]: [
        { id: 'routines:addComment', title: 'addComment' },
        { id: 'routines:getComments', title: 'getComments' },
        { title: 'no id' },
      ],
    });

    const { data } = await setup().callJson('silengine_searchHelp', { search: 'comment', maxResults: 1 });

    expect(data)
      .toEqual({ search: 'comment', total: 2, articles: [{ id: 'routines:addComment', title: 'addComment' }] });
    expect(calls(HELP_SEARCH)[0][1].query).toEqual({ q: 'comment' });
  });

  it('reads a routine\'s article, keeping code as written and turning HTML into text', async () => {
    routeRequests({ [HELP_ARTICLE]: ROUTINE });

    const { data } = await setup().callJson('silengine_getHelpArticle', { id: 'routines:addComment' });

    expect(data).toEqual({
      id: 'routines:addComment', title: 'addComment', availableSince: '2.5',
      documentation: 'https://appfire.atlassian.net/wiki/spaces/PSJ/pages/1/addComment', keywords: ['comment', 'add'],
      sections: [
        { title: 'Syntax', kind: 'code', text: 'addComment(issue, user, comment);' },
        { title: 'Return type', kind: 'para', text: 'Nothing' },
        { title: 'Description', kind: 'para', text: 'Adds a comment to the issue.' },
        { title: 'Parameters', kind: 'list', items: ['issue - the issue key', 'user - who comments'] },
      ],
      related: ['routines:getComments'],
    });
    expect(calls(HELP_ARTICLE)[0][1].query).toEqual({ id: 'routines:addComment' });
  });

  it('answers an id the documentation does not have as not found', async () => {
    routeRequests({ [HELP_ARTICLE]: { id: 'no-article', title: 'No article matches provided id', sections: [] } });

    expect((await setup().callJson('silengine_getHelpArticle', { id: 'routines:nope' })).error)
      .toContain('Help article routines:nope was not found');
  });

  it('lists the custom field aliases with the fields\' names, by search', async () => {
    routeRequests({
      [ALIASES]: { customfield_10200: ['team'], customfield_10010: ['storyPoints', 'sp'], customfield_10300: [] },
      [FIELDS]: [{ id: 'customfield_10010', name: 'Story Points' }, { id: 'customfield_10200', name: 'Team' }],
    });

    const all = await setup().callJson('silengine_getFieldAliases', {});
    expect(all.data).toEqual({
      total: 2,
      fields: [
        { fieldId: 'customfield_10010', field: 'Story Points', aliases: ['storyPoints', 'sp'] },
        { fieldId: 'customfield_10200', field: 'Team', aliases: ['team'] },
      ],
    });

    const some = await setup().callJson('silengine_getFieldAliases', { search: 'STORY' });
    expect(some.data.fields.map((field: { fieldId: string }) => field.fieldId)).toEqual(['customfield_10010']);
  });

  it('lists the aliases without names when Jira does not give its fields', async () => {
    routeRequests({ [ALIASES]: { customfield_10200: ['team'] }, [FIELDS]: apiError(403) });

    const { data } = await setup().callJson('silengine_getFieldAliases', {});

    expect(data.fields).toEqual([{ fieldId: 'customfield_10200', aliases: ['team'] }]);
  });

  it('finds where scripts use a field, in files by line and in integration points, a page at a time', async () => {
    routeRequests({
      [USAGE]: [
        {
          script: { realPath: `${HOME}/onboarding.sil`, systemFile: false, openerKey: 'kepler.home' },
          line: 12,
          integrationPointId: null,
        },
        { script: null, line: 0, integrationPointId: 'listener:3' },
        { script: { realPath: `${HOME}/lib/fields.incl`, systemFile: true, openerKey: null }, line: 4 },
        { script: null, line: 0 },
      ],
      [FIELDS]: [{ id: 'customfield_10010', name: 'Story Points' }],
    });

    const { data } = await setup()
      .callJson('silengine_findFieldUsage', { fieldId: 'customfield_10010', maxResults: 2 });

    expect(data).toEqual({
      fieldId: 'customfield_10010', field: 'Story Points', total: 3, startAt: 0, nextStartAt: 2,
      usages: [{ script: `${HOME}/onboarding.sil`, line: 12 }, { integrationPoint: 'listener:3' }],
    });
    expect(calls(USAGE)[0][1].path).toEqual({ fieldId: 'customfield_10010' });
    expect(JSON.stringify(data)).not.toContain('openerKey');

    const next = await setup().callJson('silengine_findFieldUsage', { fieldId: 'customfield_10010', startAt: 2 });
    expect(next.data.usages).toEqual([{ script: `${HOME}/lib/fields.incl`, line: 4, systemFile: true }]);
  });

  it('only ever sends GET requests', async () => {
    routeRequests({
      [TREES]: [], [CHILDREN]: children([]), [CONTENT]: { text: '' }, [HELP_SEARCH]: [], [HELP_ARTICLE]: ROUTINE,
      [ALIASES]: {}, [USAGE]: [], [FIELDS]: [],
    });
    const recorder = setup();
    await recorder.callJson('silengine_listScriptFiles', {});
    await recorder.callJson('silengine_listScriptFiles', { tree: 'kepler.home' });
    await recorder.callJson('silengine_getScriptFile', { tree: 'kepler.home', path: `${HOME}/a.sil` });
    await recorder.callJson('silengine_searchHelp', { search: 'date' });
    await recorder.callJson('silengine_getHelpArticle', { id: 'routines:addComment' });
    await recorder.callJson('silengine_getFieldAliases', {});
    await recorder.callJson('silengine_findFieldUsage', { fieldId: 'customfield_10010' });

    expect(mockedRequest.mock.calls.length).toBeGreaterThan(7);
    expect(mockedRequest.mock.calls.every((call) => call[1].method === 'GET')).toBe(true);
  });
});
