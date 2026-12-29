import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { ASSETIT_CATALOG } from '../../apps/assetit/catalog.js';
import { probeAssetIt } from '../../apps/assetit/client.js';
import {
  ACCESSORIES, ASSET, ASSET_HISTORY, ASSETS, BASE, CHARGER, COMPONENTS, CONSUMABLES, DOCK, HISTORY, KEYBOARD, LAPTOP,
  LICENSE, LICENSES, ME, MICROSOFT, OWN_ONLY, PRINTER, PRIVATE_DATA, SEARCH, SPARE, TONER, VIEWER, apiError, appCalls,
  calls, routeRequests, setup,
} from './assetit-fixtures.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const LAPTOP_SUMMARY = {
  id: 5, assetTag: 'IT-0005', name: 'MacBook Pro 14', serial: 'C02XL0GHJG5J', model: 'MacBook Pro 14 (M3)',
  modelNumber: 'MRX33', category: 'Laptops', manufacturer: 'Apple', status: 'Deployed', location: 'London office',
  department: 'Engineering', inventory: 'Main inventory', checkedOutTo: { type: 'user', name: 'Ravi Patel' },
  lastCheckout: 'Dec 1, 2026, 9:00:00 AM', warrantyMonths: 36, requestable: false,
  nextAuditDate: 'Jun 1, 2027, 12:00:00 AM',
};

