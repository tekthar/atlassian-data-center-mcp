import { createRecordingRegistrar } from '@mcp-dc/common';
import { request } from '../../jira-client/core/request.js';
import { registerAssetItReadTools } from '../../apps/assetit/read-tools.js';

/*
 * Shared by the IT Assets, License tests, which mock request.js themselves. Routes are answered by `METHOD url`, with
 * URLs before their {placeholders} are filled; an Error answer is thrown and a function is called with the request.
 * The caller is Jane Doe (JIRAUSER10); Jira shows them Ravi Patel (JIRAUSER11) too, and nobody behind JIRAUSER99; its
 * search finds HELP-1 and HELP-2 for them, and never SEC-4. Licence keys, licensees, purchase details, suppliers,
 * notes, custom fields, signatures, mail addresses and user keys appear only in the app's answers, never in the tools'.
 */
export interface RequestOptions {
  method: string; url: string; path?: Record<string, unknown>; query?: Record<string, unknown>;
}

export const mockedRequest = request as jest.Mock;
export const BASE = '/ast/1.0';
export const ME = `GET ${BASE}/permissions/user`;
export const ASSETS = `GET ${BASE}/assets`;
export const ASSET = `GET ${BASE}/assets/{id}`;
export const HISTORY = `GET ${BASE}/assets/{id}/history`;
export const LICENSES = `GET ${BASE}/licenses`;
export const LICENSE = `GET ${BASE}/licenses/{id}`;
export const ACCESSORIES = `GET ${BASE}/accessories`;
export const COMPONENTS = `GET ${BASE}/components`;
export const CONSUMABLES = `GET ${BASE}/consumables`;
export const SEARCH = 'POST /api/2/search';
export const PRIVATE_DATA =
  /@|example\.com|JIRAUSER|SECRET|PO-\d|hunter2|1299|GBP|Acme|secret-cf|base64|Licensee|Street|555|receipt/;

export const apiError = (status: number, body?: unknown) =>
  Object.assign(new Error(String(status)), { status, body });

const PEOPLE: Record<string, string> = { JIRAUSER10: 'Jane Doe', JIRAUSER11: 'Ravi Patel' };
const ISSUES: Record<string, string> = { 'HELP-1': 'Laptop screen flickers', 'HELP-2': 'Licence for the new starter' };

const user = (options: RequestOptions) => {
  const key = String(options.query?.key ?? '');
  if (!PEOPLE[key]) throw apiError(404);
  return { key, name: key.toLowerCase(), displayName: PEOPLE[key], emailAddress: `${key}@example.com` };
};
const search = (options: RequestOptions & { body?: Record<string, unknown> }) => {
  const wanted = String(options.body?.jql).match(/[A-Z]+-\d+/g) ?? [];
  const issues = wanted.filter((key) => ISSUES[key])
    .map((key, index) => ({ id: String(90001 + index), key, fields: { summary: ISSUES[key] } }));
  return { issues, total: issues.length };
};

/** Jira's own routes, answered as for the caller described above. */
export const JIRA_ROUTES: Record<string, unknown> = {
  'GET /api/2/user': user, [SEARCH]: search,
  'GET /api/2/myself': { key: 'JIRAUSER10', name: 'jane', emailAddress: 'jane@example.com' },
};

export function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const all: Record<string, unknown> = { ...JIRA_ROUTES, ...routes };
    const route = all[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return typeof route === 'function' ? route(options) : route;
  });
}

export const calls = (route: string) =>
  mockedRequest.mock.calls.filter((call) => `${call[1].method} ${call[1].url}` === route);
export const appCalls = () => mockedRequest.mock.calls.filter((call) => String(call[1].url).startsWith(BASE));

export function setup(): ReturnType<typeof createRecordingRegistrar> {
  const recorder = createRecordingRegistrar();
  registerAssetItReadTools(recorder.registrar, {
    instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25,
  });
  return recorder;
}

/** What the app lets someone do: view every asset, or only those checked out to them. */
export const VIEWER = { isAdmin: false, permissions: { asset: ['view', 'edit'], license: ['view'], inventory: [1] } };
export const OWN_ONLY = { isAdmin: false, permissions: { asset: ['viewAssigned'], license: [], inventory: [1] } };

const PURCHASE = {
  purchaseCost: 1299.5, purchaseCurrency: 'GBP', purchaseDate: 'Nov 20, 2026, 12:00:00 AM', orderNumber: 'PO-77881',
  supplier: { id: 9, name: 'Acme Supplies', email: 'sales@example.com' }, supplierId: 9, notes: 'BIOS password hunter2',
  directCustomFields: '[{"name":"PIN","value":"secret-cf"}]', defaultCustomFields: '[]',
  image: 'https://jira.example.com/download/asset.png',
};

