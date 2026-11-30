import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { ASSETS_CATALOG } from '../../apps/assets/catalog.js';
import { registerAssetsWriteTools } from '../../apps/assets/write-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
  body?: { objectTypeId?: number; attributes?: Array<{ objectTypeAttributeId: number; objectAttributeValues: Array<{ value: string }> }> };
}

const BASE = '/assets/1.0';
const AQL = `${BASE}/aql/objects`;
const ATTRIBUTES = `${BASE}/objecttype/{id}/attributes`;
const STATUSES = `${BASE}/config/statustype`;

const SERVER_ATTRIBUTES = [
  { id: 13, name: 'Key', type: 0, system: true, editable: false, objectType: { id: 4, objectSchemaId: 1 } },
  { id: 14, name: 'Name', type: 0, system: false, editable: true, objectType: { id: 4, objectSchemaId: 1 } },
  { id: 82, name: 'Status', type: 7, system: false, editable: true, objectType: { id: 4, objectSchemaId: 1 } },
  { id: 83, name: 'Environment', type: 0, system: false, editable: true, objectType: { id: 4, objectSchemaId: 1 } },
  { id: 86, name: 'Server Owner', type: 1, system: false, editable: true, objectType: { id: 4, objectSchemaId: 1 } },
  { id: 88, name: 'Admins', type: 2, system: false, editable: true, objectType: { id: 4, objectSchemaId: 1 } },
  { id: 87, name: 'Last Serviced', type: 0, system: false, editable: true, objectType: { id: 4, objectSchemaId: 1 } },
];

const ENTRY = {
  id: 3, objectKey: 'ITSM-3', label: 'db-01', objectType: { id: 4, name: 'Servers' },
  attributes: [
    { objectTypeAttributeId: 13, objectAttributeValues: [{ value: 'ITSM-3' }] },
    { objectTypeAttributeId: 14, objectAttributeValues: [{ value: 'db-01' }] },
    { objectTypeAttributeId: 82, objectAttributeValues: [{ status: { id: 2, name: 'Running' }, value: '2' }] },
  ],
};

function route(overrides: Record<string, unknown> = {}) {
  const routes: Record<string, unknown> = {
    [AQL]: { objectEntries: [ENTRY], totalFilterCount: 1, objectTypeAttributes: SERVER_ATTRIBUTES },
    [ATTRIBUTES]: SERVER_ATTRIBUTES,
    [STATUSES]: (options: RequestOptions) => (options.query?.objectSchemaId ? [{ id: 18, name: 'Reserved' }] : [{ id: 2, name: 'Running' }, { id: 6, name: 'Stopped' }]),
    '/api/2/user': { name: 'dana', key: 'JIRAUSER10300' },
    [`${BASE}/object/create`]: { id: 3, objectKey: 'ITSM-3' },
    [`${BASE}/object/{id}`]: ENTRY,
    ...overrides,
  };
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const answer = routes[options.url];
    const value = typeof answer === 'function' ? answer(options) : answer;
    if (value === undefined) throw new Error(`Unexpected request to ${options.url}`);
    if (value instanceof Error) throw value;
    return value;
  });
}

const sentTo = (url: string) => mockedRequest.mock.calls.map(([, options]) => options as RequestOptions).filter((options) => options.url === url);

