import { createRecordingRegistrar } from '@atlassian-dc-mcp/common';
import { request } from '../../jira-client/core/request.js';
import { JSD_EXTENSION_CATALOG } from '../../apps/jsdextension/catalog.js';
import { registerJsdExtensionReadTools } from '../../apps/jsdextension/read-tools.js';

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

const BASE = '/sp4jsd/1.0';
const PROJECT = 'GET /api/2/project/{projectIdOrKey}';

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return route;
  });
}

const sent = (url: string) => mockedRequest.mock.calls.map((call) => call[1] as RequestOptions).filter((options) => options.url === url);
const apiError = (status: number) => Object.assign(new Error(String(status)), { status });

function setup() {
  const recorder = createRecordingRegistrar();
  registerJsdExtensionReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const withProject = (routes: Record<string, unknown>) => routeRequests({ [PROJECT]: { id: '10200', key: 'SUP' }, ...routes });

describe('Extension for Jira Service Management tools', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(JSD_EXTENSION_CATALOG.tools).sort());
    expect(Object.values(JSD_EXTENSION_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(JSD_EXTENSION_CATALOG.toolsets.jsdext_portal.default).toBe(false);
  });

  describe('jsdext_getRequestTypeVisibility', () => {
    it('reads the project\'s rules by id, with the request types named, from the JSON text Gson writes', async () => {
      withProject({
        [`GET ${BASE}/visibility/requesttype`]: JSON.stringify([{
          id: 4, projectId: 10200, serviceDeskId: 3, groups: ['vip-customers'], requestTypesIds: [21, 22],
          additionalData: { requestTypes: [{ id: 21, name: 'Request a laptop' }, { id: 22, name: 'Request a phone' }], projectName: 'Support' },
        }]),
      });

      const { data } = await setup().callJson('jsdext_getRequestTypeVisibility', { projectKey: 'SUP' });

      expect(sent(`${BASE}/visibility/requesttype`)[0].query).toEqual({ projectId: '10200', withDetails: true });
      expect(data).toEqual({
        projectKey: 'SUP',
        rules: [{ id: 4, requestTypes: ['Request a laptop', 'Request a phone'], requestTypeIds: [21, 22], groups: ['vip-customers'] }],
      });
    });

    it('falls back to the ids and says when nothing is restricted', async () => {
      withProject({ [`GET ${BASE}/visibility/requesttype`]: [{ id: 5, groups: ['partners'], requestTypesIds: [30] }] });
      expect((await setup().callJson('jsdext_getRequestTypeVisibility', { projectKey: 'SUP' })).data.rules[0]).toEqual({ id: 5, requestTypes: [30], requestTypeIds: [30], groups: ['partners'] });

      withProject({ [`GET ${BASE}/visibility/requesttype`]: '[]' });
      const { data } = await setup().callJson('jsdext_getRequestTypeVisibility', { projectKey: 'SUP' });
      expect(data).toEqual({ projectKey: 'SUP', rules: [], note: 'Extension for JSM restricts none of this service desk\'s request types.' });
    });
  });

  describe('jsdext_getPortalVisibility', () => {
    const rules = [
      { id: 1, projectId: 10200, serviceDeskId: 3, groups: ['employees'] },
      { id: 2, projectId: 10300, serviceDeskId: 4, groups: ['hr'] },
    ];

    it('lists every portal rule', async () => {
      routeRequests({ [`GET ${BASE}/visibility/servicedesk`]: JSON.stringify(rules) });

      const { data } = await setup().callJson('jsdext_getPortalVisibility', {});

      expect(data.rules).toEqual(rules);
    });

    it('keeps one service desk\'s rule, looked up by project key', async () => {
      withProject({ [`GET ${BASE}/visibility/servicedesk`]: rules });

      const { data } = await setup().callJson('jsdext_getPortalVisibility', { projectKey: 'SUP' });

      expect(data).toEqual({ projectKey: 'SUP', rules: [rules[0]] });
    });
  });

  it('reads which SLAs customers see', async () => {
    withProject({
      [`GET ${BASE}/visibility/sla/{projectId}`]: [
        { id: 7, projectId: 10200, serviceDeskId: 3, slaCustomFieldId: 10500, slaName: 'Time to first response', groups: [], showOnMyRequestsList: true },
      ],
    });

    const { data } = await setup().callJson('jsdext_getSlaVisibility', { projectKey: 'SUP' });

    expect(sent(`${BASE}/visibility/sla/{projectId}`)[0].path).toEqual({ projectId: '10200' });
    expect(data.slas).toEqual([{ id: 7, sla: 'Time to first response', slaFieldId: 10500, showOnMyRequests: true }]);
  });

  it('reads which fields are shown only to some groups, or hidden from everyone', async () => {
    withProject({
      [`GET ${BASE}/jsdextender/FieldSecurityListForProject`]: [
        { id: 1, projectId: 10200, projectKey: 'SUP', requestTypeId: 21, requestTypeName: 'Request a laptop', customFieldId: 'customfield_10300', customFieldName: 'Cost center', groups: ['finance'], hideForAll: false },
        { id: 2, projectId: 10200, projectKey: 'SUP', requestTypeId: 22, requestTypeName: 'Request a phone', customFieldId: 'customfield_10301', customFieldName: 'Internal notes', groups: ['finance'], hideForAll: true },
      ],
    });

    const { data } = await setup().callJson('jsdext_getFieldVisibility', { projectKey: 'SUP' });

    expect(sent(`${BASE}/jsdextender/FieldSecurityListForProject`)[0].query).toEqual({ projectId: '10200' });
    expect(data.fields).toEqual([
      { id: 1, field: 'Cost center', fieldId: 'customfield_10300', requestType: 'Request a laptop', requestTypeId: 21, visibleOnlyTo: ['finance'] },
      { id: 2, field: 'Internal notes', fieldId: 'customfield_10301', requestType: 'Request a phone', requestTypeId: 22, hiddenFromEveryone: true },
    ]);
  });

  it('reads the dynamic forms that apply, global or the project\'s own, with what each option shows', async () => {
    const option = (optionId: number, optionName: string, relatedFields: unknown[]) =>
      ({ optionId, optionName, disabled: false, context: { id: 1, name: 'Default context' }, relatedFields });
    withProject({
      [`GET ${BASE}/dynamicform`]: [
        {
          isGlobalInUse: false,
          field: { fieldId: 'customfield_10400', fieldName: 'Device type', type: 'select' },
          global: { isEnabled: true, options: [option(1, 'Laptop', [{ fieldName: 'Ignored', fieldId: 'x' }])] },
          project: {
            isEnabled: true,
            options: [
              option(1, 'Laptop', [{ fieldId: 'customfield_10401', fieldName: 'Operating system', isRequired: true, requestTypes: [{ id: 21, name: 'Request a laptop' }] }]),
              option(2, 'Monitor', []),
            ],
          },
        },
        { isGlobalInUse: true, field: { fieldId: 'customfield_10500', fieldName: 'Urgency', type: 'radio' }, global: { isEnabled: false, options: [] } },
      ],
    });

    const { data } = await setup().callJson('jsdext_getDynamicForms', { projectKey: 'SUP' });

    expect(sent(`${BASE}/dynamicform`)[0].query).toEqual({ projectId: '10200' });
    expect(data.forms).toEqual([
      {
        field: 'Device type', fieldId: 'customfield_10400', type: 'select', form: 'project', enabled: true,
        options: [{
          option: 'Laptop', optionId: 1, context: 'Default context',
          shows: [{ field: 'Operating system', fieldId: 'customfield_10401', required: true, requestTypes: ['Request a laptop'] }],
        }],
        optionsShowingNothing: 1,
      },
      { field: 'Urgency', fieldId: 'customfield_10500', type: 'radio', form: 'global', enabled: false },
    ]);
  });

  it('explains a 404 and a refusal', async () => {
    withProject({ [`GET ${BASE}/dynamicform`]: apiError(404) });
    expect((await setup().callJson('jsdext_getDynamicForms', { projectKey: 'SUP' })).error).toContain('Extension for Jira Service Management is installed');

    withProject({ [`GET ${BASE}/jsdextender/FieldSecurityListForProject`]: apiError(401) });
    expect((await setup().callJson('jsdext_getFieldVisibility', { projectKey: 'SUP' })).error).toContain('need a licensed Jira user');
  });

  it('refuses something that is not a project key before calling', async () => {
    await expect(setup().callJson('jsdext_getSlaVisibility', { projectKey: 'SUP-1' })).rejects.toThrow();
    expect(mockedRequest).not.toHaveBeenCalled();
  });
});
