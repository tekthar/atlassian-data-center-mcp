import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { DYNAMIC_FORMS_CATALOG } from '../../apps/dynamicforms/catalog.js';
import { probeDynamicForms } from '../../apps/dynamicforms/client.js';
import { registerDynamicFormsReadTools } from '../../apps/dynamicforms/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  query?: Record<string, unknown>;
}

const FIELDS = 'GET /api/2/field';
const PERMISSIONS = 'GET /api/2/mypermissions';
const CONTEXTS = 'GET /dfcfg/1.0/configuration/contexts';
const SELECT = 'GET /dfcfg/1.0/configuration/select';
const TAB = 'GET /dfcfg/1.0/configuration/tab';
const GRAPH = 'GET /dfcfg/1.0/graph';
const INTEGRITY = 'GET /dfcfg/1.0/relatedfields/integrity';
const APP_ROUTES = [CONTEXTS, SELECT, TAB, GRAPH, INTEGRITY];

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

const calls = (route: string) => mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);
const appCalls = () => mockedRequest.mock.calls.filter((call) => APP_ROUTES.includes(`${call[1].method} ${call[1].url}`));
const permissions = (admin: boolean) => ({ permissions: { ADMINISTER: { key: 'ADMINISTER', havePermission: admin }, SYSTEM_ADMIN: { key: 'SYSTEM_ADMIN', havePermission: false } } });

