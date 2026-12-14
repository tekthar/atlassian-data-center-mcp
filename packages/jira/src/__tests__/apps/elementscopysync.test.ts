import { createRecordingRegistrar } from '@mcp-dc/common';
import { OpenAPI } from '../../jira-client/core/OpenAPI.js';
import { request } from '../../jira-client/core/request.js';
import { COPY_SYNC_CATALOG } from '../../apps/elementscopysync/catalog.js';
import { probeCopySync } from '../../apps/elementscopysync/client.js';
import { registerCopySyncReadTools } from '../../apps/elementscopysync/read-tools.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

interface RequestOptions {
  method: string;
  url: string;
}

const APP = 'GET /exocet/1.0/exocet/admin/models';
const PERMISSIONS = 'GET /api/2/mypermissions';
const OPERATIONS = `${APP}/operations`;
const SYNCHRONISATIONS = `${APP}/synchronisations`;
const FIELD_MAPPINGS = `${APP}/mappings/jira`;
const PAGE_MAPPINGS = `${APP}/mappings/confluence`;
const DATA_PANELS = `${APP}/datapanels`;
const CONFLUENCE_PANELS = `${APP}/confluencedatapanels`;

function routeRequests(routes: Record<string, unknown>) {
  mockedRequest.mockImplementation(async (_config: unknown, options: RequestOptions) => {
    const route = routes[`${options.method} ${options.url}`];
    if (route === undefined) throw new Error(`Unexpected request to ${options.method} ${options.url}`);
    if (route instanceof Error) throw route;
    return route;
  });
}

const appCalls = () => mockedRequest.mock.calls.filter((call) => String(call[1].url).startsWith('/exocet/'));
const permissions = (admin: boolean) => ({ permissions: { ADMINISTER: { havePermission: admin }, SYSTEM_ADMIN: { havePermission: false } } });
const failure = (status: number) => Object.assign(new Error(String(status)), { status });

function setup() {
  const recorder = createRecordingRegistrar();
  registerCopySyncReadTools(recorder.registrar, { instanceType: 'JIRA Data Center edition instance', getPageSize: () => 25 });
  return recorder;
}

const JIRA = {
  'GET /api/2/field': [{ id: 'summary', name: 'Summary' }, { id: 'customfield_10100', name: 'Customer' }, { id: 'reporter', name: 'Reporter' }],
  'GET /api/2/project': [{ id: '10000', key: 'SUP', name: 'Support' }, { id: '10001', key: 'DEV', name: 'Development' }],
  'GET /api/2/issuetype': [{ id: '10002', name: 'Bug' }],
  'GET /api/2/issueLinkType': { issueLinkTypes: [{ id: '10003', name: 'Relates' }, { id: '10004', name: 'Cloners' }] },
};

const ESCALATE = {
  id: 7, name: 'Escalate to development', weight: 1, targetType: 'JIRA', displayAsOperation: true, displayAsButton: false,
  parentIssueCreation: false, childIssueCreation: false, labelsToFilter: ['support'],
  labels: [{ locale: 'fr_FR', defaultLabel: false, name: 'Escalader' }, { locale: 'en_US', defaultLabel: true, name: 'Escalate', description: 'Copies the bug to DEV' }],
  operationActivation: {
    active: true, projectWhiteList: ['10000'], jql: 'issuetype = Bug', permissionsMatchType: 'AT_LEAST_ONE',
    permissions: [{ type: 'GROUP', value: 'support-leads' }, { type: 'REPORTER' }, { type: 'CUSTOMFIELD_USER', value: 'customfield_10100' }],
  },
  jiraTarget: {
    instanceId: null, projectId: 10001, issueTypeId: '10002', hasLink: true, linkId: 10004, linkDirection: 'OUTWARD',
    forceLinkAction: true, mappingId: 3, copyAttachments: true, copyComments: false, copyIssueLinks: true,
    copyIssueLinkTypes: ['10003_INWARD', '999_OUTWARD'], watcherFieldIds: ['reporter'],
    updateSourceFieldIds: [{ sourceFieldId: 'customfield_10100', value: 'Escalated' }], multiCreation: false,
  },
};

const REMOTE = {
  id: 8, name: 'Send to partner', targetType: 'JIRA', labels: [{ defaultLabel: true, name: 'Send' }],
  operationActivation: { active: false, projectWhiteList: [], permissions: [] },
  jiraTarget: { instanceId: 'b0a1c2d3-app-link', projectId: 20500, issueTypeId: '3', hasLink: true, linkId: 77, linkDirection: 'INWARD' },
};

