import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { ELEMENTS_CONNECT_CATALOG } from '../../apps/elementsconnect/catalog.js';
import { probeElementsConnect } from '../../apps/elementsconnect/client.js';
import { registerElementsConnectReadTools } from '../../apps/elementsconnect/read-tools.js';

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

const RENDER = '/elements-connect/1.0';
const RUNTIME = '/elements-connect/3.0';
const VALUE = `GET ${RENDER}/customfield/{issue}/{fieldId}/{view}`;
const OPTIONS = `POST ${RUNTIME}/nFeed/field/input/options`;
const FIELDS = `GET ${RUNTIME}/nfeed/admin/fields`;
const FIELD = `GET ${RUNTIME}/nfeed/admin/fields/{customFieldId}`;
const SOURCES = `GET ${RUNTIME}/nfeed/admin/datasources`;
const JIRA_FIELDS = 'GET /api/2/field';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

const calls = (method: string, url: string) =>
  mockedRequest.mock.calls.filter((call) => (call[1] as RequestOptions).method === method && (call[1] as RequestOptions).url === url);
const sent = (method: string, url: string) => calls(method, url).map((call) => call[1] as RequestOptions);
const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

function setup() {
  const recorder = createRecordingRegistrar();
  registerElementsConnectReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const SOURCE = {
  datasourceDefinitionId: 'rest:7', name: 'CRM API', category: 'REST', responseContentType: 'JSON',
  rootUrl: 'https://svc:hunter2@crm.example.com/api?api_key=abc123&region=eu', rootPath: '/v2', subdomain: null,
};
const SECRETS = /hunter2|abc123|s3cret|tok-999/;

const summary = (id: string, name: string, extra: Record<string, unknown> = {}) => ({
  customfieldId: id, isCustomFieldMissing: false, name, description: 'Customer from the CRM', fieldType: 'STRING',
  fieldState: 'CONFIGURED', datasource: SOURCE, datasourceDefinitionId: 'rest:7', dependencies: [], cacheDuration: '5 minutes', ...extra,
});

describe('Elements Connect tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(ELEMENTS_CONNECT_CATALOG.tools).sort());
    expect(Object.values(ELEMENTS_CONNECT_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(ELEMENTS_CONNECT_CATALOG.toolsets.elementsconnect_fields.default).toBe(false);
  });

  it('detects Elements Connect with a field configuration request for no fields, which changes nothing', async () => {
    routeRequests({ [`GET ${RUNTIME}/nFeed/field/input/configuration`]: [] });

    await probeElementsConnect(1000);

    const [config, options] = calls('GET', `${RUNTIME}/nFeed/field/input/configuration`)[0];
    expect(config.BASE).toBe('https://jira.example.com/rest');
    expect(options.query).toBeUndefined();
  });

  it('finds the connected fields in Jira\'s own field list by their Elements Connect type', async () => {
    routeRequests({
      [JIRA_FIELDS]: [
        { id: 'summary', name: 'Summary', schema: { system: 'summary' } },
        { id: 'customfield_10100', name: 'Customer', searchable: true, schema: { custom: 'com.valiantys.jira.plugins.SQLFeed:nfeed-standard-customfield-type' } },
        { id: 'customfield_10101', name: 'Account manager', schema: { custom: 'com.valiantys.jira.plugins.SQLFeed:com.valiantys.jira.plugins.sqlfeed.user.customfield.type' } },
        { id: 'customfield_10102', name: 'Customer tier', schema: { custom: 'com.valiantys.jira.plugins.SQLFeed:nfeed-unplugged-customfield-type' } },
        { id: 'customfield_10103', name: 'Customer notes', schema: { custom: 'com.atlassian.jira.plugin.system.customfieldtypes:textarea' } },
      ],
    });

    const all = (await setup().callJson('elementsconnect_getConnectedFields', {})).data;
    const customers = (await setup().callJson('elementsconnect_getConnectedFields', { query: 'customer' })).data;

    expect(all).toEqual({ total: 3, fields: [
      { id: 'customfield_10100', name: 'Customer', type: 'Live text', searchable: true },
      { id: 'customfield_10101', name: 'Account manager', type: 'Live user' },
      { id: 'customfield_10102', name: 'Customer tier', type: 'Snapshot text' },
    ] });
    expect(customers.fields.map((field: { id: string }) => field.id)).toEqual(['customfield_10100', 'customfield_10102']);
  });

  it('renders a field\'s values on an issue as plain text, one per value', async () => {
    routeRequests({ [VALUE]: { displays: ['<a href="https://crm.example.com/c/42">Acme Corp</a>', '<b>Globex</b>', ''] } });

    const { data } = await setup().callJson('elementsconnect_getFieldValue', { issueKey: 'SUP-12', fieldId: '10100' });

    expect(sent('GET', `${RENDER}/customfield/{issue}/{fieldId}/{view}`)[0].path).toEqual({ issue: 'SUP-12', fieldId: 'customfield_10100', view: 'VIEW' });
    expect(data).toEqual({ issueKey: 'SUP-12', fieldId: 'customfield_10100', view: 'VIEW', total: 2, values: ['Acme Corp', 'Globex'] });
  });

  it('passes on the error Elements Connect answers with a 200, and explains a refusal', async () => {
    routeRequests({ [VALUE]: (options: RequestOptions) => {
      if (options.path?.issue === 'SEC-1') throw apiError(403);
      return { error: 'Custom field \'customfield_10103\' is not an Elements Connect custom field' };
    } });
    const tools = setup();

    const notConnected = await tools.callJson('elementsconnect_getFieldValue', { issueKey: 'SUP-12', fieldId: 'customfield_10103', view: 'REST' });
    const refused = await tools.callJson('elementsconnect_getFieldValue', { issueKey: 'SEC-1', fieldId: 'customfield_10100' });

    expect(JSON.stringify(notConnected)).toContain('Elements Connect could not render customfield_10103 on SUP-12');
    expect(JSON.stringify(notConnected)).toContain('is not an Elements Connect custom field');
    expect(JSON.stringify(refused)).toContain('Elements Connect refused this (403)');
    expect(JSON.stringify(refused)).toContain('browse the issue');
  });

  it('lists the options a field offers for an issue being edited, a page at a time', async () => {
    routeRequests({ [OPTIONS]: {
      columnNames: ['Name', 'Country'], start: 0, isHasNext: true, readonlyDisplay: null,
      options: [{ id: '42', index: 0, values: ['<b>Acme Corp</b>', 'FR'], isSelected: true }, { id: '43', index: 1, values: ['Acme Labs', 'FR'], isSelected: false }],
      selectedOptions: [{ id: '42', index: 0, values: ['Acme Corp', 'FR'], isSelected: true }],
      message: { infoMessages: [], warningMessages: ['Results were cut at 2'], errorMessages: [], criticalMessages: [] },
    } });

    const { data } = await setup().callJson('elementsconnect_searchFieldOptions', {
      fieldId: 'customfield_10100', issueKey: 'SUP-12', search: 'acme', parentValues: { customfield_10104: ['FR'] }, maxResults: 2,
    });

    expect(sent('POST', `${RUNTIME}/nFeed/field/input/options`)[0].body).toEqual({
      customFieldId: 'customfield_10100', userInput: 'acme', view: 'EDIT', startIndex: 0, length: 2,
      formData: { customfield_10104: ['FR'] }, fieldContext: { issueKeyOrId: 'SUP-12' },
    });
    expect(data).toEqual({
      fieldId: 'customfield_10100', columns: ['Name', 'Country'], startAt: 0, returned: 2, nextStartAt: 2,
      selected: [{ key: '42', values: ['Acme Corp', 'FR'], selected: true }],
      options: [{ key: '42', values: ['Acme Corp', 'FR'], selected: true }, { key: '43', values: ['Acme Labs', 'FR'] }],
      messages: { warnings: ['Results were cut at 2'] },
    });
  });

  it('asks for the options offered when creating an issue in a project, or when searching', async () => {
    routeRequests({ [OPTIONS]: { columnNames: [], options: [], selectedOptions: [], start: 5, hasNext: false, message: {} } });
    const tools = setup();

    const creating = (await tools.callJson('elementsconnect_searchFieldOptions', { fieldId: '10100', projectKey: 'SUP', issueTypeId: '10001', startAt: 5 })).data;
    await tools.callJson('elementsconnect_searchFieldOptions', { fieldId: '10100', forSearch: true });

    const [create, search] = sent('POST', `${RUNTIME}/nFeed/field/input/options`).map((options) => options.body);
    expect(create).toEqual({
      customFieldId: 'customfield_10100', userInput: '', view: 'EDIT', startIndex: 5, length: 25,
      formData: { issuetype: ['10001'] }, fieldContext: { projectKey: 'SUP' },
    });
    expect(search).toEqual(expect.objectContaining({ view: 'SEARCH', startIndex: 0, formData: {}, fieldContext: {} }));
    expect(creating).toEqual({ fieldId: 'customfield_10100', startAt: 5, returned: 0, options: [] });
  });

  it('lists the field configurations with their state, data source and dependencies, masking secrets in URLs', async () => {
    routeRequests({ [FIELDS]: [
      summary('customfield_10100', 'Customer', { dependencies: [{ id: 'customfield_10104', name: 'Country', error: null }] }),
      summary('customfield_10105', 'Region', { fieldState: 'MISSING_DATASOURCE', datasource: null, datasourceDefinitionId: 'sql:3', isCustomFieldMissing: true }),
    ] });

    const { data } = await setup().callJson('elementsconnect_getFieldConfigurations', {});

    expect(data).toEqual({ total: 2, fields: [
      {
        id: 'customfield_10100', name: 'Customer', description: 'Customer from the CRM', type: 'STRING', state: 'CONFIGURED',
        dataSource: { id: 'rest:7', name: 'CRM API', category: 'REST', responseType: 'JSON', url: 'https://***@crm.example.com/api?api_key=***&region=eu', path: '/v2' },
        dependsOn: [{ id: 'customfield_10104', name: 'Country' }], cacheDuration: '5 minutes',
      },
      expect.objectContaining({ id: 'customfield_10105', state: 'MISSING_DATASOURCE', jiraFieldMissing: true, dataSource: { id: 'sql:3' } }),
    ] });
    expect(JSON.stringify(data)).not.toMatch(SECRETS);
  });

  it('reads one field\'s configuration with its queries, templates and settings', async () => {
    const request = (query: string) => ({ query, keyIndex: '1', jsonRootPath: '$.items', jsonColumns: [{ name: 'name', path: '$.name' }], xPath: null });
    const template = { displayTemplateMode: 'CUSTOM', displayTemplate: '{1} ({2})', displayTemplateList: [], tableDisplayTemplate: [], displayValueNotFound: 'Unknown' };
    routeRequests({ [FIELD]: {
      ...summary('customfield_10100', 'Customer'),
      editViewRestModel: {
        widgetType: 'AUTOCOMPLETE', fieldRequestConfigurationRestModel: request('/customers?q=$userInput&token=tok-999'),
        fieldWidgetConfigurationRestModel: { isMultiple: true, minCharacters: 2, maxSuggestions: 20, columnSize: '200px', isHide: false, templateConfigurationRestModel: template },
      },
      displayViewRestModel: { issueView: { fieldRequestConfiguration: request('/customers/$currentCustomfieldValue'), templateConfiguration: template, maxSuggestions: 10 }, restView: {} },
      searchViewRestModel: { maxSuggestions: 15, isAlphaSort: true, minCharacters: 1, noResultLabel: 'None' },
      advancedSettingsViewRestModel: { debuggerActive: false, cacheActive: true, cacheDuration: 300, bypassJqlSecurity: true },
    } });

    const { data } = await setup().callJson('elementsconnect_getFieldConfiguration', { fieldId: '10100' });

    expect(sent('GET', `${RUNTIME}/nfeed/admin/fields/{customFieldId}`)[0].path).toEqual({ customFieldId: 'customfield_10100' });
    expect(data.edit).toEqual({
      widget: 'AUTOCOMPLETE',
      request: { query: '/customers?q=$userInput&token=***', keyColumn: '1', jsonRootPath: '$.items', jsonColumns: [{ name: 'name', path: '$.name' }] },
      template: { mode: 'CUSTOM', template: '{1} ({2})', whenNotFound: 'Unknown' }, multiple: true, minCharacters: 2, maxSuggestions: 20,
    });
    expect(data.display).toEqual({ issue: expect.objectContaining({ request: expect.objectContaining({ query: '/customers/$currentCustomfieldValue' }), maxSuggestions: 10 }) });
    expect(data.search).toEqual({ maxSuggestions: 15, alphabetical: true, minCharacters: 1 });
    expect(data.settings).toEqual({ cache: true, cacheDuration: 300, bypassJqlSecurity: true });
    expect(JSON.stringify(data)).not.toMatch(SECRETS);
  });

  it('lists the data sources without their credentials, and explains that only administrators may read them', async () => {
    routeRequests({ [SOURCES]: [SOURCE, { datasourceDefinitionId: 'sql:3', name: 'ERP', category: 'DATABASE', rootUrl: 'jdbc:postgresql://erp.example.com/erp?user=jira&password=s3cret', enabled: false }] });
    const tools = setup();

    const { data } = await tools.callJson('elementsconnect_getDataSources', {});
    routeRequests({ [FIELDS]: apiError(403) });
    const refused = await tools.callJson('elementsconnect_getFieldConfigurations', {});

    expect(data.total).toBe(2);
    expect(data.dataSources[1]).toEqual({ id: 'sql:3', name: 'ERP', category: 'DATABASE', url: 'jdbc:postgresql://erp.example.com/erp?user=jira&password=***', enabled: false });
    expect(JSON.stringify(data)).not.toMatch(SECRETS);
    expect(JSON.stringify(refused)).toContain('answers Jira administrators only');
  });
});
