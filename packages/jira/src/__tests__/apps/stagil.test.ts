import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { STAGIL_CATALOG } from '../../apps/stagil/catalog.js';
import { registerStagilReadTools } from '../../apps/stagil/read-tools.js';
import { registerStagilWriteTools } from '../../apps/stagil/write-tools.js';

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

const BASE = '/stj/1.0/api/table';
const ROWS_URL = `${BASE}/data/customField/{customFieldId}/issue/{issueIdOrKey}`;
const TYPE = 'de.stagil.jira.stagil-table-field:stagil-table-field';

const apiError = (status: number, body: unknown) => Object.assign(new Error(`HTTP ${status}`), { status, statusText: 'Error', body });

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`] ?? routes[options.url];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

const sentTo = (url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.url === url);

function setup() {
  const recorder = createRecordingRegistrar();
  const context = { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 };
  registerStagilReadTools(recorder.registrar, context);
  registerStagilWriteTools(recorder.registrar, context);
  return recorder;
}

const FIELDS = [
  { id: 'summary', name: 'Summary', schema: { type: 'string', system: 'summary' } },
  { id: 'customfield_10200', name: 'Deployment checklist', schema: { type: 'string', custom: TYPE, customId: 10200 } },
  { id: 'customfield_10300', name: 'Costs', schema: { type: 'string', custom: TYPE, customId: 10300 } },
];

const COLUMNS = [
  { id: 41, fieldName: 'Step', fieldType: 'text', mandatory: true, readonly: false },
  { id: 42, fieldName: 'Done', fieldType: 'checkbox' },
  { id: 43, fieldName: 'Owner', fieldType: 'user_picker' },
  {
    id: 44, fieldName: 'Environment', fieldType: 'single_select',
    fieldOptions: [{ id: 7, optionValue: 'Staging' }, { id: 8, optionValue: 'Production' }, { id: 9, optionValue: 'Old', disabled: true }],
  },
  { id: 45, fieldName: 'Hours', fieldType: 'decimal_number' },
  { id: 46, fieldName: 'Cost', fieldType: 'formula', formula: '{45} * 80' },
];

const ROW = {
  orderPosition: 1, id: 501,
  'field-41': 'Back up the database', 'field-41-html': '<p>Back up the database</p>',
  'field-42': true,
  'field-43': ['JIRAUSER10100'], 'field-43-name': ['Anna Berg'], 'field-43-obj': [{ name: 'anna', displayName: 'Anna Berg' }],
  'field-44': [7], 'field-44-name': ['Staging'],
  'field-45': 2.5, 'field-46': 200,
};

const tableRoutes = (rows: unknown[] = [ROW], extra: Record<string, unknown> = {}) => ({
  '/api/2/field': FIELDS,
  '/api/2/issue/{issueIdOrKey}': { key: 'OPS-7', fields: { customfield_10200: rows } },
  [`${BASE}/customField/{customFieldId}`]: [{ id: 11200, name: 'Default configuration scheme for Deployment checklist', description: '' }],
  [`${BASE}/fields/{fieldConfigId}`]: COLUMNS,
  [`${BASE}/sum/customfield/{customFieldId}/issue/{issueIdOrKey}`]: { 'field-45': 2.5, 'field-46': 200 },
  ...extra,
});

describe('STAGIL Tables and Checklists tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool in one toolset that is off by default, with writes gated by Edit Issues', () => {
    expect(Object.keys(STAGIL_CATALOG.tools)).toHaveLength(8);
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(STAGIL_CATALOG.tools).sort());
    expect(STAGIL_CATALOG.toolsets.stagil_tables.default).toBe(false);
    for (const entry of Object.values(STAGIL_CATALOG.tools).filter((tool) => tool.access !== 'read')) {
      expect(entry.anyOfPermissions).toEqual(['EDIT_ISSUES']);
    }
    expect(STAGIL_CATALOG.tools.stagil_deleteTableRow.access).toBe('destructive');
  });

  describe('stagil_getIssueTables', () => {
    it('lists the STAGIL fields the issue has, with their columns and the select options still offered', async () => {
      routeRequests(tableRoutes());

      const result = await setup().callJson('stagil_getIssueTables', { issueKey: 'OPS-7' });

      expect(sentTo('/api/2/issue/{issueIdOrKey}')[0].query).toMatchObject({ fields: 'customfield_10200,customfield_10300' });
      expect(sentTo(`${BASE}/customField/{customFieldId}`)[0].path).toEqual({ customFieldId: 10200 });
      expect(result.data.tables).toEqual([{
        field: 'Deployment checklist', fieldId: 'customfield_10200', rowCount: 1, fieldConfigId: 11200,
        columns: [
          { id: 41, name: 'Step', type: 'text', mandatory: true },
          { id: 42, name: 'Done', type: 'checkbox' },
          { id: 43, name: 'Owner', type: 'user_picker' },
          { id: 44, name: 'Environment', type: 'single_select', options: ['Staging', 'Production'] },
          { id: 45, name: 'Hours', type: 'decimal_number' },
          { id: 46, name: 'Cost', type: 'formula', formula: '{45} * 80' },
        ],
      }]);
    });

    it('answers no tables when the instance has no STAGIL fields, without reading the issue', async () => {
      routeRequests({ '/api/2/field': FIELDS.slice(0, 1) });

      const result = await setup().callJson('stagil_getIssueTables', { issueKey: 'OPS-7' });

      expect(result.data).toEqual({ issueKey: 'OPS-7', tables: [] });
      expect(sentTo('/api/2/issue/{issueIdOrKey}')).toHaveLength(0);
    });

    it('picks the configuration whose columns the rows use, and lists the configurations when the rows can\'t tell', async () => {
      const configs = [{ id: 11200, name: 'Ops' }, { id: 11201, name: 'Dev' }];
      routeRequests(tableRoutes([ROW], {
        '/api/2/issue/{issueIdOrKey}': { fields: { customfield_10200: [ROW], customfield_10300: [] } },
        [`${BASE}/customField/{customFieldId}`]: configs,
        [`${BASE}/fields/{fieldConfigId}`]: (options: RequestOptions) => (options.path?.fieldConfigId === 11200 ? COLUMNS : [{ id: 90, fieldName: 'Item', fieldType: 'text' }]),
      }));

      const result = await setup().callJson('stagil_getIssueTables', { issueKey: 'OPS-7' });

      expect(result.data.tables[0]).toMatchObject({ field: 'Deployment checklist', fieldConfigId: 11200 });
      expect(result.data.tables[1]).toEqual({ field: 'Costs', fieldId: 'customfield_10300', rowCount: 0, configurations: configs });
    });
  });

  describe('stagil_getTableRows', () => {
    it('reads the rows with cells by column name, select and user cells by name, and the sums by column', async () => {
      routeRequests(tableRoutes());

      const result = await setup().callJson('stagil_getTableRows', { issueKey: 'OPS-7', field: 'deployment CHECKLIST' });

      expect(sentTo(`${BASE}/sum/customfield/{customFieldId}/issue/{issueIdOrKey}`)[0].path).toEqual({ customFieldId: 10200, issueIdOrKey: 'OPS-7' });
      expect(result.data.rows).toEqual([{
        id: 501, position: 1,
        values: { Step: 'Back up the database', Done: true, Owner: ['Anna Berg'], Environment: ['Staging'], Hours: 2.5, Cost: 200 },
      }]);
      expect(result.data.sums).toEqual({ Hours: 2.5, Cost: 200 });
      expect(result.data).toMatchObject({ field: 'Deployment checklist', fieldId: 'customfield_10200', fieldConfigId: 11200 });
    });

    it('finds the field by id too, and uses the configuration it is given', async () => {
      routeRequests(tableRoutes());

      await setup().callJson('stagil_getTableRows', { issueKey: 'OPS-7', field: '10200', fieldConfigId: 11300 });

      expect(sentTo(`${BASE}/customField/{customFieldId}`)).toHaveLength(0);
      expect(sentTo(`${BASE}/fields/{fieldConfigId}`)[0].path).toEqual({ fieldConfigId: 11300 });
    });

    it('names the STAGIL fields when the one asked for doesn\'t exist', async () => {
      routeRequests(tableRoutes());

      const result = await setup().callJson('stagil_getTableRows', { issueKey: 'OPS-7', field: 'Bill of materials' });

      expect(result.error).toBe('No STAGIL table field is called "Bill of materials". STAGIL fields: "Deployment checklist" (customfield_10200), "Costs" (customfield_10300).');
    });

    it('says so when the issue doesn\'t have the field', async () => {
      routeRequests(tableRoutes([], { '/api/2/issue/{issueIdOrKey}': { fields: {} } }));

      const result = await setup().callJson('stagil_getTableRows', { issueKey: 'OPS-7', field: 'Costs' });

      expect(result.error).toContain('OPS-7 has no Costs');
    });

    it('passes on STAGIL\'s own message with a 404, and explains a bare one', async () => {
      routeRequests(tableRoutes([ROW], { [`${BASE}/fields/{fieldConfigId}`]: apiError(404, { errors: ['The fields are empty.'] }) }));
      const stagilSaid = await setup().callJson('stagil_getTableRows', { issueKey: 'OPS-7', field: 'Deployment checklist' });
      routeRequests(tableRoutes([ROW], { [`${BASE}/customField/{customFieldId}`]: apiError(404, '<html>Not Found</html>') }));
      const bare = await setup().callJson('stagil_getTableRows', { issueKey: 'OPS-7', field: 'Deployment checklist' });

      expect(stagilSaid.error).toContain('STAGIL answered 404: The fields are empty.');
      expect(bare.error).toContain('that STAGIL Tables and Checklists is installed');
    });
  });

  it('reads a table\'s history in STAGIL\'s order, up to the limit', async () => {
    const entry = (author: string) => ({
      author, timestamp: '29/Nov/26 10:15 AM',
      rows: [{ rowId: '501', event: 'UPDATE', columns: [{ fieldId: 'field-42', fieldName: 'Done', oldValue: 'false', newValue: 'true', stableValue: null }] }],
    });
    routeRequests({ '/api/2/field': FIELDS, [`${BASE}/history/customField/{customFieldId}/issue/{issueIdOrKey}`]: { errors: [], histories: [entry('Anna Berg'), entry('Ben Ode')] } });

    const result = await setup().callJson('stagil_getTableHistory', { issueKey: 'OPS-7', field: 'Deployment checklist', limit: 1 });

    expect(result.data).toEqual({
      issueKey: 'OPS-7', field: 'Deployment checklist', total: 2,
      changes: [{ author: 'Anna Berg', timestamp: '29/Nov/26 10:15 AM', rows: [{ rowId: '501', event: 'UPDATE', cells: [{ column: 'Done', from: 'false', to: 'true' }] }] }],
    });
  });

  describe('changing rows', () => {
    it('adds a row from cells by column name, sending select options by name', async () => {
      routeRequests(tableRoutes([], {
        [`POST ${ROWS_URL}`]: { rowId: 502, data: { id: 502, orderPosition: 2, 'field-41': 'Smoke test', 'field-44': [8], 'field-44-name': ['Production'] } },
      }));

      const result = await setup().callJson('stagil_addTableRow', {
        issueKey: 'OPS-7', field: 'Deployment checklist', values: { step: 'Smoke test', Environment: 'Production' }, notifyUsers: false,
      });

      const [sent] = sentTo(ROWS_URL);
      expect(sent).toMatchObject({ method: 'POST', path: { customFieldId: 10200, issueIdOrKey: 'OPS-7' }, query: { notifyUsers: 'false' } });
      expect(sent.body).toEqual({ 'field-41': 'Smoke test', 'field-44-name': ['Production'] });
      expect(result.data.row).toEqual({
        id: 502, position: 2, values: { Step: 'Smoke test', Done: null, Owner: null, Environment: ['Production'], Hours: null, Cost: null },
      });
    });

    it("sends a select's option as a list, matched to the column's options in any case, since STAGIL 4.0.13 refuses one name alone", async () => {
      routeRequests(tableRoutes([], { [`POST ${ROWS_URL}`]: { rowId: 503, data: { id: 503 } } }));

      await setup().callJson('stagil_addTableRow', { issueKey: 'OPS-7', field: 'Deployment checklist', values: { Environment: 'production' } });

      expect(sentTo(ROWS_URL)[0].body).toEqual({ 'field-44-name': ['Production'] });
    });

    it("refuses an option the select column doesn't have, naming the ones it has, before calling STAGIL", async () => {
      routeRequests(tableRoutes([]));

      const result = await setup().callJson('stagil_addTableRow', { issueKey: 'OPS-7', field: 'Deployment checklist', values: { Environment: 'Mars' } });

      expect(result.error).toMatch(/^"Mars" is not an option of "Environment"\. Its options: /);
      expect(sentTo(ROWS_URL)).toHaveLength(0);
    });

    it("says a table has no checklist when STAGIL can't find one to tick", async () => {
      routeRequests(tableRoutes([ROW], {
        [`PUT ${ROWS_URL}/row/{rowId}/checklist/{checked}`]: Object.assign(new Error('Not Found'), { status: 404, body: { errorMessages: { error: 'Can not find the checklist.' } } }),
      }));

      const result = await setup().callJson('stagil_checkTableRow', { issueKey: 'OPS-7', field: 'Deployment checklist', rowId: 501, checked: true });

      expect(result.error).toContain('this table has no checklist');
    });

    it('changes the given cells and sends the others back as they were, since STAGIL empties a cell left out', async () => {
      routeRequests(tableRoutes([ROW], { [`PUT ${ROWS_URL}/row/{rowId}`]: { rowId: 501, data: { ...ROW, 'field-45': 4 } } }));

      const result = await setup().callJson('stagil_updateTableRow', { issueKey: 'OPS-7', field: 'Deployment checklist', rowId: 501, values: { Hours: 4 } });

      const [sent] = sentTo(`${ROWS_URL}/row/{rowId}`);
      expect(sent.path).toEqual({ customFieldId: 10200, issueIdOrKey: 'OPS-7', rowId: 501 });
      expect(sent.query).toBeUndefined();
      expect(sent.body).toEqual({ 'field-41': 'Back up the database', 'field-42': true, 'field-43': ['JIRAUSER10100'], 'field-44-name': ['Staging'], 'field-45': 4 });
      expect(result.data.row.values.Hours).toBe(4);
    });

    it('refuses an unknown column, a formula column and a row that isn\'t in the table, before changing anything', async () => {
      routeRequests(tableRoutes());
      const recorder = setup();

      const unknown = await recorder.callJson('stagil_updateTableRow', { issueKey: 'OPS-7', field: 'Deployment checklist', rowId: 501, values: { Server: 'db1' } });
      const formula = await recorder.callJson('stagil_addTableRow', { issueKey: 'OPS-7', field: 'Deployment checklist', values: { Cost: 10 } });
      const missing = await recorder.callJson('stagil_updateTableRow', { issueKey: 'OPS-7', field: 'Deployment checklist', rowId: 999, values: { Hours: 1 } });

      expect(unknown.error).toBe('The table has no column "Server". Its columns: "Step", "Done", "Owner", "Environment", "Hours", "Cost".');
      expect(formula.error).toBe('"Cost" is a formula column, which STAGIL works out itself.');
      expect(missing.error).toBe('Row 999 is not in Deployment checklist on OPS-7. Its rows: 501.');
      expect(sentTo(ROWS_URL)).toHaveLength(0);
      expect(sentTo(`${ROWS_URL}/row/{rowId}`)).toHaveLength(0);
    });

    it('passes on STAGIL\'s refusal when you may not edit the issue', async () => {
      const refusal = apiError(403, { errors: ['The issue is not editable or You do not have the permission EDIT_ISSUES or the CustomField does not exist on the Edit Screen.'] });
      routeRequests(tableRoutes([], { [`POST ${ROWS_URL}`]: refusal }));

      const result = await setup().callJson('stagil_addTableRow', { issueKey: 'OPS-7', field: 'Deployment checklist', values: { Step: 'x' } });

      expect(result.error).toContain('403');
      expect(JSON.stringify(result.details)).toContain('EDIT_ISSUES');
    });

    it('ticks a checklist item and deletes a row by id', async () => {
      routeRequests({ '/api/2/field': FIELDS, [`${ROWS_URL}/row/{rowId}/checklist/{checked}`]: { rowId: 501 }, [`DELETE ${ROWS_URL}/row/{rowId}`]: '' });
      const recorder = setup();

      const ticked = await recorder.callJson('stagil_checkTableRow', { issueKey: 'OPS-7', field: 'Deployment checklist', rowId: 501, checked: true });
      const deleted = await recorder.callJson('stagil_deleteTableRow', { issueKey: 'OPS-7', field: 'customfield_10200', rowId: 501, notifyUsers: true });

      expect(sentTo(`${ROWS_URL}/row/{rowId}/checklist/{checked}`)[0]).toMatchObject({
        method: 'PUT', path: { customFieldId: 10200, issueIdOrKey: 'OPS-7', rowId: 501, checked: 'true' },
      });
      expect(sentTo(`${ROWS_URL}/row/{rowId}`)[0]).toMatchObject({ method: 'DELETE', query: { notifyUsers: 'true' } });
      expect(ticked.data).toEqual({ issueKey: 'OPS-7', field: 'Deployment checklist', rowId: 501, checked: true });
      expect(deleted.data).toEqual({ issueKey: 'OPS-7', field: 'Deployment checklist', rowId: 501, deleted: true });
    });

    it('copies every table, or one field\'s, to another issue', async () => {
      routeRequests({ '/api/2/field': FIELDS, [`${BASE}/clone/issue/{fromIssueIdOrKey}/to/{toIssueIdOrKey}`]: '', [`${BASE}/clone/customField/{customFieldId}/issue/{fromIssueIdOrKey}/to/{toIssueIdOrKey}`]: '' });
      const recorder = setup();

      const all = await recorder.callJson('stagil_copyTableRows', { fromIssueKey: 'OPS-7', toIssueKey: 'OPS-8' });
      const one = await recorder.callJson('stagil_copyTableRows', { fromIssueKey: 'OPS-7', toIssueKey: 'OPS-8', field: 'Costs' });

      expect(sentTo(`${BASE}/clone/issue/{fromIssueIdOrKey}/to/{toIssueIdOrKey}`)[0]).toMatchObject({ method: 'POST', path: { fromIssueIdOrKey: 'OPS-7', toIssueIdOrKey: 'OPS-8' } });
      expect(sentTo(`${BASE}/clone/customField/{customFieldId}/issue/{fromIssueIdOrKey}/to/{toIssueIdOrKey}`)[0].path).toMatchObject({ customFieldId: 10300 });
      expect(all.data).toEqual({ fromIssueKey: 'OPS-7', toIssueKey: 'OPS-8', field: 'every STAGIL table', copied: true });
      expect(one.data.field).toBe('Costs');
    });

    it('passes on STAGIL\'s refusal to copy into tables that already have rows, and won\'t copy an issue onto itself', async () => {
      routeRequests({ '/api/2/field': FIELDS, [`${BASE}/clone/issue/{fromIssueIdOrKey}/to/{toIssueIdOrKey}`]: apiError(400, { errors: ['The CustomFields are already filled in for all'] }) });
      const recorder = setup();

      const filled = await recorder.callJson('stagil_copyTableRows', { fromIssueKey: 'OPS-7', toIssueKey: 'OPS-8' });
      const same = await recorder.callJson('stagil_copyTableRows', { fromIssueKey: 'OPS-7', toIssueKey: 'ops-7' });

      expect(JSON.stringify(filled.details)).toContain('already filled in');
      expect(same.error).toBe('fromIssueKey and toIssueKey must be different issues.');
    });
  });
});