const PAGE = {
  id: 9, name: 'Write release notes', targetType: 'CONFLUENCE', labels: [],
  operationActivation: { active: true, projectWhiteList: [] },
  confluenceTarget: { instanceId: 'wiki-link', parentPageSelection: { mode: 'PAGE', spaceKey: 'REL', parentPageId: 4242 }, mappingId: 5, updatePage: true },
};

const FIELD_MAPPING = {
  id: 3, name: 'Bug to DEV', description: 'Keeps the customer', targetInstanceId: null,
  fieldToFieldMappings: [{ sourceFieldId: 'summary', targetFieldId: 'summary' }, { sourceFieldId: 'customfield_10100', targetFieldId: 'customfield_10100' }],
  advancedFieldMappings: [{ velocityContent: 'From $issue.key', targetFieldId: 'description' }],
};

const PAGE_MAPPING = {
  id: 5, name: 'Release page', targetInstanceId: 'wiki-link', titleMapping: { mode: 'SUMMARY' },
  bodyMapping: { mode: 'TEXT', content: 'Fixed in $issue.fixVersions', macroType: 'STATUS', macroName: 'status' },
  copyIssueAttachments: true, labelFieldMappings: [{ id: 'customfield_10100', label: 'Customer', type: 'CUSTOM' }], labelFreeMappings: ['release'],
};

const SYNC = {
  id: 11, name: 'Mirror DEV status', active: true, instanceId: null, linkTypeSelector: [{ linkId: 10004, linkDirection: 'INWARD' }, { linkId: -5, linkDirection: 'OUTWARD' }],
  sourceJql: 'project = DEV', targetJql: 'project = SUP', mappingId: 3, syncEdition: true, syncDeletion: false, synchronisationOnIssueLink: true,
  attachmentSyncMode: 'NONE', synchroniseComments: true, syncOnlyPublicComments: true, commentVisibility: 'ORIGINAL', commentAuthorMode: 'SYNCHRONISATION',
  displayOrigin: true, displayLocation: 'ABOVE', customLabel: 'From DEV', propagate: true, syncAuthorActive: true, syncAuthor: 'sync-bot',
  excludedUsers: ['automation'], excludedGroups: [],
};

