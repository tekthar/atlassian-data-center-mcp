import fs from 'node:fs';
import path from 'node:path';
import { isGatewayTool, isToolAllowed, resolveToolPolicy } from '@mcp-dc/common';
import { JIRA_PERMISSION_KEYS } from '../permissions.js';
import { JIRA_CORE_CATALOG, JIRA_TOOL_CATALOG } from '../tool-catalog.js';
import { ASSETS_CATALOG } from '../apps/assets/catalog.js';
import { REFINED_CATALOG } from '../apps/refined/catalog.js';
import { TIME_TO_SLA_CATALOG } from '../apps/timetosla/catalog.js';
import { ROADMAPS_CATALOG } from '../apps/roadmaps/catalog.js';
import { STAGIL_CATALOG } from '../apps/stagil/catalog.js';
import { RICH_FILTERS_CATALOG } from '../apps/richfilters/catalog.js';
import { GANTT_CATALOG } from '../apps/gantt/catalog.js';
import { JETI_CATALOG } from '../apps/jeti/catalog.js';
import { WBS_GANTT_CATALOG } from '../apps/wbsgantt/catalog.js';
import { BIGTEMPLATE_CATALOG } from '../apps/bigtemplate/catalog.js';
import { BIGGANTT_CATALOG } from '../apps/biggantt/catalog.js';
import { JSD_EXTENSION_CATALOG } from '../apps/jsdextension/catalog.js';
import { JWT_CATALOG } from '../apps/jwt/catalog.js';
import { SMART_CHECKLIST_CATALOG } from '../apps/smartchecklist/catalog.js';
import { ISSUE_TEMPLATES_CATALOG } from '../apps/issuetemplates/catalog.js';
import { CMJ_CATALOG } from '../apps/cmj/catalog.js';
import { EXALATE_CATALOG } from '../apps/exalate/catalog.js';
import { PLANNING_POKER_CATALOG } from '../apps/planningpoker/catalog.js';
import { AIO_TESTS_CATALOG } from '../apps/aiotests/catalog.js';
import { TEAMRHYTHM_CATALOG } from '../apps/teamrhythm/catalog.js';
import { THE_SCHEDULER_CATALOG } from '../apps/thescheduler/catalog.js';
import { RESOURCE_PLANNING_CATALOG } from '../apps/resourceplanning/catalog.js';
import { BACKBONE_CATALOG } from '../apps/backbone/catalog.js';
import { CALENDAR_FOR_JIRA_CATALOG } from '../apps/calendarforjira/catalog.js';
import { OBOARD_CATALOG } from '../apps/oboard/catalog.js';
import { ELEMENTS_CONNECT_CATALOG } from '../apps/elementsconnect/catalog.js';
import { DEFAULT_VALUES_CATALOG } from '../apps/defaultvalues/catalog.js';
import { DYNAMIC_FORMS_CATALOG } from '../apps/dynamicforms/catalog.js';
import { COPY_SYNC_CATALOG } from '../apps/elementscopysync/catalog.js';
import { RISK_REGISTER_CATALOG } from '../apps/riskregister/catalog.js';
import { TIMETRACKER_CATALOG } from '../apps/timetracker/catalog.js';
import { REPORTS_TIMESHEETS_CATALOG } from '../apps/reportstimesheets/catalog.js';
import { CAPTURE_CATALOG } from '../apps/capture/catalog.js';
import { EVENT_CALENDAR_CATALOG } from '../apps/eventcalendar/catalog.js';
import { QMETRY_CATALOG } from '../apps/qmetry/catalog.js';
import { EASY_TEMPLATES_CATALOG } from '../apps/easytemplates/catalog.js';
import { SIL_ENGINE_CATALOG } from '../apps/silengine/catalog.js';
import { RTM_CATALOG } from '../apps/rtm/catalog.js';
import { CANNED_RESPONSES_CATALOG } from '../apps/cannedresponses/catalog.js';
import { ESU_CATALOG } from '../apps/esu/catalog.js';
import { STORY_MAP_CATALOG } from '../apps/storymap/catalog.js';
import { EASE_REQUIREMENTS_CATALOG } from '../apps/easerequirements/catalog.js';
import { AGILE_POKER_CATALOG } from '../apps/agilepoker/catalog.js';
import { POWER_SCRIPTS_CATALOG } from '../apps/powerscripts/catalog.js';
import { SLACK_CATALOG } from '../apps/slack/catalog.js';
import { JEMH_CATALOG } from '../apps/jemh/catalog.js';
import { RELEASE_NOTES_CATALOG } from '../apps/releasenotes/catalog.js';
import { PROJECT_CONFIGURATOR_CATALOG } from '../apps/projectconfigurator/catalog.js';
import { CAPACITY_TRACKER_CATALOG } from '../apps/capacitytracker/catalog.js';
import { QALITY_CATALOG } from '../apps/qality/catalog.js';
import { ASSETIT_CATALOG } from '../apps/assetit/catalog.js';
import { TFS4JIRA_CATALOG } from '../apps/tfs4jira/catalog.js';
import { PORTFOLIO_ROADMAPS_CATALOG } from '../apps/portfolioroadmaps/catalog.js';
import { EASY_AGILE_ROADMAPS_CATALOG } from '../apps/easyagileroadmaps/catalog.js';
import { PLANYWAY_CATALOG } from '../apps/planyway/catalog.js';
import { EXPORTER_CATALOG } from '../apps/exporter/catalog.js';
import { VERSIONS_HIERARCHY_CATALOG } from '../apps/versionshierarchy/catalog.js';
import { BIGPICTURE_CATALOG } from '../apps/bigpicture/catalog.js';
import { DRAWIO_CATALOG } from '../apps/drawio/catalog.js';
import { JMWE_CATALOG } from '../apps/jmwe/catalog.js';
import { SCRIPTRUNNER_CATALOG } from '../apps/scriptrunner/catalog.js';
import { STRUCTURE_CATALOG } from '../apps/structure/catalog.js';
import { TEMPO_CATALOG } from '../apps/tempo/catalog.js';
import { GIT_INTEGRATION_CATALOG } from '../apps/gitintegration/catalog.js';
import { INBOX_CATALOG } from '../apps/inbox/catalog.js';
import { TEMPO_PLANNER_CATALOG } from '../apps/tempoplanner/catalog.js';
import { TIMESHEET_TRACKING_CATALOG } from '../apps/timesheettracking/catalog.js';
import { XRAY_CATALOG } from '../apps/xray/catalog.js';
import { ZEPHYR_CATALOG } from '../apps/zephyr/catalog.js';
import { ZEPHYR_ESSENTIAL_CATALOG } from '../apps/zephyressential/catalog.js';