function setup() {
  const recorder = createRecordingRegistrar();
  registerAssetsWriteTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

describe('Assets write tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers the create and update tools as writes, ungated, since Assets\' own roles decide', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(['assets_createObject', 'assets_updateObject']);
    for (const name of ['assets_createObject', 'assets_updateObject']) {
      expect(ASSETS_CATALOG.tools[name]).toEqual({ toolset: 'assets_objects', access: 'write' });
    }
  });

  it('creates an object from values by attribute name, sending ids, a person\'s key and a status id, and reads it back', async () => {
    route();

    const result = await setup().callJson('assets_createObject', { objectTypeId: 4, attributes: {
      name: 'db-01', Status: 'running', 'Server Owner': 'ITSM-1', Admins: ['dana'], 'Last Serviced': '2026-11-15',
    } });

    expect(sentTo(`${BASE}/object/create`)[0].body).toEqual({ objectTypeId: 4, attributes: [
      { objectTypeAttributeId: 14, objectAttributeValues: [{ value: 'db-01' }] },
      { objectTypeAttributeId: 82, objectAttributeValues: [{ value: '2' }] },
      { objectTypeAttributeId: 86, objectAttributeValues: [{ value: 'ITSM-1' }] },
      { objectTypeAttributeId: 88, objectAttributeValues: [{ value: 'JIRAUSER10300' }] },
      { objectTypeAttributeId: 87, objectAttributeValues: [{ value: '2026-11-15' }] },
    ] });
    expect(sentTo(AQL)[0].query).toMatchObject({ qlQuery: 'Key = "ITSM-3"' });
    expect(result.data).toMatchObject({ key: 'ITSM-3', attributes: { Name: 'db-01', Status: 'Running' } });
  });

  it('updates only the attributes given, and clears one given as null', async () => {
    route();

    await setup().callJson('assets_updateObject', { object: 'ITSM-3', attributes: { Environment: 'Test', 'Last Serviced': null } });

    expect(sentTo(`${BASE}/object/{id}`)[0]).toMatchObject({ method: 'PUT', path: { id: 3 }, body: { objectTypeId: 4, attributes: [
      { objectTypeAttributeId: 83, objectAttributeValues: [{ value: 'Test' }] },
      { objectTypeAttributeId: 87, objectAttributeValues: [] },
    ] } });
  });

  it('looks statuses up in the schema\'s own list too, and refuses one Assets doesn\'t have', async () => {
    route();
    const tools = setup();

    await tools.callJson('assets_updateObject', { object: 'ITSM-3', attributes: { Status: 'Reserved' } });
    const unknown = await tools.callJson('assets_updateObject', { object: 'ITSM-3', attributes: { Status: 'Nope' } });

    expect(sentTo(`${BASE}/object/{id}`)[0].body?.attributes?.[0].objectAttributeValues).toEqual([{ value: '18' }]);
    expect(sentTo(STATUSES).map((options) => options.query?.objectSchemaId)).toContain(1);
    expect(unknown.error).toBe('Assets has no status named "Nope" for "Status".');
  });

  it('refuses an attribute the type doesn\'t have, naming the ones it does, and one Assets sets itself', async () => {
    route();
    const tools = setup();

    const unknown = await tools.callJson('assets_createObject', { objectTypeId: 4, attributes: { Colour: 'red' } });
    const system = await tools.callJson('assets_createObject', { objectTypeId: 4, attributes: { Key: 'X-1' } });

    expect(unknown.error).toBe('The object type has no attribute "Colour". Its attributes: Name, Status, Environment, Server Owner, Admins, Last Serviced.');
    expect(system.error).toBe('"Key" is set by Assets itself.');
    expect(sentTo(`${BASE}/object/create`)).toHaveLength(0);
  });

  it('names the attributes in Assets\' refusal, which keys them by id', async () => {
    route({ [`${BASE}/object/create`]: Object.assign(new Error('Bad Request'), {
      status: 400, body: { errorMessages: [], errors: { 'rlabs-insight-attribute-14': 'At least one value must be set', 'rlabs-insight-attribute-83': 'Invalid values (Staging)' } },
    }) });

    const result = await setup().callJson('assets_createObject', { objectTypeId: 4, attributes: { Environment: 'Staging' } });

    expect(result.error).toBe('Assets refused the values. Name: At least one value must be set; Environment: Invalid values (Staging)');
  });

  it('refuses an empty set of attributes before calling Assets', async () => {
    route();

    await expect(setup().call('assets_updateObject', { object: 'ITSM-3', attributes: {} })).rejects.toThrow('Give at least one attribute');
    expect(mockedRequest).not.toHaveBeenCalled();
  });
});