describe('IT Assets, License tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default, for everyone', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(ASSETIT_CATALOG.tools).sort());
    expect(Object.values(ASSETIT_CATALOG.tools).every((tool) => tool.access === 'read')).toBe(true);
    expect(Object.values(ASSETIT_CATALOG.tools).every((tool) => !tool.anyOfPermissions)).toBe(true);
    expect(ASSETIT_CATALOG.toolsets.assetit_inventory.default).toBe(false);
  });

  it('detects the app by the caller\'s own permissions, and a 404 as not installed', async () => {
    routeRequests({ [ME]: VIEWER });
    await expect(probeAssetIt(1000)).resolves.toEqual(VIEWER);

    routeRequests({ [ME]: apiError(404) });
    await expect(probeAssetIt(1000)).rejects.toMatchObject({ status: 404 });
  });

  it('lists assets with who or what has each, by display name, and without purchase details', async () => {
    routeRequests({ [ASSETS]: { offset: 0, limit: 20, total: 31, values: [LAPTOP, PRINTER, DOCK, SPARE] } });

    const { data } = await setup().callJson('assetit_listAssets', {});

    expect(data).toEqual({
      startAt: 0, total: 31, nextStartAt: 4,
      assets: [
        LAPTOP_SUMMARY,
        { id: 6, assetTag: 'IT-0006', name: 'Office printer', status: 'Deployed', requestable: true,
          checkedOutTo: { type: 'location', name: 'London office' } },
        { id: 8, assetTag: 'IT-0008', name: 'USB-C dock',
          checkedOutTo: { type: 'asset', id: 5, assetTag: 'IT-0005', name: 'MacBook Pro 14' } },
        { id: 9, assetTag: 'IT-0009', name: 'ThinkPad X1', checkedOutTo: { type: 'user' } },
      ],
    });
    expect(calls(ASSETS)[0][1].query).toEqual({ offset: 0, limit: 20 });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('sends the name, tag and serial filters, checked-out only, and the app\'s page size', async () => {
    routeRequests({ [ASSETS]: { offset: 40, limit: 20, total: null, values: Array(20).fill(PRINTER) } });

    const { data } = await setup().callJson('assetit_listAssets', {
      name: 'MacBook', assetTag: 'IT-', serial: 'C02', checkedOut: true, startAt: 40, maxResults: 15,
    });

    expect(calls(ASSETS)[0][1].query).toEqual({
      offset: 40, limit: 20, status: 'deployed', filter: '{"name":"MacBook","assetTag":"IT-","serial":"C02"}',
    });
    expect(data).toMatchObject({ startAt: 40, nextStartAt: 55 });
    expect((data as { assets: unknown[] }).assets).toHaveLength(15);
  });

  it('reads an asset with its contents, linked issues as Jira\'s search shows them, and its history', async () => {
    routeRequests({ [ASSET]: LAPTOP, [ME]: VIEWER, [HISTORY]: ASSET_HISTORY });

    const { data } = await setup().callJson('assetit_getAsset', { assetId: 5 });

    expect(data).toEqual({
      ...LAPTOP_SUMMARY, lastAuditDate: 'Jun 1, 2026, 12:00:00 AM', checkouts: 2,
      childAssets: [{ id: 8, assetTag: 'IT-0008', name: 'USB-C dock' }],
      licenses: [{ id: 12, name: 'Microsoft 365', seats: 1 }],
      linkedIssues: [{ key: 'HELP-1', summary: 'Laptop screen flickers' }], linkedIssuesHidden: 1,
      history: [
        { when: 'Dec 1, 2026, 9:00:00 AM', action: 'checkout', by: 'Jane Doe',
          item: { type: 'asset', name: 'MacBook Pro 14' }, target: { type: 'user', name: 'Ravi Patel' },
          expectedCheckin: 'Dec 31, 2026, 12:00:00 AM' },
        { when: 'Nov 20, 2026, 3:00:00 PM', action: 'update', item: { type: 'asset', name: 'MacBook Pro 14' } },
      ],
    });
    expect(calls(ASSET)[0][1].path).toEqual({ id: 5 });
    expect(calls(HISTORY)[0][1]).toMatchObject({ path: { id: 5 }, query: { offset: 0, limit: 20 } });
    expect(String(calls(SEARCH)[0][1].body.jql)).toBe('key in (HELP-1, SEC-4)');
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('gives someone who may see only their own assets those checked out to them, and nothing else', async () => {
    routeRequests({ [ASSET]: { ...LAPTOP, assignedTo: 'JIRAUSER10' }, [ME]: OWN_ONLY, [HISTORY]: ASSET_HISTORY });
    expect((await setup().callJson('assetit_getAsset', { assetId: 5 })).data)
      .toMatchObject({ id: 5, checkedOutTo: { type: 'user', name: 'Jane Doe' } });

    jest.resetAllMocks();
    routeRequests({ [ASSET]: LAPTOP, [ME]: OWN_ONLY, [HISTORY]: ASSET_HISTORY });
    expect((await setup().callJson('assetit_getAsset', { assetId: 5 })).error)
      .toContain('IT Assets, License has no asset 5, or keeps it from you.');
    expect(calls(HISTORY)).toHaveLength(0);
    expect(calls(SEARCH)).toHaveLength(0);
  });

  it('explains an asset the app doesn\'t have and its refusals, and checks the id it answers for', async () => {
    routeRequests({ [ASSET]: apiError(404) });
    expect((await setup().callJson('assetit_getAsset', { assetId: 99 })).error)
      .toContain('IT Assets, License has no asset 99, or keeps it from you (404).');

    routeRequests({ [ASSETS]: apiError(401, 'You do not have permission to do action') });
    expect((await setup().callJson('assetit_listAssets', {})).error).toContain('IT Assets, License refused this (401)');

    routeRequests({ [ASSETS]: apiError(400, 'Permission is not valid') });
    expect((await setup().callJson('assetit_listAssets', {})).error).toContain('IT Assets, License refused this (400)');

    routeRequests({ [ASSET]: { ...LAPTOP, id: 6 }, [ME]: VIEWER });
    expect((await setup().callJson('assetit_getAsset', { assetId: 5 })).error).toContain('has no asset 5');
    expect(calls(HISTORY)).toHaveLength(0);
  });

  it('lists licences with their seat counts and dates, never their keys, licensees or costs', async () => {
    routeRequests({ [LICENSES]: { offset: 0, limit: 10, total: 1, values: [MICROSOFT] } });

    const { data } = await setup().callJson('assetit_listLicenses', { name: 'Microsoft', maxResults: 5 });

    expect(data).toEqual({
      startAt: 0, total: 1,
      licenses: [{
        id: 12, name: 'Microsoft 365', manufacturer: 'Microsoft', category: 'Productivity', department: 'Engineering',
        inventory: 'Main inventory', seats: 10, seatsInUse: 3, seatsAvailable: 7,
        expirationDate: 'Dec 31, 2027, 12:00:00 AM', maintained: true, reassignable: false,
      }],
    });
    expect(calls(LICENSES)[0][1].query).toEqual({ offset: 0, limit: 10, filter: '{"name":"Microsoft"}' });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('reads a licence\'s seat holders by display name, counting people Jira doesn\'t show', async () => {
    routeRequests({ [LICENSE]: MICROSOFT });

    const { data } = await setup().callJson('assetit_getLicense', { licenseId: 12 });

    expect(data).toMatchObject({
      id: 12, name: 'Microsoft 365', seats: 10, seatsInUse: 3,
      seatHolders: [
        { person: 'Jane Doe', quantity: 1 },
        { asset: { id: 5, assetTag: 'IT-0005', name: 'MacBook Pro 14' }, quantity: 1 },
      ],
      seatHoldersHidden: 1,
      linkedIssues: [{ key: 'HELP-2', summary: 'Licence for the new starter' }], linkedIssuesHidden: 1,
      history: [{
        when: 'Dec 2, 2026, 10:00:00 AM', action: 'checkout', by: 'Jane Doe',
        item: { type: 'license', name: 'Microsoft 365' }, target: { type: 'asset', name: 'MacBook Pro 14' },
      }],
    });
    expect(calls(LICENSE)[0][1].path).toEqual({ id: 12 });
    expect(calls(ME)).toHaveLength(0);
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
  });

  it('names a licence\'s first 200 seat holders and latest 20 history entries, counting the rest', async () => {
    const seats = Array.from({ length: 201 }, (_, index) => ({ id: index, assignedTo: 'JIRAUSER11', assignedQty: 1 }));
    const logs = Array.from({ length: 25 }, (_, index) =>
      ({ id: index, actionType: 'checkout', createdAt: `${index}` }));
    routeRequests({ [LICENSE]: { ...MICROSOFT, licenseSeats: seats, ActionLogs: logs } });

    const { data } = await setup().callJson('assetit_getLicense', { licenseId: 12 });

    expect((data as { seatHolders: unknown[] }).seatHolders).toHaveLength(200);
    expect((data as { history: unknown[] }).history).toHaveLength(20);
    expect(data).toMatchObject({ seatHoldersNotListed: 1, historyNotListed: 5 });

    routeRequests({ [LICENSE]: apiError(401) });
    expect((await setup().callJson('assetit_getLicense', { licenseId: 12 })).error)
      .toContain('IT Assets, License refused this (401)');
  });

  it('lists each kind of stock from its own route, flagging items at or below their minimum', async () => {
    routeRequests({
      [ACCESSORIES]: { offset: 0, limit: 20, total: 2, values: [CHARGER, KEYBOARD] },
      [COMPONENTS]: { offset: 0, limit: 20, total: 0, values: [] },
      [CONSUMABLES]: { offset: 0, limit: 20, total: 1, values: [TONER] },
    });

    const { data } = await setup().callJson('assetit_listStock', { kind: 'accessory' });

    expect(data).toEqual({
      kind: 'accessory', startAt: 0, total: 2,
      items: [
        { id: 1, name: 'USB-C charger', category: 'Chargers', manufacturer: 'Anker', modelNumber: 'A2663',
          location: 'London office', inventory: 'Main inventory', quantity: 20, available: 3, minimum: 5,
          lowStock: true },
        { id: 2, name: 'Wireless keyboard', category: 'Keyboards', location: 'London office', quantity: 10,
          available: 8, minimum: 2, lowStock: false },
      ],
    });
    expect(JSON.stringify(data)).not.toMatch(PRIVATE_DATA);
    expect((await setup().callJson('assetit_listStock', { kind: 'component' })).data)
      .toEqual({ kind: 'component', startAt: 0, total: 0, items: [] });
    expect((await setup().callJson('assetit_listStock', { kind: 'consumable' })).data).toMatchObject({
      items: [{ id: 3, name: 'Toner HP 26A', itemNumber: 'CF226A', quantity: 4, available: 4 }],
    });
  });

  it('searches stock on the tools\' side, 200 rows at a time, by the fields given, without a total', async () => {
    routeRequests({ [ACCESSORIES]: { offset: 0, limit: 200, total: 2, values: [CHARGER, KEYBOARD] } });

    const { data } = await setup().callJson('assetit_listStock', { kind: 'accessory', search: 'Charger' });

    expect(data).toEqual({ kind: 'accessory', startAt: 0, items: [expect.objectContaining({ id: 1 })] });
    expect(calls(ACCESSORIES)[0][1].query).toEqual({ offset: 0, limit: 200 });

    const rows = Array.from({ length: 200 }, (_, index) => ({ ...KEYBOARD, id: index, name: `Keyboard ${index}` }));
    routeRequests({ [ACCESSORIES]: { offset: 0, limit: 200, values: rows } });
    expect((await setup().callJson('assetit_listStock', {
      kind: 'accessory', search: 'keyboard', startAt: 400, maxResults: 3,
    })).data).toMatchObject({ startAt: 400, nextStartAt: 403, items: [{ id: 0 }, { id: 1 }, { id: 2 }] });
    expect((await setup().callJson('assetit_listStock', { kind: 'accessory', search: 'mouse' })).data)
      .toEqual({ kind: 'accessory', startAt: 0, nextStartAt: 200, items: [] });
  });

  it('sends the app only GET requests, only to the routes it reads', async () => {
    routeRequests({
      [ASSETS]: { values: [LAPTOP] }, [ASSET]: LAPTOP, [ME]: VIEWER, [HISTORY]: ASSET_HISTORY,
      [LICENSES]: { values: [MICROSOFT] }, [LICENSE]: MICROSOFT, [ACCESSORIES]: { values: [] },
      [COMPONENTS]: { values: [] }, [CONSUMABLES]: { values: [] },
    });
    const tools = setup();
    await tools.callJson('assetit_listAssets', {});
    await tools.callJson('assetit_getAsset', { assetId: 5 });
    await tools.callJson('assetit_listLicenses', {});
    await tools.callJson('assetit_getLicense', { licenseId: 12 });
    for (const kind of ['accessory', 'component', 'consumable']) await tools.callJson('assetit_listStock', { kind });

    const routes = new Set([ASSETS, ASSET, ME, HISTORY, LICENSES, LICENSE, ACCESSORIES, COMPONENTS, CONSUMABLES]);
    expect(appCalls().every((call) => call[1].method === 'GET' && routes.has(`GET ${call[1].url}`))).toBe(true);
    expect(appCalls().every((call) => String(call[1].url).startsWith(`${BASE}/`))).toBe(true);
  });

  it('refuses ids and text that are out of range before asking anything', async () => {
    routeRequests({});
    await expect(setup().callJson('assetit_getAsset', { assetId: 0 })).rejects.toThrow();
    await expect(setup().callJson('assetit_getLicense', { licenseId: 1.5 })).rejects.toThrow();
    await expect(setup().callJson('assetit_listAssets', { maxResults: 51 })).rejects.toThrow();
    await expect(setup().callJson('assetit_listAssets', { name: 'x'.repeat(101) })).rejects.toThrow();
    await expect(setup().callJson('assetit_listStock', { kind: 'licence' })).rejects.toThrow();
    expect(appCalls()).toHaveLength(0);
  });
});
