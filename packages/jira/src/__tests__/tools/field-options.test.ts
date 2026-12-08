import { createRecordingRegistrar } from '@mcp-dc/common';
import { registerFieldAdminTools } from '../../tools/field-admin.js';
import { apiError, inTurn, requests, routeRequests } from './request-routes.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

function setup() {
  const recorder = createRecordingRegistrar();
  registerFieldAdminTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const CONTEXTS = 'GET /internal/2/field/customfield_10200/context';
const OPTIONS = 'GET /api/2/customFields/10200/options';
const SET = 'POST /globalconfig/1/customfieldoptions/customfield_10200/setOptions';
const SEARCH = 'POST /api/2/search';

const field = { id: 'customfield_10200', name: 'Severity', schema: { type: 'option' } };
const globalContext = {
  id: 10300, name: 'Default Configuration Scheme for Severity', description: '', field, defaultValue: null, allProjects: true, projects: [],
  allIssueTypes: true, issueTypes: [], fieldConfigIds: [10400], self: 'https://jira/rest/internal/2/field/customfield_10200/context/10300',
};
const supportContext = {
  ...globalContext, id: 10301, name: 'Support', allProjects: false, projects: [{ id: '10000', key: 'SUP', name: 'Support', avatarUrls: {} }],
  allIssueTypes: false, issueTypes: [{ id: '10002', name: 'Incident', iconUrl: '/x' }], defaultValue: { id: '10501', value: 'Low' }, fieldConfigIds: [10401],
};
const option = (id: number, value: string, extra: Record<string, unknown> = {}) => ({ self: `https://jira/rest/api/2/customFieldOption/${id}`, id, value, disabled: false, ...extra });
const optionsOf = (...options: ReturnType<typeof option>[]) => ({ options, total: options.length });

const sent = () => requests().filter((options) => options.method === 'POST' && options.url.includes('setOptions'));

describe('jira field administration tools: custom field contexts and options', () => {
  beforeEach(() => jest.resetAllMocks());

  it('lists a custom field\'s contexts with the projects and issue types each applies to', async () => {
    routeRequests({ [CONTEXTS]: [globalContext, supportContext] });

    const result = await setup().callJson('jira_getCustomFieldContexts', { customFieldId: '10200' });

    expect(result.data).toEqual({
      fieldId: 'customfield_10200', fieldName: 'Severity',
      contexts: [
        { id: 10300, name: 'Default Configuration Scheme for Severity', projects: 'all', issueTypes: 'all' },
        { id: 10301, name: 'Support', projects: [{ id: '10000', key: 'SUP', name: 'Support' }], issueTypes: [{ id: '10002', name: 'Incident' }],
          defaultValue: { id: '10501', value: 'Low' } },
      ],
    });
  });

  it('reads a context\'s options for a project and issue type it applies to, disabled ones included', async () => {
    routeRequests({ [CONTEXTS]: [globalContext, supportContext], [OPTIONS]: { ...optionsOf(option(10501, 'Low'), option(10502, 'Old', { disabled: true })), total: 5 } });

    const result = await setup().callJson('jira_getCustomFieldOptions', { customFieldId: 'customfield_10200', contextId: 10301, maxResults: 2 });

    expect(requests().find((options) => options.url.endsWith('/options'))?.query).toEqual({
      projectIds: 10000, issueTypeIds: '10002', query: undefined, page: 1, maxResults: 2,
    });
    expect(result.data).toEqual({
      fieldId: 'customfield_10200', context: { id: 10301, name: 'Support' }, total: 5, page: 1, isLast: false,
      options: [{ id: 10501, value: 'Low' }, { id: 10502, value: 'Old', disabled: true }],
    });
  });

  it('asks which context when a field has several, and explains an unknown field and a refusal', async () => {
    routeRequests({ [CONTEXTS]: [globalContext, supportContext] });
    const which = await setup().callJson('jira_getCustomFieldOptions', { customFieldId: '10200' });
    expect(which.error).toContain('customfield_10200 has 2 contexts: 10300 (Default Configuration Scheme for Severity), 10301 (Support). Give contextId');

    routeRequests({ [CONTEXTS]: apiError(404, 'Not Found', { errorMessages: ['The custom field was not found.'] }) });
    expect((await setup().callJson('jira_getCustomFieldContexts', { customFieldId: '10200' })).error).toContain('Jira has no custom field customfield_10200 (404)');

    routeRequests({ [CONTEXTS]: apiError(403, 'Forbidden') });
    expect((await setup().callJson('jira_getCustomFieldContexts', { customFieldId: '10200' })).error)
      .toContain('Jira refused to read the contexts of customfield_10200 (403). Custom field contexts and options need a Jira administrator.');

    expect((await setup().callJson('jira_getCustomFieldContexts', { customFieldId: 'priority' })).error).toContain('"priority" isn\'t a custom field id');
  });

  describe('jira_replaceCustomFieldOptions', () => {
    it('sets a new field\'s options in the global context, and confirms them by reading them back', async () => {
      routeRequests({
        [CONTEXTS]: [globalContext],
        [OPTIONS]: inTurn(optionsOf(), optionsOf(option(10601, 'Low'), option(10602, 'High'))),
        [SET]: undefined,
      });

      const result = await setup().callJson('jira_replaceCustomFieldOptions', { customFieldId: '10200', options: ['Low', ' High '] });

      expect(sent()).toEqual([expect.objectContaining({
        body: { options: [{ name: 'Low' }, { name: 'High' }] }, mediaType: 'application/json', headers: { 'X-Atlassian-Token': 'no-check' },
      })]);
      expect(requests().some((options) => options.url === '/api/2/search')).toBe(false);
      expect(result.data).toEqual({
        fieldId: 'customfield_10200', context: { id: 10300, name: 'Default Configuration Scheme for Severity' },
        options: [{ id: 10601, value: 'Low' }, { id: 10602, value: 'High' }], replaced: [], issuesWithValues: 0,
      });
    });

    it('refuses while issues hold a value, and replaces a project context\'s options once issuesMayLoseValues is set', async () => {
      routeRequests({ [CONTEXTS]: [globalContext, supportContext], [OPTIONS]: optionsOf(option(10501, 'Low')), [SEARCH]: { total: 42, issues: [] } });
      const refused = await setup().callJson('jira_replaceCustomFieldOptions', { customFieldId: '10200', contextId: 10301, options: ['Low', 'High'] });
      expect(refused.error).toContain('42 issues hold a value of customfield_10200 (in any context). Replacing the options gives every option a new id');
      expect(requests().find((options) => options.url === '/api/2/search')?.body).toEqual({ jql: 'cf[10200] is not EMPTY', maxResults: 0, fields: ['id'] });
      expect(sent()).toEqual([]);

      jest.resetAllMocks();
      routeRequests({
        [CONTEXTS]: [globalContext, supportContext],
        [OPTIONS]: inTurn(optionsOf(option(10501, 'Low')), optionsOf(option(10701, 'Low'), option(10702, 'High'))),
        [SEARCH]: { total: 42, issues: [] },
        [SET]: undefined,
      });
      const result = await setup().callJson('jira_replaceCustomFieldOptions', {
        customFieldId: '10200', contextId: 10301, options: ['Low', 'High'], issuesMayLoseValues: true,
      });
      expect(sent()[0].body).toEqual({ options: [{ name: 'Low' }, { name: 'High' }], issueContext: { projectId: 10000, issueTypeId: '10002' } });
      expect(result.data).toMatchObject({ replaced: [{ id: 10501, value: 'Low' }], issuesWithValues: 42 });
    });

    it('refuses a cascading field\'s child options and a list Jira would refuse, before sending anything', async () => {
      routeRequests({ [CONTEXTS]: [globalContext], [OPTIONS]: optionsOf(option(10501, 'EMEA', { childrenIds: [10511] }), option(10511, 'Berlin')), [SEARCH]: { total: 0 } });
      const cascading = await setup().callJson('jira_replaceCustomFieldOptions', { customFieldId: '10200', options: ['EMEA'], issuesMayLoseValues: true });
      expect(cascading.error).toContain('customfield_10200 has child options (a cascading select), which this can\'t set');

      const duplicate = await setup().callJson('jira_replaceCustomFieldOptions', { customFieldId: '10200', options: ['Low', 'low'] });
      expect(duplicate.error).toContain('"low" is in the list twice (Jira ignores case). Nothing was changed.');
      expect(sent()).toEqual([]);
    });

    it('refuses when Jira can\'t search the field, passes on Jira\'s reason, and fails when reading back differs', async () => {
      routeRequests({ [CONTEXTS]: [globalContext], [OPTIONS]: optionsOf(option(10501, 'Low')), [SEARCH]: apiError(400, 'Bad Request') });
      const unsearchable = await setup().callJson('jira_replaceCustomFieldOptions', { customFieldId: '10200', options: ['Low'] });
      expect(unsearchable.error).toContain('Jira couldn\'t search the field, so issues may hold its options.');

      routeRequests({ [CONTEXTS]: [globalContext], [OPTIONS]: optionsOf(), [SET]: apiError(400, 'Bad Request', { errorMessages: ['Options can only be set for select fields.'] }) });
      const refused = await setup().callJson('jira_replaceCustomFieldOptions', { customFieldId: '10200', options: ['Low'] });
      expect(refused.error).toContain('Jira didn\'t set the options of customfield_10200: Options can only be set for select fields. Nothing was changed.');

      routeRequests({ [CONTEXTS]: [globalContext], [OPTIONS]: optionsOf(), [SET]: undefined });
      const unconfirmed = await setup().callJson('jira_replaceCustomFieldOptions', { customFieldId: '10200', options: ['Low'] });
      expect(unconfirmed.error).toContain('Jira accepted the options of customfield_10200, but reading them back gives: none.');
    });
  });
});
