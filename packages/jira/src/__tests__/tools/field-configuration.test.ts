import { createRecordingRegistrar } from '@mcp-dc/common';
import { FIELD_ADMIN_CATALOG, registerFieldAdminTools } from '../../tools/field-admin.js';
import { apiError, inTurn, requests, routeRequests } from './request-routes.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const CONFIG = '/internal/2/fieldConfiguration/10100';

function setup() {
  const recorder = createRecordingRegistrar();
  registerFieldAdminTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const item = (id: string, name: string, flags: Record<string, unknown> = {}) => ({
  id, name, description: '', isLocked: false, isManaged: false, required: false, hidden: false, hideable: true, requirable: true,
  rendererName: 'Default Text Renderer', screens: [{ id: 1, name: 'Default Screen', tabName: 'Field Tab', url: '/secure/admin/ConfigureFieldScreen.jspa?id=1' }],
  actions: { edit: { name: 'Edit', url: '/x' } }, ...flags,
});

const configuration = (...fields: ReturnType<typeof item>[]) => ({ configName: 'Support fields', isDefault: false, total: fields.length, fields });

const DUE = item('duedate', 'Due Date');
const SUMMARY = item('summary', 'Summary', { required: true, hideable: false, requirable: false });
const ENV = item('environment', 'Environment', { hidden: true });
const PROJECTS = { associatedProjects: [{ id: '10000', key: 'SUP', name: 'Support', avatarUrls: {} }] };

const puts = () => requests().filter((options) => options.method === 'PUT');

describe('jira field administration tools: field configurations', () => {
  beforeEach(() => jest.resetAllMocks());

  it('registers every catalogued tool, off by default and offered through the tool search', () => {
    const toolset = FIELD_ADMIN_CATALOG.toolsets.jira_admin_fields;
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(FIELD_ADMIN_CATALOG.tools).sort());
    expect(toolset.default).toBe(false);
    expect(toolset.gateway).not.toBe(false);
  });

  it('reads a field configuration a page at a time, with the projects that use it', async () => {
    routeRequests({ [`GET ${CONFIG}`]: { ...configuration(DUE, SUMMARY), total: 120 }, [`GET ${CONFIG}/projects`]: PROJECTS });

    const result = await setup().callJson('jira_getFieldConfiguration', { configurationId: 10100, query: 'due', page: 2, maxResults: 2 });

    expect(requests()[0]).toMatchObject({ method: 'GET', url: CONFIG, query: { page: 2, maxResults: 2, query: 'due' } });
    expect(result.data).toEqual({
      configurationId: 10100, name: 'Support fields', default: false, total: 120, page: 2, isLast: false,
      fields: [
        { id: 'duedate', name: 'Due Date', required: false, hidden: false, canRequire: true, canHide: true, renderer: 'Default Text Renderer',
          screens: [{ id: 1, name: 'Default Screen', tab: 'Field Tab' }] },
        expect.objectContaining({ id: 'summary', required: true, canRequire: false, canHide: false }),
      ],
      usedBy: [{ id: '10000', key: 'SUP', name: 'Support' }],
    });
  });

  it('explains an unknown configuration and a refusal', async () => {
    routeRequests({ [`GET ${CONFIG}`]: apiError(404, 'Not Found'), [`GET ${CONFIG}/projects`]: apiError(404, 'Not Found') });
    const missing = await setup().callJson('jira_getFieldConfiguration', { configurationId: 10100 });
    expect(missing.error).toContain('Jira has no field configuration 10100 (404). -1 is the default field configuration.');

    routeRequests({ [`GET /internal/2/fieldConfiguration/-1`]: apiError(403, 'Forbidden'), [`GET /internal/2/fieldConfiguration/-1/projects`]: PROJECTS });
    const refused = await setup().callJson('jira_getFieldConfiguration', { configurationId: -1 });
    expect(refused.error).toContain('Jira refused to read field configuration -1 (403). Field configurations need a Jira administrator.');
  });

  describe('jira_updateFieldConfigurationItem', () => {
    it('makes a field required with the XSRF header, and confirms it by reading the configuration back', async () => {
      routeRequests({
        [`GET ${CONFIG}`]: inTurn(configuration(DUE, SUMMARY), configuration({ ...DUE, required: true }, SUMMARY)),
        [`PUT ${CONFIG}/duedate/require/true`]: { required: true, hidden: false },
      });

      const result = await setup().callJson('jira_updateFieldConfigurationItem', { configurationId: 10100, fieldId: 'duedate', required: true });

      expect(puts()).toEqual([expect.objectContaining({ url: `${CONFIG}/duedate/require/true`, headers: { 'X-Atlassian-Token': 'no-check' } })]);
      expect(requests().filter((options) => options.method === 'GET').map((options) => options.query)).toEqual([
        { page: 1, maxResults: 1000, query: '' }, { page: 1, maxResults: 1000, query: '' },
      ]);
      expect(result.data).toMatchObject({ configurationId: 10100, configurationName: 'Support fields', changed: true, field: { id: 'duedate', required: true } });
    });

    it('shows a hidden field before making it required, and sends nothing when the field is already so', async () => {
      routeRequests({
        [`GET ${CONFIG}`]: inTurn(configuration(ENV), configuration({ ...ENV, hidden: false, required: true })),
        [`PUT ${CONFIG}/environment/hide/false`]: { required: false, hidden: false },
        [`PUT ${CONFIG}/environment/require/true`]: { required: true, hidden: false },
      });
      await setup().callJson('jira_updateFieldConfigurationItem', { configurationId: 10100, fieldId: 'environment', required: true, hidden: false });
      expect(puts().map((options) => options.url)).toEqual([`${CONFIG}/environment/hide/false`, `${CONFIG}/environment/require/true`]);

      jest.resetAllMocks();
      routeRequests({ [`GET ${CONFIG}`]: configuration(DUE) });
      const unchanged = await setup().callJson('jira_updateFieldConfigurationItem', { configurationId: 10100, fieldId: 'duedate', hidden: false });
      expect(puts()).toEqual([]);
      expect(unchanged.data).toMatchObject({ changed: false, note: 'The field was already like this; nothing was sent.' });
    });

    it.each([
      [{ fieldId: 'summary', hidden: true }, 'Summary (summary) can\'t be hidden: Jira always shows it. Nothing was changed.'],
      [{ fieldId: 'summary', required: false }, 'Summary (summary) can\'t be made optional in a field configuration: Jira always requires it.'],
      [{ fieldId: 'environment', required: true }, 'Environment (environment) is hidden. Give hidden: false as well'],
      [{ fieldId: 'duedate', required: true, hidden: true }, 'A field can\'t be required and hidden at once.'],
      [{ fieldId: 'customfield_1', hidden: true }, 'Field configuration 10100 has no field "customfield_1".'],
      [{ fieldId: 'customfield_2', hidden: true }, 'is locked by the app that manages it'],
      [{ fieldId: 'duedate' }, 'Give required, hidden or both. Nothing was changed.'],
    ])('refuses %j before sending anything', async (input, message) => {
      routeRequests({ [`GET ${CONFIG}`]: configuration(DUE, SUMMARY, ENV, item('customfield_2', 'Team', { isLocked: true, isManaged: true })) });

      const result = await setup().callJson('jira_updateFieldConfigurationItem', { configurationId: 10100, ...input });

      expect(result.error).toContain(message);
      expect(puts()).toEqual([]);
    });

    it('passes on a bare 400, and fails when reading back doesn\'t show the change', async () => {
      routeRequests({ [`GET ${CONFIG}`]: configuration(DUE), [`PUT ${CONFIG}/duedate/hide/true`]: apiError(400, 'Bad Request', '') });
      const refused = await setup().callJson('jira_updateFieldConfigurationItem', { configurationId: 10100, fieldId: 'duedate', hidden: true });
      expect(refused.error).toContain('Jira didn\'t change duedate in field configuration 10100: it gave no reason. Nothing was changed.');

      routeRequests({ [`GET ${CONFIG}`]: configuration(DUE), [`PUT ${CONFIG}/duedate/hide/true`]: { required: false, hidden: false } });
      const unconfirmed = await setup().callJson('jira_updateFieldConfigurationItem', { configurationId: 10100, fieldId: 'duedate', hidden: true });
      expect(unconfirmed.error).toContain('Jira accepted the change to duedate in field configuration 10100, but reading it back shows required false and hidden false.');
    });
  });
});
