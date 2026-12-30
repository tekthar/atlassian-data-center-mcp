import { isGatewayTool, isToolAllowed, resolveToolPolicy, type ToolPolicy } from '@mcp-dc/common';
import { MypermissionsService } from '../jira-client/index.js';
import { applyJiraPermissionFilter } from '../permissions.js';
import { JIRA_TOOL_CATALOG } from '../tool-catalog.js';

jest.mock('../jira-client/index.js', () => ({
  MypermissionsService: { getPermissions: jest.fn() },
}));

const getPermissions = MypermissionsService.getPermissions as jest.Mock;

/*
 * App reads the app itself, or the tool, refuses to anyone but a Jira administrator, whatever the app's settings say.
 * The permission filter lists them only for administrators; reads whose access an app's settings can open up stay
 * ungated. Each group says what is checked.
 */
const ADMIN_GATED_READ_TOOLS = [
  // ScriptRunner: `@AdminOnly` on each resource, or `DefaultAdminOnlyResourceFilter` for built-in scripts.
  'scriptrunner_listScriptFiles', 'scriptrunner_getScriptFile', 'scriptrunner_listBuiltInScripts',
  'scriptrunner_getBuiltInScriptParams', 'scriptrunner_getListeners', 'scriptrunner_getScriptedFields',
  'scriptrunner_getScheduledJobs', 'scriptrunner_getRestEndpoints', 'scriptrunner_getFragments',
  'scriptrunner_getWorkflowFunctions', 'scriptrunner_getBehaviours',
  // JMWE: its workflow, shared item and action handlers check Jira's global admin permission.
  'jmwe_getWorkflowExtensions', 'jmwe_getSharedItems', 'jmwe_getEventBasedActions', 'jmwe_getScheduledActions',
  'jmwe_getScheduledActionStatus',
  // Jira Workflow Toolbox: `AuthHelper.checkUserIsAdmin` in every handler the tools call.
  'jwt_searchAuditLog', 'jwt_getAutomationRules', 'jwt_getAutomationRule', 'jwt_getConnections',
  'jwt_getRemoteActions',
  // Configuration Manager: `PermissionResourceFilterRest` on every resource.
  'cmj_getSnapshots', 'cmj_getAuditLog', 'cmj_getAuditLogEntry', 'cmj_getDeploymentStatus',
  // Exalate: `ICompatibilityService.isAdminLoggedIn` in the connection, error, queue and trigger handlers.
  'exalate_getConnections', 'exalate_getErrors', 'exalate_getError', 'exalate_getSyncQueue', 'exalate_getTriggers',
  // Dynamic Forms: the tools check, as the app shows its rules on its administration pages only.
  'dynamicforms_getVisibilityRules', 'dynamicforms_getTabRules', 'dynamicforms_getRuleGraph',
  'dynamicforms_getRuleProblems',
  // Elements Copy & Sync: the tools check, as the app shows its configuration on its administration pages only.
  'elementscopysync_getOperations', 'elementscopysync_getOperation', 'elementscopysync_getSynchronisations',
  'elementscopysync_getFieldMappings', 'elementscopysync_getDataPanels',
  // Elements Connect: its admin routes check Jira's Administer permission.
  'elementsconnect_getFieldConfigurations', 'elementsconnect_getFieldConfiguration', 'elementsconnect_getDataSources',
  // SIL Engine: every route the tools call checks Administer Jira or System administrator.
  'silengine_listScriptFiles', 'silengine_getScriptFile', 'silengine_searchHelp', 'silengine_getHelpArticle',
  'silengine_getFieldAliases', 'silengine_findFieldUsage',
  // Power Scripts: every resource the tools call extends `AdminBaseRestService`, which checks Administer Jira or System
  // administrator.
  'powerscripts_getOverview', 'powerscripts_listListeners', 'powerscripts_listScheduledJobs',
  'powerscripts_listIssuePanels', 'powerscripts_listLiveFields', 'powerscripts_getWorkflowScripts',
  // JEMH: its public status and profile routes answer system administrators, and Jira administrators on its own list.
  'jemh_getStatus', 'jemh_listProfiles',
  // Default Values: the configuration export answers system administrators only.
  'defaultvalues_getSchemes', 'defaultvalues_getTemplates',
  // Project Configurator: `AdministratorAuthorizationFilter` on its REST API lets through system administrators only.
  'projectconfigurator_listHistory', 'projectconfigurator_listExportSettings', 'projectconfigurator_listImportSettings',
  // Capacity Tracker: the tools check, as the app's templates set the capacity of people from across Jira.
  'capacitytracker_listTemplates', 'capacitytracker_getTemplate',
  // TFS4JIRA: its settings routes check Jira's Administer permission.
  'tfs4jira_getSynchronizerSetup',
];