export const LAPTOP = {
  ...PURCHASE, id: 5, key: 5, name: 'MacBook Pro 14', assetTag: 'IT-0005', serial: 'C02XL0GHJG5J',
  assetModel: {
    id: 2, name: 'MacBook Pro 14 (M3)', modelNumber: 'MRX33', notes: 'hunter2',
    manufacturer: { id: 1, name: 'Apple', supportEmail: 'support@example.com' },
  },
  category: { id: 3, name: 'Laptops' }, categoryName: 'Laptops', manufacturerName: 'Apple',
  statusLabel: { id: 1, name: 'Deployed', deployable: 1, notes: 'hunter2', color: '#00ff00' },
  location: { id: 4, name: 'London office', address: '1 Example Street', managerId: 3 },
  department: { id: 6, name: 'Engineering' }, inventory: { id: 1, name: 'Main inventory' },
  assignedTo: 'JIRAUSER11', assignedType: 'user', lastCheckout: 'Dec 1, 2026, 9:00:00 AM', expectedCheckin: null,
  warrantyMonths: 36, requestable: 0, nextAuditDate: 'Jun 1, 2027, 12:00:00 AM',
  lastAuditDate: 'Jun 1, 2026, 12:00:00 AM',
  checkoutCounter: 2, checkinCounter: 1, custody: [{ signature: 'base64,AAAA', userKey: 'JIRAUSER11' }],
  linkedIssues: ['HELP-1', 'SEC-4'], linkedIssueIds: [90001, 90004],
  childAssets: [{
    id: 1, assetId: 5, subAssetId: 8, notes: 'hunter2', subAsset: { id: 8, name: 'USB-C dock', assetTag: 'IT-0008' },
  }],
  licensesAsset: [{
    id: 3, licenseId: 12, assignedQty: 1, assignedTo: null, notes: 'hunter2',
    license: { id: 12, name: 'Microsoft 365', serial: 'ABCD-1234-SECRET-KEY', licenseEmail: 'licensee@example.com' },
  }],
};

export const PRINTER = {
  id: 6, name: 'Office printer', assetTag: 'IT-0006', assignedTo: '4', assignedType: 'location',
  assetLocation: { id: 2, assetId: 6, locationId: 4, notes: 'hunter2', location: { id: 4, name: 'London office' } },
  statusLabel: { id: 1, name: 'Deployed' }, requestable: 1,
};

export const DOCK = {
  id: 8, name: 'USB-C dock', assetTag: 'IT-0008', assignedTo: '5', assignedType: 'asset',
  parentAsset: { id: 1, assetId: 5, subAssetId: 8, asset: { id: 5, name: 'MacBook Pro 14', assetTag: 'IT-0005' } },
};

export const SPARE = {
  id: 9, name: 'ThinkPad X1', assetTag: 'IT-0009', assignedTo: 'JIRAUSER99', assignedType: 'user',
};

export const ASSET_HISTORY = {
  offset: 0, limit: 20, total: null, values: [
    {
      id: 21, actionType: 'checkout', itemType: 'asset', itemId: 5, itemName: 'MacBook Pro 14', targetType: 'user',
      targetId: 'JIRAUSER11', targetName: 'ravi@example.com', updatedBy: 'JIRAUSER10', note: 'hunter2',
      createdAt: 'Dec 1, 2026, 9:00:00 AM', expectedCheckin: 'Dec 31, 2026, 12:00:00 AM',
      acceptSignature: 'base64,AAAA',
      logMeta: '{"purchaseCost":1299.5}', filename: 'receipt-PO-77881.pdf',
    },
    {
      id: 20, actionType: 'update', itemType: 'asset', itemId: 5, itemName: 'MacBook Pro 14', updatedBy: 'JIRAUSER99',
      createdAt: 'Nov 20, 2026, 3:00:00 PM', logMeta: '{"serial":"old","orderNumber":"PO-77881"}',
    },
  ],
};

export const MICROSOFT = {
  ...PURCHASE, id: 12, name: 'Microsoft 365', serial: 'ABCD-1234-SECRET-KEY', licenseName: 'Licensee Person',
  licenseEmail: 'licensee@example.com', purchaseOrder: 'PO-90001', depreciate: 1,
  manufacturer: { id: 7, name: 'Microsoft', supportEmail: 'help@example.com', supportPhone: '+1 555 0100' },
  category: { id: 10, name: 'Productivity' }, department: { id: 6, name: 'Engineering' },
  inventory: { id: 1, name: 'Main inventory' }, seats: 10, licenseSeatCount: 3, available: 7,
  expirationDate: 'Dec 31, 2027, 12:00:00 AM', terminationDate: null, maintained: 1, reassignable: 0,
  linkedIssues: ['HELP-2', 'SEC-4'], type: 'License',
  licenseSeats: [
    {
      id: 1, licenseId: 12, assignedTo: 'JIRAUSER10', assignedQty: 1, notes: 'hunter2',
      license: { serial: 'ABCD-1234-SECRET-KEY' },
    },
    { id: 2, licenseId: 12, assignedTo: 'JIRAUSER99', assignedQty: 1 },
    {
      id: 3, licenseId: 12, assetId: 5, assignedQty: 1, license: { serial: 'ABCD-1234-SECRET-KEY' },
      asset: { id: 5, name: 'MacBook Pro 14', assetTag: 'IT-0005', orderNumber: 'PO-77881' },
    },
  ],
  ActionLogs: [{
    id: 31, actionType: 'checkout', itemType: 'license', itemId: 12, itemName: 'Microsoft 365', targetType: 'asset',
    targetId: '5', targetName: 'MacBook Pro 14', updatedBy: 'JIRAUSER10', createdAt: 'Dec 2, 2026, 10:00:00 AM',
    note: 'key ABCD-1234-SECRET-KEY',
  }],
};

export const CHARGER = {
  ...PURCHASE, id: 1, name: 'USB-C charger', qty: 20, available: 3, minAmt: 5, modelNumber: 'A2663',
  category: { id: 20, name: 'Chargers' }, manufacturer: { id: 21, name: 'Anker', supportEmail: 'help@example.com' },
  location: { id: 4, name: 'London office' }, department: null, inventory: { id: 1, name: 'Main inventory' },
  accessoriesUsers: [{ id: 1, assignedTo: 'JIRAUSER11' }],
};

export const KEYBOARD = {
  ...PURCHASE, id: 2, name: 'Wireless keyboard', qty: 10, available: 8, minAmt: 2,
  category: { id: 22, name: 'Keyboards' }, location: { id: 4, name: 'London office' },
};

export const TONER = { id: 3, name: 'Toner HP 26A', qty: 4, available: 4, minAmt: 0, itemNo: 'CF226A' };