describe('Elements Copy & Sync tools', () => {
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.resetAllMocks();
    OpenAPI.BASE = 'https://jira.example.com/rest';
  });

  afterAll(() => {
    OpenAPI.BASE = originalBase;
  });

  it('registers every catalogued tool, all reading, in a toolset that is off by default', () => {
    expect(setup().registrar.registeredTools().sort()).toEqual(Object.keys(COPY_SYNC_CATALOG.tools).sort());
    expect(Object.values(COPY_SYNC_CATALOG.tools).every((entry) => entry.access === 'read')).toBe(true);
    expect(COPY_SYNC_CATALOG.toolsets.elementscopysync_configuration.default).toBe(false);
  });

  it('detects the app by the labels its configuration is filtered by', async () => {
    routeRequests({ [`${APP}/labels`]: [{ id: 'support', label: 'support' }] });

    await expect(probeCopySync(1000)).resolves.toEqual([{ id: 'support', label: 'support' }]);
    expect(mockedRequest.mock.calls[0][1]).toMatchObject({ method: 'GET', url: '/exocet/1.0/exocet/admin/models/labels' });
  });

  it('lists operations with Jira\'s names, where and to whom they are offered', async () => {
    routeRequests({ [PERMISSIONS]: permissions(true), ...JIRA, [OPERATIONS]: [ESCALATE, REMOTE, PAGE] });

    const { data } = await setup().callJson('elementscopysync_getOperations', {});

    expect(data).toMatchObject({ total: 3 });
    expect(data.operations[0]).toEqual({
      id: 7, name: 'Escalate to development', label: 'Escalate', description: 'Copies the bug to DEV', shownAs: ['menuItem'], tags: ['support'],
      target: { creates: 'An issue in this Jira', project: 'Development (DEV)', issueType: 'Bug', link: { type: 'Cloners (outward)', forced: true }, fieldMappingId: 3 },
      offered: {
        active: true, projects: ['Support (SUP)'], jql: 'issuetype = Bug', match: 'at least one of these',
        whoMayRun: ['Group: support-leads', 'Reporter', 'User in field: Customer (customfield_10100)'],
      },
    });
    expect(data.operations[1]).toMatchObject({
      label: 'Send',
      target: { creates: 'An issue in another Jira', remoteInstance: 'b0a1c2d3-app-link', project: '20500', issueType: '3', link: { type: '77 (inward)' } },
      offered: { active: false, projects: 'Every project' },
    });
    expect(data.operations[2].target).toEqual({
      creates: 'A Confluence page', confluenceInstance: 'wiki-link', space: 'REL', parentPageId: 4242, pageMappingId: 5, updatesExistingPage: true,
    });
  });

  it('filters operations by name', async () => {
    routeRequests({ [PERMISSIONS]: permissions(true), ...JIRA, [OPERATIONS]: [ESCALATE, REMOTE, PAGE] });

    const { data } = await setup().callJson('elementscopysync_getOperations', { query: 'PARTNER' });

    expect(data.operations.map((entry: { id: number }) => entry.id)).toEqual([8]);
  });

  it('reads an operation in full with its field mapping', async () => {
    routeRequests({
      [PERMISSIONS]: permissions(true), ...JIRA, [`${OPERATIONS}/7`]: ESCALATE, [FIELD_MAPPINGS]: [FIELD_MAPPING], [PAGE_MAPPINGS]: [PAGE_MAPPING],
    });

    const { data } = await setup().callJson('elementscopysync_getOperation', { operationId: 7 });

    expect(data.target).toMatchObject({
      copies: ['attachments', 'issueLinks'], copiedLinkTypes: ['Relates (inward)', 'Sub-task parent link (outward)'],
      watchersFrom: ['Reporter (reporter)'], updatesSourceFields: [{ field: 'Customer (customfield_10100)', value: 'Escalated' }],
    });
    expect(data.mapping).toEqual({
      id: 3, name: 'Bug to DEV', description: 'Keeps the customer',
      fields: [{ from: 'Summary (summary)', to: 'Summary (summary)' }, { from: 'Customer (customfield_10100)', to: 'Customer (customfield_10100)' }],
      templates: [{ to: 'description', template: 'From $issue.key' }],
    });
  });

  it('reads a Confluence operation with its page mapping', async () => {
    routeRequests({
      [PERMISSIONS]: permissions(true), ...JIRA, [`${OPERATIONS}/9`]: PAGE, [FIELD_MAPPINGS]: [FIELD_MAPPING], [PAGE_MAPPINGS]: [PAGE_MAPPING],
    });

    const { data } = await setup().callJson('elementscopysync_getOperation', { operationId: 9 });

    expect(data.mapping).toEqual({
      id: 5, name: 'Release page', confluenceInstance: 'wiki-link', title: { from: 'SUMMARY' },
      body: { from: 'TEXT', text: 'Fixed in $issue.fixVersions', macro: { type: 'STATUS', name: 'status' } },
      copiesAttachments: true, labelsFromFields: ['Customer (customfield_10100)'], labels: ['release'],
    });
  });

  it('explains an operation the app doesn\'t have, which it answers with a 400', async () => {
    routeRequests({ [PERMISSIONS]: permissions(true), ...JIRA, [`${OPERATIONS}/99`]: failure(400), [FIELD_MAPPINGS]: [], [PAGE_MAPPINGS]: [] });

    const result = await setup().callJson('elementscopysync_getOperation', { operationId: 99 });

    expect(JSON.stringify(result)).toContain('Elements Copy & Sync has no operation 99');
  });

  it('lists synchronisations with their link types and field mapping', async () => {
    routeRequests({ [PERMISSIONS]: permissions(true), ...JIRA, [SYNCHRONISATIONS]: [SYNC], [FIELD_MAPPINGS]: [FIELD_MAPPING] });

    const { data } = await setup().callJson('elementscopysync_getSynchronisations', {});

    expect(data).toEqual({
      total: 1,
      synchronisations: [{
        id: 11, name: 'Mirror DEV status', active: true, linkTypes: ['Cloners (inward)', 'Epic link (outward)'],
        sourceJql: 'project = DEV', targetJql: 'project = SUP', fieldMapping: { id: 3, name: 'Bug to DEV' },
        syncs: ['edits', 'whenIssuesAreLinked'], options: ['followsLinksInCascade'], actsAs: 'sync-bot', excludedUsers: ['automation'],
        comments: { only: 'public', visibility: 'ORIGINAL', author: 'SYNCHRONISATION', showsOrigin: { where: 'above', label: 'From DEV' } },
      }],
    });
  });

  it('reads only the Confluence page mappings when asked', async () => {
    routeRequests({ [PERMISSIONS]: permissions(true), ...JIRA, [PAGE_MAPPINGS]: [PAGE_MAPPING] });

    const { data } = await setup().callJson('elementscopysync_getFieldMappings', { kind: 'confluence', mappingId: 5 });

    expect(data.fieldMappings).toEqual([]);
    expect(data.pageMappings).toHaveLength(1);
    expect(mockedRequest.mock.calls.some((call) => call[1].url.endsWith('/mappings/jira'))).toBe(false);
  });

  it('lists data panels with the operations they offer', async () => {
    routeRequests({
      [PERMISSIONS]: permissions(true), ...JIRA, [OPERATIONS]: [ESCALATE],
      [DATA_PANELS]: [{
        id: 1, title: 'Linked bugs', showInIssue: true, showInJSD: true, location: 'atl.jira.view.issue.right.context', projectWhiteList: ['10000'],
        jqlIssueSelector: 'issuetype = Bug', linkTypeSelector: [{ linkId: 10003, linkDirection: 'OUTWARD' }], operationsId: [7, 404],
        columns: [{ fieldId: 'summary', overrideColumnName: true, columnName: 'Title' }], hideSubTasks: true, bypassLinkPermission: true,
      }],
      [CONFLUENCE_PANELS]: [{ id: 2, title: 'Specs', instanceId: 'wiki-link', cqlSelector: 'label = spec', showInAgile: true, projectWhiteList: [] }],
    });

    const { data } = await setup().callJson('elementscopysync_getDataPanels', {});

    expect(data.dataPanels).toEqual([{
      id: 1, title: 'Linked bugs', shownOn: ['issueView', 'customerPortal'], location: 'atl.jira.view.issue.right.context', projects: ['Support (SUP)'],
      lists: 'issuetype = Bug', linkTypes: ['Relates (outward)'], columns: [{ field: 'Summary (summary)', header: 'Title' }],
      operations: ['Escalate to development', '404'], hides: ['subTasks'], bypassesLinkPermission: true,
    }]);
    expect(data.confluenceDataPanels).toEqual([{
      id: 2, title: 'Specs', confluenceInstance: 'wiki-link', shownOn: ['boards'], projects: 'Every project', pages: 'label = spec',
    }]);
  });

  it('keeps Jira\'s ids when Jira\'s lists can\'t be read', async () => {
    routeRequests({
      [PERMISSIONS]: permissions(true), [OPERATIONS]: [ESCALATE],
      'GET /api/2/field': failure(500), 'GET /api/2/project': failure(500), 'GET /api/2/issuetype': failure(500), 'GET /api/2/issueLinkType': failure(500),
    });

    const { data } = await setup().callJson('elementscopysync_getOperations', {});

    expect(data.operations[0].target).toMatchObject({ project: '10001', issueType: '10002', link: { type: '10004 (outward)' } });
  });

  it.each([
    ['elementscopysync_getOperations', {}],
    ['elementscopysync_getOperation', { operationId: 7 }],
    ['elementscopysync_getSynchronisations', {}],
    ['elementscopysync_getFieldMappings', {}],
    ['elementscopysync_getDataPanels', {}],
  ])('reads nothing from the app with %s for someone who isn\'t a Jira administrator', async (tool, args) => {
    routeRequests({ [PERMISSIONS]: permissions(false), ...JIRA, [OPERATIONS]: [ESCALATE], [`${OPERATIONS}/7`]: ESCALATE });

    const result = await setup().callJson(tool, args);

    expect(JSON.stringify(result)).toContain('to Jira administrators only');
    expect(appCalls()).toHaveLength(0);
  });

  it('explains when the app is missing', async () => {
    routeRequests({ [PERMISSIONS]: permissions(true), ...JIRA, [SYNCHRONISATIONS]: failure(404), [FIELD_MAPPINGS]: [] });

    const result = await setup().callJson('elementscopysync_getSynchronisations', {});

    expect(JSON.stringify(result)).toContain('Elements Copy & Sync was not found (404)');
  });
});
