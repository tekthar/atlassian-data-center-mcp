import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { ASSETS_CATALOG } from '../../apps/assets/catalog.js';
import { registerAssetsReadTools } from '../../apps/assets/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  path?: Record<string, unknown>;
  query?: Record<string, unknown>;
}

const BASE = '/assets/1.0';
const AQL = `${BASE}/aql/objects`;

type Route = unknown | ((options: RequestOptions) => unknown);

function routeRequests(routes: Record<string, Route>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[options.url];
    const answer = typeof route === 'function' ? route(options) : route;
    if (answer === undefined) throw new Error(`Unexpected request to ${options.url}`);
    if (answer instanceof Error) throw answer;
    return answer;
  });
}

const sentTo = (url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.url === url);

function setup() {
  const recorder = createRecordingRegistrar();
  registerAssetsReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const USER = { displayName: 'Anna Berg', name: 'anna', key: 'JIRAUSER10100', emailAddress: 'anna@example.com', avatarUrl: 'https://x/a.png' };
const SERVER_TYPE = { id: 7, name: 'Server', objectSchemaId: 1 };
const SERVICE = { id: 12, objectKey: 'ITSM-12', label: 'Payments API', objectType: { id: 3, name: 'Business Service' } };

const SERVER = {
  id: 101, objectKey: 'ITSM-101', label: 'web-01', objectType: SERVER_TYPE, isArchived: false,
  created: '2026-11-02T09:15:00.000Z', updated: 1764240000000,
  attributes: [
    { objectTypeAttributeId: 70, objectId: 101, objectAttributeValues: [{ value: 'web-01', displayValue: 'web-01' }] },
    { objectTypeAttributeId: 71, objectId: 101, objectAttributeValues: [{ user: USER, value: 'JIRAUSER10100', displayValue: 'Anna Berg' }] },
    { objectTypeAttributeId: 72, objectId: 101, objectAttributeValues: [{ status: { id: 1, name: 'In Service', category: 1 }, value: '1' }] },
    { objectTypeAttributeId: 73, objectId: 101, objectAttributeValues: [{ referencedObject: SERVICE, value: '12' }, { referencedObject: { id: 13, objectKey: 'ITSM-13', label: 'Checkout' } }] },
    { objectTypeAttribute: { id: 74, name: 'Notes' }, objectTypeAttributeId: 74, objectAttributeValues: [] },
  ],
};

const SERVER_TYPE_ATTRIBUTES = [
  { id: 70, name: 'Name' }, { id: 71, name: 'Owner' }, { id: 72, name: 'Status' }, { id: 73, name: 'Runs' },
];

const aqlAnswer = (objects: unknown[], total = objects.length) =>
  ({ objectEntries: objects, objectTypeAttributes: SERVER_TYPE_ATTRIBUTES, totalFilterCount: total, pageNumber: 1 });

describe('Assets (JSM CMDB) tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued read tool, in toolsets that are off by default', () => {
    const reads = Object.entries(ASSETS_CATALOG.tools).filter(([, entry]) => entry.access === 'read').map(([name]) => name);
    expect(reads).toHaveLength(7);
    expect(setup().registrar.registeredTools().sort()).toEqual(reads.sort());
    expect(Object.values(ASSETS_CATALOG.toolsets).every((toolset) => !toolset.default)).toBe(true);
  });

  it('lists the object schemas', async () => {
    routeRequests({ [`${BASE}/objectschema/list`]: { objectschemas: [
      { id: 1, name: 'IT Assets', objectSchemaKey: 'ITSM', status: 'Ok', description: '', created: '2026-01-05T10:00:00.000Z', updated: '2026-11-20T08:00:00.000Z', objectCount: 1480, archivedObjectCount: 3, objectTypeCount: 24 },
    ] } });

    const result = await setup().callJson('assets_getSchemas');

    expect(sentTo(`${BASE}/objectschema/list`)[0].method).toBe('GET');
    expect(result.data).toEqual({ schemas: [
      { id: 1, key: 'ITSM', name: 'IT Assets', status: 'Ok', objectTypeCount: 24, objectCount: 1480, updated: '2026-11-20T08:00:00.000Z' },
    ] });
  });

  const TYPES = [
    { id: 2, name: 'Hardware', abstractObjectType: true, objectCount: 0, objectSchemaId: 1, icon: { id: 5, name: 'Computer', url16: 'x' } },
    { ...SERVER_TYPE, parentObjectTypeId: 2, objectCount: 310, description: 'Physical and virtual servers', abstractObjectType: false },
  ];

  it('lists a schema\'s object types, flat, with their parents', async () => {
    routeRequests({ [`${BASE}/objectschema/{id}/objecttypes/flat`]: TYPES });

    const result = await setup().callJson('assets_getObjectTypes', { schemaId: 1 });

    expect(sentTo(`${BASE}/objectschema/{id}/objecttypes/flat`)[0]).toMatchObject({ path: { id: 1 } });
    expect(result.data).toEqual({ schemaId: 1, objectTypes: [
      { id: 2, name: 'Hardware', objectCount: 0, abstract: true },
      { id: 7, name: 'Server', description: 'Physical and virtual servers', parentId: 2, objectCount: 310 },
    ] });
  });

  it('matches object type names itself, ignoring case, since Assets\' own query matched none', async () => {
    routeRequests({ [`${BASE}/objectschema/{id}/objecttypes/flat`]: TYPES });

    const result = await setup().callJson('assets_getObjectTypes', { schemaId: 1, search: 'SERV' });

    expect(sentTo(`${BASE}/objectschema/{id}/objecttypes/flat`)[0].query).toBeUndefined();
    expect(result.data.objectTypes.map((type: { name: string }) => type.name)).toEqual(['Server']);
  });

  it('lists an object type\'s attributes with their kinds, references and cardinality', async () => {
    routeRequests({ [`${BASE}/objecttype/{id}/attributes`]: [
      { id: 69, name: 'Key', type: 0, defaultType: { id: 0, name: 'Text' }, minimumCardinality: 1, maximumCardinality: 1, editable: false, system: true },
      { id: 70, name: 'Name', label: true, type: 0, defaultType: { id: 0, name: 'Text' }, minimumCardinality: 1, maximumCardinality: 1, uniqueAttribute: true, editable: true, system: false },
      { id: 71, name: 'Owner', type: 2, minimumCardinality: 0, maximumCardinality: 1, typeValue: 'jira-users' },
      { id: 73, name: 'Runs', type: 1, referenceObjectTypeId: 3, referenceObjectType: { id: 3, name: 'Business Service' }, referenceType: { id: 4, name: 'Depends on' }, minimumCardinality: 0, maximumCardinality: -1 },
      { id: 75, name: 'Environment', type: 0, defaultType: { id: 10, name: 'Select' }, options: 'Production,Staging', maximumCardinality: 1 },
    ] });

    const result = await setup().callJson('assets_getObjectTypeAttributes', { objectTypeId: 7 });

    expect(sentTo(`${BASE}/objecttype/{id}/attributes`)[0].path).toEqual({ id: 7 });
    expect(result.data).toEqual({ objectTypeId: 7, attributes: [
      { id: 69, name: 'Key', type: 'default', valueType: 'Text', system: true },
      { id: 70, name: 'Name', type: 'default', valueType: 'Text', label: true, required: true, unique: true },
      { id: 71, name: 'Owner', type: 'user' },
      { id: 73, name: 'Runs', type: 'object reference', references: 'Business Service', referenceType: 'Depends on', multiple: true },
      { id: 75, name: 'Environment', type: 'default', valueType: 'Select', options: 'Production,Staging' },
    ] });
  });

  it('searches objects with AQL a page at a time, naming attributes and giving people by name only', async () => {
    routeRequests({ [AQL]: aqlAnswer([SERVER], 31) });

    const result = await setup().callJson('assets_searchObjects', { aql: 'objectType = Server', schemaId: 1, page: 2, perPage: 10 });

    expect(sentTo(AQL)[0].query).toEqual({
      qlQuery: 'objectType = Server', objectSchemaId: 1, page: 2, resultPerPage: 10, includeAttributes: true, includeTypeAttributes: true,
    });
    expect(result.data).toEqual({
      aql: 'objectType = Server', total: 31, page: 2, nextPage: 3,
      objects: [{
        id: 101, key: 'ITSM-101', label: 'web-01', objectType: 'Server', created: '2026-11-02T09:15:00.000Z', updated: '2025-11-27T10:40:00.000Z',
        attributes: {
          Name: 'web-01', Owner: 'Anna Berg', Status: 'In Service',
          Runs: [{ key: 'ITSM-12', label: 'Payments API' }, { key: 'ITSM-13', label: 'Checkout' }],
        },
      }],
    });
    expect(JSON.stringify(result.data)).not.toMatch(/anna@example\.com|JIRAUSER|avatar/);
  });

  it('gives the total on the last page, without a next page, and pages 25 at a time by default', async () => {
    routeRequests({ [AQL]: { objectEntries: [], totalFilterCount: 0 } });

    const result = await setup().callJson('assets_searchObjects', { aql: 'Name like nothing' });

    expect(sentTo(AQL)[0].query).toMatchObject({ page: 1, resultPerPage: 25 });
    expect(result.data).toEqual({ aql: 'Name like nothing', total: 0, page: 1, objects: [] });
  });

  it('leaves out the system attributes, which repeat the key and dates, and gives dates as ISO 8601', async () => {
    const withSystem = {
      ...SERVER,
      attributes: [
        { objectTypeAttributeId: 1, objectAttributeValues: [{ value: 'ITSM-101', displayValue: 'ITSM-101' }] },
        { objectTypeAttributeId: 3, objectAttributeValues: [{ value: '2026-11-02T09:15:00.000Z', displayValue: '02/Nov/26 12:15 PM' }] },
        { objectTypeAttributeId: 80, objectAttributeValues: [{ value: '2026-10-01', displayValue: '01/Oct/26' }] },
      ],
    };
    routeRequests({ [AQL]: { objectEntries: [withSystem], totalFilterCount: 1, objectTypeAttributes: [
      { id: 1, name: 'Key', system: true }, { id: 3, name: 'Created', system: true }, { id: 80, name: 'Last Serviced', system: false },
    ] } });

    const result = await setup().callJson('assets_searchObjects', { aql: 'Key = ITSM-101' });

    expect(result.data.objects[0].attributes).toEqual({ 'Last Serviced': '2026-10-01' });
  });

  it('refuses more than 50 objects a page', async () => {
    await expect(setup().call('assets_searchObjects', { aql: 'objectType = Server', perPage: 51 })).rejects.toThrow();
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('gets one object by key through AQL, with the objects that reference it', async () => {
    routeRequests({ [AQL]: ({ query }: RequestOptions) => (String(query?.qlQuery).startsWith('Key')
      ? aqlAnswer([SERVER])
      : { objectEntries: [{ id: 300, objectKey: 'ITSM-300', label: 'Rack A1', objectType: { name: 'Rack' }, attributes: [] }], totalFilterCount: 4 }) });

    const result = await setup().callJson('assets_getObject', { object: 'itsm-101' });

    const [byKey, inbound] = sentTo(AQL).map((options) => options.query);
    expect(byKey).toMatchObject({ qlQuery: 'Key = "ITSM-101"', resultPerPage: 1, includeAttributes: true });
    expect(inbound).toMatchObject({ qlQuery: 'object HAVING outboundReferences(objectId = 101)', resultPerPage: 25, includeAttributes: false });
    expect(sentTo(`${BASE}/object/{id}`)).toHaveLength(0);
    expect(result.data).toMatchObject({
      id: 101, key: 'ITSM-101', objectType: 'Server', attributes: { Owner: 'Anna Berg' },
      referencedBy: { total: 4, more: true, objects: [{ id: 300, key: 'ITSM-300', label: 'Rack A1', objectType: 'Rack' }] },
    });
  });

  it('gets one object by id, and still answers when Assets cannot say what references it', async () => {
    routeRequests({ [AQL]: ({ query }: RequestOptions) => (String(query?.qlQuery).startsWith('objectId')
      ? aqlAnswer([SERVER])
      : Object.assign(new Error('Bad Request'), { status: 400 })) });

    const result = await setup().callJson('assets_getObject', { object: '101' });

    expect(sentTo(AQL)[0].query).toMatchObject({ qlQuery: 'objectId = 101' });
    expect(result.data).toMatchObject({ id: 101, note: 'Assets did not say which objects reference this one.' });
    expect(result.data.referencedBy).toBeUndefined();
  });

  it('says when an object is not found, and refuses what is neither a key nor an id', async () => {
    routeRequests({ [AQL]: { objectEntries: [], totalFilterCount: 0 } });

    const result = await setup().callJson('assets_getObject', { object: 'ITSM-999' });

    expect(result.error).toContain('Object ITSM-999 was not found');
    await expect(setup().call('assets_getObject', { object: 'ITSM-1" OR Name like "' })).rejects.toThrow();
  });

  it('gets the Jira issues linked to an object, with the JQL Assets gives for the unresolved ones, decoded', async () => {
    routeRequests({
      [AQL]: aqlAnswer([SERVER]),
      [`${BASE}/objectconnectedtickets/{id}/tickets`]: { allTicketsQuery: '%28+Resolution+IS+EMPTY+%29+AND+%28+cf%5B10227%5D+IN+%28%22web-01+%28ITSM-101%29%22%29+%29', tickets: [
        { key: 'ITSM-4021', id: 20431, title: 'web-01 disk full', reporter: 'JIRAUSER10100', created: '2026-11-25T07:00:00.000Z', updated: '2026-11-26T07:00:00.000Z',
          status: { name: 'In Progress', colorName: 'yellow' }, type: { name: 'Incident', iconUrl: 'x' }, priority: { name: 'High', iconUrl: 'x' } },
        { key: 'ITSM-4000', title: 'Patch web-01', reporter: 'JIRAUSER10200', status: { name: 'Done' }, type: { name: 'Change' } },
      ] },
    });

    const result = await setup().callJson('assets_getObjectTickets', { object: 'ITSM-101', limit: 1 });

    expect(sentTo(AQL)[0].query).toMatchObject({ qlQuery: 'Key = "ITSM-101"', includeAttributes: false });
    expect(sentTo(`${BASE}/objectconnectedtickets/{id}/tickets`)[0]).toMatchObject({ path: { id: 101 }, query: { limit: 2 } });
    expect(result.data).toEqual({
      object: { id: 101, key: 'ITSM-101', label: 'web-01', objectType: 'Server' },
      unresolvedJql: '( Resolution IS EMPTY ) AND ( cf[10227] IN ("web-01 (ITSM-101)") )',
      tickets: [{ key: 'ITSM-4021', title: 'web-01 disk full', status: 'In Progress', type: 'Incident', priority: 'High', reporterKey: 'JIRAUSER10100', created: '2026-11-25T07:00:00.000Z', updated: '2026-11-26T07:00:00.000Z' }],
      more: true,
    });
  });

  it('gets an object\'s change history, newest first, naming who changed it', async () => {
    routeRequests({
      [AQL]: aqlAnswer([SERVER]),
      [`${BASE}/object/{id}/history`]: [
        { id: 9, actor: USER, affectedAttribute: 'Status', oldValue: 'Ordered', newValue: 'In Service', type: 2, created: 1764240000000, objectId: 101 },
        { id: 8, actor: USER, type: 0, created: '2026-11-02T09:15:00.000Z', objectId: 101 },
      ],
    });

    const result = await setup().callJson('assets_getObjectHistory', { object: '101' });

    expect(sentTo(`${BASE}/object/{id}/history`)[0]).toMatchObject({ path: { id: 101 }, query: { asc: false, abbreviate: true } });
    expect(result.data).toEqual({
      object: { id: 101, key: 'ITSM-101', label: 'web-01', objectType: 'Server' },
      total: 2,
      changes: [
        { at: '2025-11-27T10:40:00.000Z', by: 'Anna Berg', attribute: 'Status', from: 'Ordered', to: 'In Service' },
        { at: '2026-11-02T09:15:00.000Z', by: 'Anna Berg', event: 'created' },
      ],
    });
    expect(JSON.stringify(result.data)).not.toContain('anna@example.com');
  });

  it('explains a refusal in terms of Assets\' schema roles, and a 404 in terms of Assets being installed', async () => {
    routeRequests({ [`${BASE}/objectschema/list`]: Object.assign(new Error('Forbidden'), { status: 403 }) });
    expect((await setup().callJson('assets_getSchemas')).error).toContain('Assets refused this (403)');

    routeRequests({ [`${BASE}/objecttype/{id}/attributes`]: Object.assign(new Error('Not Found'), { status: 404 }) });
    expect((await setup().callJson('assets_getObjectTypeAttributes', { objectTypeId: 99 })).error)
      .toContain('Object type 99 was not found (404)');
  });
});