/**
 * Tools that change Jira but need nothing beyond browsing the issue or using the customer portal;
 * Xray test runs, whose executors Xray's own settings decide; Zephyr's writes, which Zephyr's own
 * project permissions decide and Jira's permission list doesn't report; and BigPicture's box and team
 * writes, which BigPicture's own box and team permissions decide; Tempo's timesheet submissions and
 * reviews, which Tempo's own permissions decide; Structure's changes, which Structure's own
 * settings and edit access to each structure decide; Zephyr Essential's results, cycles and added
 * tests, which need only browsing the project unless Zephyr's own permissions are turned on; Tempo
 * Capacity Planner's plan changes and approvals, which Tempo's own planning permissions decide; and Inbox for Jira's
 * read marks and reminders, which change only the caller's own inbox.
 */
const UNGATED_WRITE_TOOLS = [
  'jira_watchIssue', 'jira_unwatchIssue', 'jira_createCustomerRequest', 'xray_updateTestRun',
  'jira_addRequestComment', 'jira_answerApproval', 'jira_performCustomerTransition', 'jira_updateRequestParticipants',
  'zephyr_recordTestResult', 'zephyr_recordTestResults', 'zephyr_createTestCase', 'zephyr_createTestCycle', 'zephyr_createTestPlan',
  'bigpicture_addBox', 'bigpicture_addTeamMember', 'bigpicture_updateTeamMember', 'bigpicture_removeTeamMember',
  'tempo_submitTimesheet', 'tempo_reviewTimesheet',
  'structure_addIssues', 'structure_moveRows', 'structure_removeRows', 'structure_createStructure', 'structure_addFolder',
  'zephyressential_recordResult', 'zephyressential_recordStepResult', 'zephyressential_createCycle', 'zephyressential_addTestsToCycle',
  'tempoplanner_updatePlan', 'tempoplanner_deletePlan', 'tempoplanner_requestPlanApproval', 'tempoplanner_approveOrRejectPlan',
  'inbox_openInbox', 'inbox_markRead', 'inbox_setReminder', 'inbox_deleteReminder',
  'assets_createObject', 'assets_updateObject',
];