function setup() {
  const recorder = createRecordingRegistrar();
  registerDynamicFormsReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const DF = 'com.intenso.jira.plugin.dynamic-forms:';
const JIRA_FIELDS = [
  { id: 'customfield_10100', name: 'Request kind', schema: { type: 'option', custom: `${DF}dynamic-select-customfield`, customId: 10100 } },
  { id: 'customfield_10200', name: 'Tabs', schema: { type: 'string', custom: `${DF}tabs-visibility`, customId: 10200 } },
  { id: 'customfield_10300', name: 'Region', schema: { type: 'option', custom: `${DF}mapping-select`, customId: 10300 } },
  { id: 'customfield_10400', name: 'Severity', schema: { type: 'option', custom: 'com.atlassian.jira.plugin.system.customfieldtypes:select' } },
  { id: 'summary', name: 'Summary', schema: { type: 'string', system: 'summary' } },
];

const selectRules = (contextId: number, contextName: string) => ({
  customFieldId: 10100, contextId, contextName, customFieldName: 'Request kind', presentInJira: true,
  contexts: [{ id: 10500, name: 'Default' }, { id: 10501, name: 'Support projects' }],
  configuration: {
    options: [
      { id: 1, name: 'Hardware', defaultValue: true, isDisabled: false, contextId, options: [], fields: [
        { entityId: 7, optionId: 1, id: '10101', fullId: 'customfield_10101', name: 'Serial number', required: true, tooltipMessage: 'On the back of the device', validationMessage: 'Give the serial number', presentInJira: true, preserveDefault: false },
        { entityId: 8, optionId: 1, id: 'duedate', fullId: 'duedate', name: 'Due date', required: false, presentInJira: true },
      ] },
      { id: 2, name: 'Software', defaultValue: false, isDisabled: false, contextId, options: [], fields: [] },
      { id: 3, name: 'Legacy', defaultValue: false, isDisabled: true, contextId, options: [], fields: [] },
    ],
    allOptions: [],
  },
  relatedFields: [{ id: 'customfield_10101', name: 'Serial number', requiredType: true }],
  settings: { customFieldId: 10100, contextId, emptyValue: true, preserveValue: false, preserveOnEditAndTransition: true, autocomplete: false, width: 300 },
});

describe('Dynamic Forms tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(DYNAMIC_FORMS_CATALOG.tools).sort());
    expect(Object.values(DYNAMIC_FORMS_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(DYNAMIC_FORMS_CATALOG.toolsets.dynamicforms_rules.default).toBe(false);
  });

  it('detects the app by the global switches every issue form reads', async () => {
    routeRequests({ 'GET /dfcfg/1.0/global-configuration': { useStatistics: true, useTabsRequired: false, useMapperManualSave: false } });

    await expect(probeDynamicForms(1000)).resolves.toEqual({ useStatistics: true, useTabsRequired: false, useMapperManualSave: false });
    expect(mockedRequest.mock.calls[0][1]).toMatchObject({ method: 'GET', url: '/dfcfg/1.0/global-configuration' });
  });

  it('lists the Dynamic Forms fields from Jira\'s field list, with the tool that reads their rules', async () => {
    routeRequests({ [FIELDS]: JIRA_FIELDS });

    const { data } = await setup().callJson('dynamicforms_getFields', {});

    expect(data).toEqual({ total: 3, fields: [
      { id: 'customfield_10100', name: 'Request kind', type: 'Select List (single choice)', rulesTool: 'dynamicforms_getVisibilityRules' },
      { id: 'customfield_10200', name: 'Tabs', type: 'Tabs Visibility Control', rulesTool: 'dynamicforms_getTabRules' },
      { id: 'customfield_10300', name: 'Region', type: 'Select Options Mapper' },
    ] });
    expect((await setup().callJson('dynamicforms_getFields', { query: 'TAB' })).data).toMatchObject({ total: 1 });
    expect(calls(PERMISSIONS)).toHaveLength(0);
  });

  it('reads a context\'s visibility rules for an administrator, leaving out options without rules', async () => {
    routeRequests({ [PERMISSIONS]: permissions(true), [SELECT]: selectRules(10501, 'Support projects') });

    const { data } = await setup().callJson('dynamicforms_getVisibilityRules', { fieldId: 'customfield_10100', contextId: 10501 });

    expect(calls(SELECT)[0][1].query).toEqual({ id: 10100, contextId: 10501 });
    expect(calls(CONTEXTS)).toHaveLength(0);
    expect(data).toEqual({ fieldId: 'customfield_10100', contexts: [{
      fieldId: 'customfield_10100', field: 'Request kind', context: { id: '10501', name: 'Support projects' },
      settings: { emptyValue: true, preserveValue: false, preserveOnEditAndTransition: true, autocomplete: false },
      options: [
        { id: '1', name: 'Hardware', default: true, shows: [
          { id: 'customfield_10101', name: 'Serial number', required: true, tooltip: 'On the back of the device', messageWhenEmpty: 'Give the serial number' },
          { id: 'duedate', name: 'Due date' },
        ] },
        { id: '3', name: 'Legacy', disabled: true },
      ],
      optionsWithoutRules: 1,
    }] });
  });

  it('reads every context of a field when none is given', async () => {
    routeRequests({
      [PERMISSIONS]: permissions(true), [CONTEXTS]: [{ id: 10500, name: 'Default' }, { id: 10501, name: 'Support projects' }],
      [SELECT]: (options: RequestOptions) => selectRules(Number(options.query?.contextId), 'Context'),
    });

    const { data } = await setup().callJson('dynamicforms_getVisibilityRules', { fieldId: '10100' });

    expect(calls(CONTEXTS)[0][1].query).toEqual({ customFieldId: 10100 });
    expect(calls(SELECT).map((call) => call[1].query.contextId)).toEqual([10500, 10501]);
    expect((data as { contexts: unknown[] }).contexts).toHaveLength(2);
  });

  it('reads at most ten contexts, and names the others', async () => {
    const contexts = Array.from({ length: 12 }, (_, index) => ({ id: 20000 + index, name: `Context ${index}` }));
    routeRequests({ [PERMISSIONS]: permissions(true), [CONTEXTS]: contexts, [SELECT]: selectRules(1, 'Context') });

    const { data } = await setup().callJson('dynamicforms_getVisibilityRules', { fieldId: 'customfield_10100' });

    expect(calls(SELECT)).toHaveLength(10);
    expect(data).toMatchObject({ contextsNotRead: [{ id: '20010', name: 'Context 10' }, { id: '20011', name: 'Context 11' }] });
  });

  it('reads tab rules with the field whose options pick the tabs', async () => {
    routeRequests({
      [PERMISSIONS]: permissions(true),
      [TAB]: {
        customFieldId: 10200, contextId: 10600, contextName: 'Default', customFieldName: 'Tabs', linkedFieldId: '10100',
        linkedFields: [{ id: 10100, name: 'Request kind' }],
        configuration: {
          options: [{ id: 1, name: 'Hardware' }],
          tabs: [{ optionName: 'Hardware', optionId: 1, tabNames: 'Device, Warranty', contextId: 10600 }, { optionName: 'Software', optionId: 2, tabNames: '["Licence"]', contextId: 10600 }],
          allTabs: [], availableTabs: [{ id: 1, name: 'Device' }, { id: 2, name: 'Warranty' }, { id: 3, name: 'Licence' }],
        },
      },
    });

    const { data } = await setup().callJson('dynamicforms_getTabRules', { fieldId: 'customfield_10200', contextId: 10600 });

    expect(calls(TAB)[0][1].query).toEqual({ id: 10200, contextId: 10600 });
    expect(data).toEqual({ fieldId: 'customfield_10200', contexts: [{
      fieldId: 'customfield_10200', field: 'Tabs', context: { id: '10600', name: 'Default' },
      linkedField: { id: '10100', name: 'Request kind' },
      rules: [{ option: 'Hardware', optionId: '1', showsTabs: ['Device', 'Warranty'] }, { option: 'Software', optionId: '2', showsTabs: ['Licence'] }],
      tabs: ['Device', 'Warranty', 'Licence'],
    }] });
  });

  it('reads the rule graph with field names on each rule', async () => {
    routeRequests({
      [PERMISSIONS]: permissions(true),
      [GRAPH]: {
        nodes: [
          { id: 'customfield_10100', name: 'Request kind', presentInJira: true },
          { id: 'customfield_10101', name: 'Serial number', presentInJira: true },
          { id: 'customfield_10102', name: 'Old field', presentInJira: false },
        ],
        edges: [
          { from: 'customfield_10100', to: 'customfield_10101', contextId: 10501, required: true, optionName: 'Hardware', validationMessage: 'Give the serial number' },
          { from: 'customfield_10101', to: 'customfield_10102', contextId: 10700, required: false, optionName: 'Other' },
        ],
        contexts: { customfield_10100: [{ id: 10501, name: 'Support projects' }] },
      },
    });

    const { data } = await setup().callJson('dynamicforms_getRuleGraph', { contextId: 10501 });

    expect(calls(GRAPH)[0][1].query).toEqual({ contextId: 10501 });
    expect(data).toEqual({ contextId: 10501, fields: [
      { id: 'customfield_10100', name: 'Request kind', contexts: [{ id: '10501', name: 'Support projects' }] },
      { id: 'customfield_10101', name: 'Serial number' },
      { id: 'customfield_10102', name: 'Old field', missingFromJira: true },
    ], rules: [
      { field: 'customfield_10100', fieldName: 'Request kind', option: 'Hardware', shows: 'customfield_10101', showsName: 'Serial number', required: true, messageWhenEmpty: 'Give the serial number', contextId: '10501' },
      { field: 'customfield_10101', fieldName: 'Serial number', option: 'Other', shows: 'customfield_10102', showsName: 'Old field', contextId: '10700' },
    ] });
  });

  it('reads the app\'s consistency check', async () => {
    routeRequests({
      [PERMISSIONS]: permissions(true),
      [INTEGRITY]: [{ entityId: 7, cfConfigId: 10501, cfOptionId: 1, relatedFieldId: 'customfield_10101', fieldConfigId: 10502, fieldConfigSchemeId: 10500 }],
    });

    const { data } = await setup().callJson('dynamicforms_getRuleProblems', {});

    expect(data).toEqual({ total: 1, problems: [{
      ruleId: '7', fieldConfigurationId: '10501', optionId: '1', showsField: 'customfield_10101', optionFieldConfigurationId: '10502', optionContextId: '10500',
    }] });
  });

  it.each([
    ['dynamicforms_getVisibilityRules', { fieldId: 'customfield_10100', contextId: 10501 }],
    ['dynamicforms_getTabRules', { fieldId: 'customfield_10200' }],
    ['dynamicforms_getRuleGraph', { contextId: 10501 }],
    ['dynamicforms_getRuleProblems', {}],
  ])('reads nothing from the app with %s for someone who isn\'t a Jira administrator', async (tool, args) => {
    routeRequests({ [PERMISSIONS]: permissions(false), [CONTEXTS]: [], [SELECT]: {}, [TAB]: {}, [GRAPH]: {}, [INTEGRITY]: [] });

    const result = await setup().callJson(tool, args);

    expect(JSON.stringify(result)).toContain('to Jira administrators only');
    expect(appCalls()).toHaveLength(0);
  });

  it('lets a system administrator read the rules', async () => {
    routeRequests({ [PERMISSIONS]: { permissions: { ADMINISTER: { havePermission: false }, SYSTEM_ADMIN: { havePermission: true } } }, [INTEGRITY]: [] });

    expect((await setup().callJson('dynamicforms_getRuleProblems', {})).data).toEqual({ total: 0, problems: [] });
  });

  it('explains a field the app doesn\'t know', async () => {
    routeRequests({ [PERMISSIONS]: permissions(true), [SELECT]: Object.assign(new Error('404'), { status: 404 }) });

    const result = await setup().callJson('dynamicforms_getVisibilityRules', { fieldId: 'customfield_99999', contextId: 1 });

    expect(JSON.stringify(result)).toContain('Field customfield_99999 in context 1 was not found (404)');
  });
});
