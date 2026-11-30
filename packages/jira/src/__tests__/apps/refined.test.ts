import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { REFINED_CATALOG } from '../../apps/refined/catalog.js';
import { registerRefinedReadTools } from '../../apps/refined/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
  query?: Record<string, unknown>;
}

const BASE = '/refinedtheme-jsd/1.0';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return route;
  });
}

const sent = () => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions);
const apiError = (status: number) => Object.assign(new Error(`HTTP ${status}`), { status, body: '' });

function setup() {
  const recorder = createRecordingRegistrar();
  registerRefinedReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const THEME = { id: 3, name: 'Blue', css: '.x{}' };
const PERMISSION = { type: 'group', groups: ['jira-users'], users: [{ username: 'admin' }] };
const structure = (fields: Record<string, unknown>) => ({
  id: 1, parentId: 0, position: 0, siteId: 1, theme: THEME, layout: { id: 2 }, viewPermission: PERMISSION, adminPermission: PERMISSION, ...fields,
});

const laptopDesk = structure({ id: 21, type: 'ITEM', itemType: 'JSD', dataId: 4, key: '7', name: 'IT help', url: '/plugins/servlet/desk/portal/7' });
const hrProject = structure({ id: 22, type: 'ITEM', itemType: 'JIRA', dataId: 10100, key: 'HR', name: 'People team', url: '/plugins/servlet/desk/project/HR' });
const wiki = structure({ id: 23, type: 'ITEM', itemType: 'LINK', dataId: 5, name: 'Laptop policy', url: 'https://wiki.example.com/laptops', newWindow: true });
const hardware = structure({
  id: 11, type: 'SECTION', key: 'hardware', name: 'Hardware', url: '/plugins/servlet/desk/category/hardware', isEmpty: false,
  children: [laptopDesk, wiki],
});
const emptyCategory = structure({ id: 12, type: 'SECTION', key: 'facilities', name: 'Facilities', url: '/plugins/servlet/desk/category/facilities', isEmpty: true, children: [] });
const employeeSite = structure({
  id: 1, type: 'SITE', key: 'employees', name: 'Employee portal', url: '/plugins/servlet/desk/site/employees', globalJsdSite: false, siteSwitcher: true,
  children: [hardware, hrProject, emptyCategory],
});
const defaultSite = structure({
  id: 2, siteId: 2, type: 'SITE', key: 'global', name: 'Help center', url: '/plugins/servlet/desk/site/global', globalJsdSite: true,
  children: [structure({ id: 24, siteId: 2, type: 'ITEM', itemType: 'JSD', dataId: 4, key: '7', name: 'IT help', url: '/plugins/servlet/desk/portal/7' })],
});

describe('Refined for JSM tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(REFINED_CATALOG.tools).sort());
    expect(Object.values(REFINED_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(REFINED_CATALOG.toolsets.refined_portal.default).toBe(false);
  });

  it('lists sites without their themes or permissions, marking the default one', async () => {
    routeRequests({ [`GET ${BASE}/site`]: [employeeSite, defaultSite] });

    const result = await setup().callJson('refined_getSites');

    expect(result.data).toEqual({
      total: 2,
      sites: [
        { name: 'Employee portal', key: 'employees', siteId: '1', url: '/plugins/servlet/desk/site/employees' },
        { name: 'Help center', key: 'global', siteId: '2', url: '/plugins/servlet/desk/site/global', default: true },
      ],
    });
    expect(JSON.stringify(result)).not.toContain('jira-users');
  });

  it('lists categories with the site that holds each, and marks the empty ones', async () => {
    routeRequests({ [`GET ${BASE}/category`]: [hardware, emptyCategory] });

    const result = await setup().callJson('refined_getCategories');

    expect(result.data).toEqual({
      total: 2,
      categories: [
        { name: 'Hardware', key: 'hardware', siteId: '1', url: '/plugins/servlet/desk/category/hardware' },
        { name: 'Facilities', key: 'facilities', siteId: '1', url: '/plugins/servlet/desk/category/facilities', empty: true },
      ],
    });
  });

  it('shows the whole portal as a tree of sites, categories, service desks, projects and links', async () => {
    routeRequests({ [`GET ${BASE}/structure/full`]: [employeeSite, defaultSite] });

    const result = await setup().callJson('refined_getSiteStructure');

    expect(result.data.sites[0]).toEqual({
      kind: 'site', name: 'Employee portal', key: 'employees', url: '/plugins/servlet/desk/site/employees',
      children: [
        {
          kind: 'category', name: 'Hardware', key: 'hardware', url: '/plugins/servlet/desk/category/hardware',
          children: [
            { kind: 'serviceDesk', name: 'IT help', serviceDeskId: '4', portalId: '7', url: '/plugins/servlet/desk/portal/7' },
            { kind: 'link', name: 'Laptop policy', url: 'https://wiki.example.com/laptops' },
          ],
        },
        { kind: 'project', name: 'People team', projectKey: 'HR', url: '/plugins/servlet/desk/project/HR' },
        { kind: 'category', name: 'Facilities', key: 'facilities', url: '/plugins/servlet/desk/category/facilities', empty: true },
      ],
    });
    expect(result.data.sites[1]).toMatchObject({ kind: 'site', name: 'Help center', default: true });
  });

  it.each(['EMPLOYEES', 'employee portal'])('picks one site by key or name in any case (%s)', async (site) => {
    routeRequests({ [`GET ${BASE}/structure/full`]: [employeeSite, defaultSite] });

    const result = await setup().callJson('refined_getSiteStructure', { site });

    expect(result.data.sites.map((node: { key: string }) => node.key)).toEqual(['employees']);
  });

  it('names the sites you may view when the one asked for is not among them', async () => {
    routeRequests({ [`GET ${BASE}/structure/full`]: [employeeSite, defaultSite] });

    const result = await setup().callJson('refined_getSiteStructure', { site: 'partners' });

    expect(result.success).toBe(false);
    expect(result.error).toContain('No site "partners" that you may view. Your sites: Employee portal (employees), Help center (global).');
  });

  it('finds where a request type appears, by its service desk\'s portal, on every site that shows that desk', async () => {
    routeRequests({
      [`GET ${BASE}/search/request-types`]: {
        result: [
          { searchScore: 1, requestType: { id: 31, portalId: 7, portalName: 'IT help', requestTypeName: 'Request a laptop', description: 'New or replacement', groups: [{ id: 1, name: 'Hardware' }] } },
          { searchScore: 0.4, requestType: { id: 31, portalId: 7, portalName: 'IT help', requestTypeName: 'Request a laptop' } },
          { searchScore: 0.3, requestType: { id: 40, portalId: 9, portalName: 'Facilities', requestTypeName: 'Book a desk', groups: [] } },
        ],
      },
      [`GET ${BASE}/structure/full`]: [employeeSite, defaultSite],
    });

    const result = await setup().callJson('refined_findInPortal', { requestType: 'new laptop' });

    expect(sent().find((options) => options.url.endsWith('/request-types'))?.query).toEqual({ query: 'new laptop', maxPlainSearch: 10, maxSmartSearch: 10 });
    expect(result.data.requestTypes).toEqual([
      {
        id: '31', name: 'Request a laptop', description: 'New or replacement', serviceDesk: 'IT help', portalId: '7', groups: ['Hardware'],
        placedIn: [
          { kind: 'serviceDesk', name: 'IT help', serviceDeskId: '4', portalId: '7', url: '/plugins/servlet/desk/portal/7', location: 'Employee portal > Hardware' },
          { kind: 'serviceDesk', name: 'IT help', serviceDeskId: '4', portalId: '7', url: '/plugins/servlet/desk/portal/7', location: 'Help center' },
        ],
      },
      { id: '40', name: 'Book a desk', serviceDesk: 'Facilities', portalId: '9', placedIn: [] },
    ]);
  });

  it('looks up one request type by id, and caps how many come back', async () => {
    routeRequests({
      [`GET ${BASE}/search/request-types`]: { result: [{ requestType: { id: 31, portalId: 7, requestTypeName: 'Request a laptop' } }] },
      [`GET ${BASE}/structure/full`]: [],
    });

    await setup().callJson('refined_findInPortal', { requestTypeId: '31', limit: 1 });

    expect(sent().find((options) => options.url.endsWith('/request-types'))?.query).toEqual({ requestTypeIds: '31', maxPlainSearch: 1, maxSmartSearch: 1 });
  });

  it.each([
    [{ serviceDeskId: '4' }, ['Employee portal > Hardware', 'Help center']],
    [{ projectKey: 'hr' }, ['Employee portal']],
    [{ name: 'LAPTOP' }, ['Employee portal > Hardware']],
    [{ name: 'hard' }, ['Employee portal']],
  ])('finds the places that match %j', async (search, locations) => {
    routeRequests({ [`GET ${BASE}/structure/full`]: [employeeSite, defaultSite] });

    const result = await setup().callJson('refined_findInPortal', search);

    expect(result.data.places.map((place: { location: string }) => place.location)).toEqual(locations);
    expect(result.data.total).toBe(locations.length);
  });

  it.each([
    [{}, 'Give exactly one of requestType, requestTypeId, serviceDeskId, projectKey, name.'],
    [{ name: 'IT', projectKey: 'IT' }, 'Give exactly one of requestType, requestTypeId, serviceDeskId, projectKey, name, not projectKey and name.'],
  ])('asks for exactly one thing to find (%j)', async (search, error) => {
    const result = await setup().callJson('refined_findInPortal', search);

    expect(result).toEqual({ success: false, error });
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('explains a 404 as Refined missing, and passes on Refined\'s refusal', async () => {
    routeRequests({ [`GET ${BASE}/site`]: apiError(404), [`GET ${BASE}/category`]: apiError(401) });

    const missing = await setup().callJson('refined_getSites');
    const refused = await setup().callJson('refined_getCategories');

    expect(missing.error).toContain('Check that Refined for Jira Service Management is installed');
    expect(refused.error).toContain('Refined refused this (401)');
  });
});

describe('Refined live answers', () => {
  beforeEach(() => jest.resetAllMocks());

  it('reads the request type search answered as a bare list, as Refined 4 answers it', async () => {
    routeRequests({
      [`GET ${BASE}/search/request-types`]: [{ searchScore: 0.95, requestType: { id: 8, portalId: 1, portalName: 'IT Help', requestTypeName: 'Desktop/Laptop support', groups: [{ id: 2, name: 'Computers' }] } }],
      [`GET ${BASE}/structure/full`]: [],
    });

    const result = await setup().callJson('refined_findInPortal', { requestType: 'laptop' });

    expect(result.data.requestTypes).toEqual([expect.objectContaining({ id: '8', name: 'Desktop/Laptop support', serviceDesk: 'IT Help', groups: ['Computers'] })]);
  });

  it("explains Refined's 500 for a portal the user may not view as a refusal", async () => {
    routeRequests({
      [`GET ${BASE}/search/request-types`]: Object.assign(new Error('Server Error'), { status: 500, body: { message: 'You do not have permission to view this Portal.', 'status-code': 500 } }),
      [`GET ${BASE}/structure/full`]: [],
    });

    const result = await setup().callJson('refined_findInPortal', { requestType: 'laptop' });

    expect(result.error).toBe('Refined refused this: You do not have permission to view this Portal. It shows each person the sites, categories and request types they may view.');
  });
});