const SOURCE_DIR = path.join(__dirname, '..');

const sourceFilesIn = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.ts'))
    .map((entry) => path.join(entry.parentPath, entry.name));

const registeredInSource = (): string[] => {
  const files = [path.join(SOURCE_DIR, 'index.ts'), ...['tools', 'apps', 'admin'].flatMap((dir) => sourceFilesIn(path.join(SOURCE_DIR, dir)))];
  // registerFileTools (from common) registers <prefix>_requestFile and <prefix>_listFiles.
  const fileTools = /registerFileTools\(/.test(fs.readFileSync(path.join(SOURCE_DIR, 'index.ts'), 'utf8')) ? ['jira_requestFile', 'jira_listFiles'] : [];
  return [...fileTools, ...files.flatMap((file) =>
    [...fs.readFileSync(file, 'utf8').matchAll(/registerTool\(\s*['"]([A-Za-z0-9_]+)['"]/g)].map((match) => match[1]),
  )];
};

type Check = typeof isToolAllowed;

const exposedBy = (check: Check, env: Record<string, string>) => {
  const policy = resolveToolPolicy(JIRA_TOOL_CATALOG, env, () => undefined);
  return Object.entries(JIRA_TOOL_CATALOG.tools)
    .filter(([name, entry]) => check(name, entry, policy))
    .map(([name]) => name);
};

const allowedBy = (env: Record<string, string>) => exposedBy(isToolAllowed, env);
const gatewayBy = (env: Record<string, string>) => exposedBy(isGatewayTool, env);

const DEFAULT_DIRECT_TOOLSETS = ['jira_issues', 'jira_comments', 'jira_transitions', 'jira_attachments'];
const SERVICE_DESK_TOOLSETS = ['jira_service_desk', 'jira_service_desk_requests'];
/** Toolsets kept out of the tool search, such as service desk. */
const OUT_OF_GATEWAY = Object.entries(JIRA_TOOL_CATALOG.toolsets).filter(([, toolset]) => toolset.gateway === false).map(([name]) => name);

describe('JIRA_TOOL_CATALOG', () => {
  it('has an entry for every tool the server registers, and nothing else', () => {
    expect(registeredInSource().sort()).toEqual(Object.keys(JIRA_TOOL_CATALOG.tools).sort());
  });

  it('only references toolsets it defines', () => {
    const toolsets = Object.keys(JIRA_TOOL_CATALOG.toolsets);
    for (const entry of Object.values(JIRA_TOOL_CATALOG.tools)) {
      expect(toolsets).toContain(entry.toolset);
    }
  });

  it('lists only the everyday core tools directly when no policy variable is set', () => {
    const expected = Object.entries(JIRA_CORE_CATALOG.tools)
      .filter(([, entry]) => DEFAULT_DIRECT_TOOLSETS.includes(entry.toolset))
      .map(([name]) => name);

    expect(allowedBy({})).toEqual(expected);
  });

  it('offers every other non-destructive tool through the gateway by default, except service desk', () => {
    expect(OUT_OF_GATEWAY).toEqual(expect.arrayContaining(SERVICE_DESK_TOOLSETS));
    expect(OUT_OF_GATEWAY).not.toEqual(expect.arrayContaining(['jira_admin_workflows']));
    const expected = Object.entries(JIRA_TOOL_CATALOG.tools)
      .filter(([, entry]) => !DEFAULT_DIRECT_TOOLSETS.includes(entry.toolset))
      .filter(([, entry]) => !OUT_OF_GATEWAY.includes(entry.toolset) && entry.access !== 'destructive')
      .map(([name]) => name);

    expect(gatewayBy({})).toEqual(expected);
    expect(gatewayBy({})).toContain('jira_getProjectVersions');
    expect(gatewayBy({})).not.toContain('jira_deleteIssue');
    expect(gatewayBy({})).toEqual(expect.arrayContaining(['jira_getStatuses', 'jira_getProjectWorkflowScheme', 'jira_getWorkflow']));
  });

  it('offers the administration tools through the gateway, lists them once TOOLSETS names them, and keeps the destructive ones opt-in', () => {
    const adminEntries = Object.entries(JIRA_TOOL_CATALOG.tools).filter(([, entry]) => entry.toolset.startsWith('jira_admin'));
    const adminTools = adminEntries.map(([name]) => name);
    const destructive = adminEntries.filter(([, entry]) => entry.access === 'destructive').map(([name]) => name);
    expect(adminTools).toEqual(expect.arrayContaining(['jira_requestAdminAccess', 'jira_addWorkflowStatus', 'jira_publishWorkflowDraft',
      'jira_updateFieldConfigurationItem']));
    expect(destructive.sort()).toEqual(['jira_deleteCustomFieldContext', 'jira_deleteFieldConfiguration', 'jira_deleteFieldConfigurationScheme',
      'jira_deleteIssueConstant', 'jira_deleteIssueTypeScreenScheme', 'jira_deleteScreen', 'jira_deleteScreenScheme', 'jira_deleteWorkflow',
      'jira_deleteWorkflowTransition', 'jira_discardWorkflowDraft', 'jira_publishWorkflowDraft', 'jira_removeWorkflowStatus', 'jira_replaceCustomFieldOptions']);
    const settings: Record<string, string>[] = [{}, { TOOLSETS: 'default,jira_agile' }];
    for (const env of settings) {
      expect(allowedBy(env).filter((name) => adminTools.includes(name))).toEqual([]);
      expect(gatewayBy(env).filter((name) => adminTools.includes(name)).sort()).toEqual(adminTools.filter((name) => !destructive.includes(name)).sort());
    }
    const allAdmin = 'default,jira_admin,jira_admin_workflows,jira_admin_workflow_designer,jira_admin_fields,jira_admin_field_configurations,'
      + 'jira_admin_screens,jira_admin_issue_constants,jira_admin_projects';
    expect(allowedBy({ TOOLSETS: allAdmin })).toEqual(expect.arrayContaining(adminTools));
    expect(allowedBy({ TOOLSETS: allAdmin, READ_ONLY_MODE: 'true' }).filter((name) => adminTools.includes(name)).sort())
      .toEqual(['jira_getAdminAccess', 'jira_getCustomFieldContexts', 'jira_getCustomFieldOptions', 'jira_getFieldConfiguration',
        'jira_getFieldConfigurationSchemes', 'jira_getFieldConfigurations', 'jira_getIssueConstants', 'jira_getIssueTypeScreenSchemes',
        'jira_getProjectSchemes', 'jira_getProjectScreenAndFieldSchemes', 'jira_getScreen', 'jira_getScreenSchemes', 'jira_getScreens',
        'jira_getWorkflowDefinition', 'jira_getWorkflowRuleTypes']);
  });

  it('gates the workflow designer tools to Jira administrators, without the administrator session', () => {
    const designer = Object.entries(JIRA_TOOL_CATALOG.tools).filter(([, entry]) => entry.toolset === 'jira_admin_workflow_designer');
    expect(designer).toHaveLength(8);
    expect(designer.filter(([, entry]) => entry.elevated || entry.access === 'read')).toEqual([]);
    expect(designer.filter(([, entry]) => [...(entry.anyOfPermissions ?? [])].sort().join() !== 'ADMINISTER,SYSTEM_ADMIN')).toEqual([]);
  });

  it('gates the field administration changes to Jira administrators, with the session only for options and defaults one at a time', () => {
    const fields = Object.entries(JIRA_TOOL_CATALOG.tools).filter(([, entry]) => entry.toolset === 'jira_admin_fields');
    expect(fields.map(([name]) => name).sort()).toEqual(['jira_createCustomFieldContext', 'jira_deleteCustomFieldContext', 'jira_getCustomFieldContexts',
      'jira_getCustomFieldOptions', 'jira_getFieldConfiguration', 'jira_replaceCustomFieldOptions', 'jira_setCustomFieldDefault',
      'jira_setCustomFieldOptions', 'jira_updateCustomFieldContext', 'jira_updateFieldConfigurationItem']);
    expect(fields.filter(([, entry]) => entry.elevated).map(([name]) => name).sort()).toEqual(['jira_setCustomFieldDefault', 'jira_setCustomFieldOptions']);
    const changes = fields.filter(([, entry]) => entry.access !== 'read');
    expect(changes.filter(([, entry]) => [...(entry.anyOfPermissions ?? [])].sort().join() !== 'ADMINISTER,SYSTEM_ADMIN')).toEqual([]);
  });

  it('marks every tool that needs the administrator session as elevated and gates it to Jira administrators', () => {
    const elevated = Object.entries(JIRA_TOOL_CATALOG.tools).filter(([, entry]) => entry.elevated);
    expect(elevated.map(([name]) => name)).toEqual(expect.arrayContaining(['jira_getWorkflowDefinition', 'jira_addWorkflowRule', 'jira_deleteWorkflow']));
    expect(elevated.filter(([, entry]) => !entry.anyOfPermissions?.some((key) => key === 'ADMINISTER' || key === 'SYSTEM_ADMIN'))).toEqual([]);
    const sessionToolsets = ['jira_admin_workflows', 'jira_admin_screens', 'jira_admin_field_configurations', 'jira_admin_issue_constants',
      'jira_admin_projects', 'jira_admin_fields'];
    expect(elevated.filter(([, entry]) => !sessionToolsets.includes(entry.toolset))).toEqual([]);
    const withToken = ['jira_getScreens', 'jira_setScreenLayout', 'jira_getIssueConstants', 'jira_setProjectSchemes', 'jira_createCustomFieldContext'];
    expect(withToken.filter((name) => JIRA_TOOL_CATALOG.tools[name]?.elevated !== undefined)).toEqual([]);
  });

  it('lists a toolset directly, not through the gateway, once TOOLSETS names it', () => {
    const env = { TOOLSETS: 'default,jira_agile' };

    expect(allowedBy(env)).toContain('jira_getAgileBoards');
    expect(gatewayBy(env)).not.toContain('jira_getAgileBoards');
    expect(gatewayBy(env)).toContain('jira_getWorklog');
  });

  it('keeps service desk tools out of the gateway but lists them when selected', () => {
    expect(allowedBy({ TOOLSETS: 'default,jira_service_desk' })).toContain('jira_getServiceDeskQueues');
    expect(allowedBy({ TOOLSETS: 'default,jira_service_desk' })).toContain('jira_getRequestTypeGroups');
    expect(gatewayBy({})).not.toContain('jira_getRequestTypeGroups');
    expect(allowedBy({ TOOLSETS: 'default,jira_service_desk_requests' })).toContain('jira_getRequestSlas');
    expect(gatewayBy({ TOOLSETS: 'all' })).toEqual([]);
  });

  it('turns the gateway off with TOOL_GATEWAY=off or ENABLED_TOOLS', () => {
    expect(gatewayBy({ TOOL_GATEWAY: 'off' })).toEqual([]);
    expect(gatewayBy({ ENABLED_TOOLS: 'jira_getIssue' })).toEqual([]);
  });

  it('offers only read tools through the gateway in read-only mode', () => {
    const offered = gatewayBy({ READ_ONLY_MODE: 'true' });

    expect(offered.length).toBeGreaterThan(0);
    for (const name of offered) {
      expect(JIRA_TOOL_CATALOG.tools[name].access).toBe('read');
    }
  });

  it('exposes every tool with TOOLSETS=all', () => {
    expect(allowedBy({ TOOLSETS: 'all' })).toEqual(Object.keys(JIRA_TOOL_CATALOG.tools));
  });

  it('names only real Jira permission keys', () => {
    const unknown = Object.entries(JIRA_TOOL_CATALOG.tools).flatMap(([name, entry]) =>
      (entry.anyOfPermissions ?? []).filter((key) => !JIRA_PERMISSION_KEYS.has(key)).map((key) => `${name}: ${key}`));

    expect(unknown).toEqual([]);
  });

  it('gates every tool that changes Jira, apart from the few anyone can run', () => {
    const ungated = Object.entries(JIRA_TOOL_CATALOG.tools)
      .filter(([, entry]) => entry.access !== 'read' && !entry.anyOfPermissions?.length)
      .map(([name]) => name);

    expect(ungated.sort()).toEqual([...UNGATED_WRITE_TOOLS].sort());
  });

  it('exposes only read tools in read-only mode', () => {
    const readOnly = allowedBy({ TOOLSETS: 'all', READ_ONLY_MODE: 'true' });

    expect(readOnly.length).toBeGreaterThan(0);
    for (const name of readOnly) {
      expect(JIRA_TOOL_CATALOG.tools[name].access).toBe('read');
    }
  });

  it.each([
    ['Xray', XRAY_CATALOG, 'xray_test_runs', 'xray_updateTestRun'],
    ['ScriptRunner', SCRIPTRUNNER_CATALOG, 'scriptrunner_script_editor', 'scriptrunner_getScriptFile'],
    ['draw.io', DRAWIO_CATALOG, 'drawio_diagrams', 'drawio_getDiagram'],
    ['Zephyr', ZEPHYR_CATALOG, 'zephyr_test_cycles', 'zephyr_getTestCycleResults'],
    ['BigPicture', BIGPICTURE_CATALOG, 'bigpicture_boxes', 'bigpicture_getBoxHierarchy'],
    ['Tempo', TEMPO_CATALOG, 'tempo_worklogs', 'tempo_searchWorklogs'],
    ['JMWE', JMWE_CATALOG, 'jmwe_logs', 'jmwe_getLogs'],
    ['Structure', STRUCTURE_CATALOG, 'structure_hierarchies', 'structure_getStructureRows'],
    ['Timesheet Tracking', TIMESHEET_TRACKING_CATALOG, 'timesheettracking_work', 'timesheettracking_getWorkPlans'],
    ['Zephyr Essential', ZEPHYR_ESSENTIAL_CATALOG, 'zephyressential_tests', 'zephyressential_searchExecutions'],
    ['Tempo Capacity Planner', TEMPO_PLANNER_CATALOG, 'tempoplanner_plans', 'tempoplanner_getPlans'],
    ['Git Integration for Jira', GIT_INTEGRATION_CATALOG, 'gitintegration_code', 'gitintegration_getIssueCommits'],
    ['Inbox for Jira', INBOX_CATALOG, 'inbox_messages', 'inbox_getUnreadCount'],
    ['Assets', ASSETS_CATALOG, 'assets_objects', 'assets_searchObjects'],
    ['Refined for Jira Service Management', REFINED_CATALOG, 'refined_portal', 'refined_getSiteStructure'],
    ['Time to SLA', TIME_TO_SLA_CATALOG, 'tts_issue_slas', 'tts_getIssueSlas'],
    ['Advanced Roadmaps', ROADMAPS_CATALOG, 'roadmaps_teams', 'roadmaps_getTeam'],
    ['STAGIL Tables and Checklists', STAGIL_CATALOG, 'stagil_tables', 'stagil_getTableRows'],
    ['Rich Filters', RICH_FILTERS_CATALOG, 'richfilters_dashboards', 'richfilters_getRichFilter'],
    ['Gantt Charts for Structure', GANTT_CATALOG, 'gantt_schedules', 'gantt_getSchedule'],
    ['Email This Issue', JETI_CATALOG, 'jeti_emails', 'jeti_getIssueEmails'],
    ['WBS Gantt-Chart for Jira', WBS_GANTT_CATALOG, 'wbsgantt_schedules', 'wbsgantt_getSchedule'],
    ['BigTemplate', BIGTEMPLATE_CATALOG, 'bigtemplate_templates', 'bigtemplate_getTemplates'],
    ['BigGantt', BIGGANTT_CATALOG, 'biggantt_schedules', 'biggantt_getBoxSchedule'],
    ['Extension for Jira Service Management', JSD_EXTENSION_CATALOG, 'jsdext_portal', 'jsdext_getRequestTypeVisibility'],
    ['Jira Workflow Toolbox', JWT_CATALOG, 'jwt_automation', 'jwt_searchAuditLog'],
    ['Smart Checklists for Jira', SMART_CHECKLIST_CATALOG, 'smartchecklist_checklists', 'smartchecklist_getChecklists'],
    ['Issue Templates for Jira', ISSUE_TEMPLATES_CATALOG, 'issuetemplates_templates', 'issuetemplates_getAvailableTemplates'],
    ['Configuration Manager for Jira', CMJ_CATALOG, 'cmj_configuration', 'cmj_getAuditLog'],
    ['Exalate', EXALATE_CATALOG, 'exalate_sync', 'exalate_getErrors'],
    ['Planning Poker', PLANNING_POKER_CATALOG, 'planningpoker_estimation', 'planningpoker_getGames'],
    ['AIO Tests', AIO_TESTS_CATALOG, 'aiotests_testing', 'aiotests_getTestCases'],
    ['Easy Agile TeamRhythm', TEAMRHYTHM_CATALOG, 'teamrhythm_retros', 'teamrhythm_getRetros'],
    ['The Scheduler', THE_SCHEDULER_CATALOG, 'thescheduler_schedules', 'thescheduler_getScheduledIssues'],
    ['DevSamurai Resource Planning', RESOURCE_PLANNING_CATALOG, 'resourceplanning_planning', 'resourceplanning_getPlannedWork'],
    ['Backbone Work Sync', BACKBONE_CATALOG, 'backbone_sync', 'backbone_getIssueSync'],
    ['Calendar for Jira', CALENDAR_FOR_JIRA_CATALOG, 'calendarforjira_calendars', 'calendarforjira_getEvents'],
    ['OKR in Jira', OBOARD_CATALOG, 'oboard_okrs', 'oboard_searchElements'],
    ['Elements Connect', ELEMENTS_CONNECT_CATALOG, 'elementsconnect_fields', 'elementsconnect_getFieldValue'],
    ['Default Values', DEFAULT_VALUES_CATALOG, 'defaultvalues_templates', 'defaultvalues_getCreateDefaults'],
    ['Dynamic Forms', DYNAMIC_FORMS_CATALOG, 'dynamicforms_rules', 'dynamicforms_getVisibilityRules'],
    ['Elements Copy & Sync', COPY_SYNC_CATALOG, 'elementscopysync_configuration', 'elementscopysync_getOperations'],
    ['Risk Register', RISK_REGISTER_CATALOG, 'riskregister_risks', 'riskregister_findRisks'],
    ['Timetracker', TIMETRACKER_CATALOG, 'timetracker_worklogs', 'timetracker_findWorklogs'],
    ['Reports and Timesheets', REPORTS_TIMESHEETS_CATALOG, 'reportstimesheets_reports', 'reportstimesheets_listReports'],
    ['Capture for Jira', CAPTURE_CATALOG, 'capture_sessions', 'capture_findSessions'],
    ['Event Calendar for Jira', EVENT_CALENDAR_CATALOG, 'eventcalendar_events', 'eventcalendar_findEvents'],
    ['QMetry Test Management for Jira', QMETRY_CATALOG, 'qmetry_tests', 'qmetry_findTestCases'],
    ['Easy Templates for Jira', EASY_TEMPLATES_CATALOG, 'easytemplates_templates', 'easytemplates_getTemplate'],
    ['SIL Engine', SIL_ENGINE_CATALOG, 'silengine_scripts', 'silengine_getScriptFile'],
    ['Requirements & Test Management', RTM_CATALOG, 'rtm_tests', 'rtm_getTestCase'],
    ['Canned Responses', CANNED_RESPONSES_CATALOG, 'cannedresponses_templates', 'cannedresponses_getTemplate'],
    ['ESU', ESU_CATALOG, 'esu_sumups', 'esu_getSumUp'],
    ['Agile User Story Map', STORY_MAP_CATALOG, 'storymap_maps', 'storymap_listGoals'],
    ['easeRequirements', EASE_REQUIREMENTS_CATALOG, 'easereq_requirements', 'easereq_getTree'],
    ['Agile Poker', AGILE_POKER_CATALOG, 'agilepoker_sessions', 'agilepoker_getRounds'],
    ['Power Scripts', POWER_SCRIPTS_CATALOG, 'powerscripts_config', 'powerscripts_listListeners'],
    ['Slack for Jira', SLACK_CATALOG, 'slack_issues', 'slack_getIssueMentions'],
    ['Enterprise Mail Handler for Jira', JEMH_CATALOG, 'jemh_mail', 'jemh_listIncomingMail'],
    ['Automated Release Notes', RELEASE_NOTES_CATALOG, 'releasenotes_rules', 'releasenotes_listRules'],
    ['Project Configurator', PROJECT_CONFIGURATOR_CATALOG, 'projectconfigurator_history', 'projectconfigurator_listHistory'],
    ['Capacity Tracker', CAPACITY_TRACKER_CATALOG, 'capacitytracker_capacity', 'capacitytracker_getBoardCapacity'],
    ['QAlity Plus', QALITY_CATALOG, 'qality_tests', 'qality_listTestCycles'],
    ['IT Assets, License', ASSETIT_CATALOG, 'assetit_inventory', 'assetit_listAssets'],
    ['TFS4JIRA', TFS4JIRA_CATALOG, 'tfs4jira_checkins', 'tfs4jira_getIssueCheckins'],
    ['PORTFOLIO_ROADMAPS', PORTFOLIO_ROADMAPS_CATALOG, 'portfolioroadmaps_roadmaps', 'portfolioroadmaps_listRoadmaps'],
    ['Easy Agile Roadmaps', EASY_AGILE_ROADMAPS_CATALOG, 'easyagileroadmaps_roadmaps', 'easyagileroadmaps_getRoadmap'],
    ['Planyway', PLANYWAY_CATALOG, 'planyway_plans', 'planyway_listPlannedIssues'],
    ['Exporter', EXPORTER_CATALOG, 'exporter_schedules', 'exporter_listScheduledExports'],
    ['Versions Hierarchy', VERSIONS_HIERARCHY_CATALOG, 'versionshierarchy_tree', 'versionshierarchy_getTree'],
  ])('offers %s tools through the gateway by default, and lists them once TOOLSETS names their toolset', (_app, catalog, toolset, tool) => {
    const appTools = Object.entries(catalog.tools).filter(([, entry]) => entry.access !== 'destructive').map(([name]) => name);

    expect(allowedBy({}).filter((name) => appTools.includes(name))).toEqual([]);
    expect(gatewayBy({}).filter((name) => appTools.includes(name))).toEqual(appTools);
    expect(allowedBy({ TOOLSETS: `default,${toolset}` })).toContain(tool);
  });

  it('keeps the ScriptRunner tools that run or save code out of the tool search, listing them only once TOOLSETS names their toolset', () => {
    const runOrSave = Object.entries(SCRIPTRUNNER_CATALOG.tools).filter(([, entry]) => entry.access === 'destructive').map(([name]) => name);

    expect(runOrSave).toHaveLength(9);
    expect(runOrSave).toEqual(expect.arrayContaining(['scriptrunner_validateBuiltInScript', 'scriptrunner_previewBuiltInScript']));

    expect(gatewayBy({ TOOLSETS: 'all' }).filter((name) => runOrSave.includes(name))).toEqual([]);
    expect(gatewayBy({}).filter((name) => runOrSave.includes(name))).toEqual([]);
    expect(allowedBy({ TOOLSETS: 'default,scriptrunner_console' })).toContain('scriptrunner_runConsoleScript');
    expect(allowedBy({ TOOLSETS: 'default,scriptrunner_console', READ_ONLY_MODE: 'true' })).not.toContain('scriptrunner_runConsoleScript');
  });
});