/** The reads an app answers system administrators only, so a Jira administrator isn't offered them. */
const SYSTEM_ADMIN_ONLY = ['defaultvalues_', 'projectconfigurator_'];

const ADMIN_KEYS = new Set(['ADMINISTER', 'SYSTEM_ADMIN']);
const KEYS = ['ADMINISTER', 'SYSTEM_ADMIN', 'BROWSE_PROJECTS', 'CREATE_ISSUES'];

const cancelable = <T>(promise: Promise<T>) => Object.assign(promise, { cancel: jest.fn() });

const granting = (granted: string[]) => () => cancelable(Promise.resolve({
  permissions: Object.fromEntries(KEYS.map((key) => [key, { key, havePermission: granted.includes(key) }])),
}));

const offered = (policy: ToolPolicy) => Object.entries(JIRA_TOOL_CATALOG.tools)
  .filter(([name, entry]) => isToolAllowed(name, entry, policy) || isGatewayTool(name, entry, policy))
  .map(([name]) => name);

async function offeredWith(env: Record<string, string>): Promise<Set<string>> {
  const base = resolveToolPolicy(JIRA_TOOL_CATALOG, env, () => undefined);
  return new Set(offered(await applyJiraPermissionFilter(JIRA_TOOL_CATALOG, base, { env, warn: jest.fn() })));
}

const listed = (tools: Set<string>) => ADMIN_GATED_READ_TOOLS.filter((name) => tools.has(name));

describe('app reads the app keeps for Jira administrators', () => {
  beforeEach(() => jest.resetAllMocks());

  it('are the only reads gated without the administrator session', () => {
    const gatedReads = Object.entries(JIRA_TOOL_CATALOG.tools)
      .filter(([, entry]) => entry.access === 'read' && entry.anyOfPermissions?.length && !entry.elevated)
      .map(([name]) => name);

    expect(gatedReads.sort()).toEqual([...ADMIN_GATED_READ_TOOLS].sort());
  });

  it('are each a read gated by administrator permissions only', () => {
    const wrong = ADMIN_GATED_READ_TOOLS.filter((name) => {
      const entry = JIRA_TOOL_CATALOG.tools[name];
      const keys = entry?.anyOfPermissions ?? [];
      return entry?.access !== 'read' || entry.elevated || !keys.length || keys.some((key) => !ADMIN_KEYS.has(key));
    });

    expect(wrong).toEqual([]);
  });

  it('are offered to a Jira administrator, and to a system administrator, with no setting', async () => {
    getPermissions.mockImplementation(granting(['ADMINISTER', 'BROWSE_PROJECTS']));
    const administrator = await offeredWith({});
    getPermissions.mockImplementation(granting(['ADMINISTER', 'SYSTEM_ADMIN']));
    const systemAdministrator = await offeredWith({});

    expect(listed(administrator)).toEqual(ADMIN_GATED_READ_TOOLS
      .filter((name) => !SYSTEM_ADMIN_ONLY.some((prefix) => name.startsWith(prefix))));
    expect(listed(systemAdministrator)).toEqual(ADMIN_GATED_READ_TOOLS);
  });

  it('are hidden from everyone else, who keeps the other reads of the same apps', async () => {
    getPermissions.mockImplementation(granting(['BROWSE_PROJECTS', 'CREATE_ISSUES']));

    const tools = await offeredWith({});

    expect(listed(tools)).toEqual([]);
    expect(['scriptrunner_getJqlFunctions', 'jmwe_getLogs', 'exalate_getIssueSyncStatus', 'dynamicforms_getFields',
      'elementsconnect_getFieldValue', 'defaultvalues_getCreateDefaults'].every((name) => tools.has(name))).toBe(true);
  });

  it('are listed for everyone with PERMISSION_FILTER=off, without asking Jira', async () => {
    const tools = await offeredWith({ PERMISSION_FILTER: 'off' });

    expect(listed(tools)).toEqual(ADMIN_GATED_READ_TOOLS);
    expect(getPermissions).not.toHaveBeenCalled();
  });

  it('are hidden when Jira can\'t be asked, as the admin tools are', async () => {
    getPermissions.mockImplementation(() => cancelable(Promise.reject(Object.assign(new Error('Forbidden'),
      { status: 403, statusText: 'Forbidden' }))));

    const tools = await offeredWith({});

    expect(listed(tools)).toEqual([]);
    expect(tools.has('scriptrunner_getJqlFunctions')).toBe(true);
  });
});
