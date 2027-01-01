import {
  detectApps,
  mergeToolCatalogs,
  registerApps,
  withTimeout,
  type AppDetectionOptions,
  type PolicyRegistrar,
  type ProductApp,
  type ToolPolicy,
} from '@mcp-dc/common';
import type { JiraToolContext } from '../tools/context.js';
import { AIO_TESTS_CATALOG } from './aiotests/catalog.js';
import { probeAioTests } from './aiotests/client.js';
import { registerAioTestsReadTools } from './aiotests/read-tools.js';
import { ASSETS_CATALOG } from './assets/catalog.js';
import { startAssetsRequest } from './assets/client.js';
import { registerAssetsReadTools } from './assets/read-tools.js';
import { registerAssetsWriteTools } from './assets/write-tools.js';
import { BACKBONE_CATALOG } from './backbone/catalog.js';
import { probeBackbone } from './backbone/client.js';
import { registerBackboneReadTools } from './backbone/read-tools.js';
import { BIGGANTT_CATALOG } from './biggantt/catalog.js';
import { startBigGanttAuth } from './biggantt/client.js';
import { registerBigGanttReadTools } from './biggantt/read-tools.js';
import { BIGPICTURE_CATALOG } from './bigpicture/catalog.js';
import { startBigPictureAuth } from './bigpicture/client.js';
import { registerBigPictureReadTools } from './bigpicture/read-tools.js';
import { registerBigPictureWriteTools } from './bigpicture/write-tools.js';
import { BIGTEMPLATE_CATALOG } from './bigtemplate/catalog.js';
import { startBigTemplateAuth } from './bigtemplate/client.js';
import { registerBigTemplateReadTools } from './bigtemplate/read-tools.js';
import { CALENDAR_FOR_JIRA_CATALOG } from './calendarforjira/catalog.js';
import { probeCalendarForJira } from './calendarforjira/client.js';
import { registerCalendarForJiraReadTools } from './calendarforjira/read-tools.js';
import { CAPTURE_CATALOG } from './capture/catalog.js';
import { probeCapture } from './capture/client.js';
import { registerCaptureReadTools } from './capture/read-tools.js';
import { EVENT_CALENDAR_CATALOG } from './eventcalendar/catalog.js';
import { probeEventCalendar } from './eventcalendar/client.js';
import { registerEventCalendarReadTools } from './eventcalendar/read-tools.js';
import { QMETRY_CATALOG } from './qmetry/catalog.js';
import { probeQmetry } from './qmetry/client.js';
import { registerQmetryReadTools } from './qmetry/read-tools.js';
import { EASY_TEMPLATES_CATALOG } from './easytemplates/catalog.js';
import { probeEasyTemplates } from './easytemplates/client.js';
import { registerEasyTemplatesReadTools } from './easytemplates/read-tools.js';
import { SIL_ENGINE_CATALOG } from './silengine/catalog.js';
import { probeSilEngine } from './silengine/client.js';
import { registerSilEngineReadTools } from './silengine/read-tools.js';
import { RTM_CATALOG } from './rtm/catalog.js';
import { probeRtm } from './rtm/client.js';
import { registerRtmReadTools } from './rtm/read-tools.js';
import { CANNED_RESPONSES_CATALOG } from './cannedresponses/catalog.js';
import { probeCannedResponses } from './cannedresponses/client.js';
import { registerCannedResponsesReadTools } from './cannedresponses/read-tools.js';
import { ESU_CATALOG } from './esu/catalog.js';
import { probeEsu } from './esu/client.js';
import { registerEsuReadTools } from './esu/read-tools.js';
import { STORY_MAP_CATALOG } from './storymap/catalog.js';
import { probeStoryMap } from './storymap/client.js';
import { registerStoryMapReadTools } from './storymap/read-tools.js';
import { EASE_REQUIREMENTS_CATALOG } from './easerequirements/catalog.js';
import { probeEaseRequirements } from './easerequirements/client.js';
import { registerEaseRequirementsReadTools } from './easerequirements/read-tools.js';
import { AGILE_POKER_CATALOG } from './agilepoker/catalog.js';
import { probeAgilePoker } from './agilepoker/client.js';
import { registerAgilePokerReadTools } from './agilepoker/read-tools.js';
import { POWER_SCRIPTS_CATALOG } from './powerscripts/catalog.js';
import { probePowerScripts } from './powerscripts/client.js';
import { registerPowerScriptsReadTools } from './powerscripts/read-tools.js';
import { SLACK_CATALOG } from './slack/catalog.js';
import { probeSlack } from './slack/client.js';
import { registerSlackReadTools } from './slack/read-tools.js';
import { JEMH_CATALOG } from './jemh/catalog.js';
import { probeJemh } from './jemh/client.js';
import { registerJemhReadTools } from './jemh/read-tools.js';
import { RELEASE_NOTES_CATALOG } from './releasenotes/catalog.js';
import { probeReleaseNotes } from './releasenotes/client.js';
import { registerReleaseNotesReadTools } from './releasenotes/read-tools.js';
import { PROJECT_CONFIGURATOR_CATALOG } from './projectconfigurator/catalog.js';
import { probeProjectConfigurator } from './projectconfigurator/client.js';
import { registerProjectConfiguratorReadTools } from './projectconfigurator/read-tools.js';
import { CAPACITY_TRACKER_CATALOG } from './capacitytracker/catalog.js';
import { probeCapacityTracker } from './capacitytracker/client.js';
import { registerCapacityTrackerReadTools } from './capacitytracker/read-tools.js';
import { QALITY_CATALOG } from './qality/catalog.js';
import { probeQality } from './qality/client.js';
import { registerQalityReadTools } from './qality/read-tools.js';
import { ASSETIT_CATALOG } from './assetit/catalog.js';
import { probeAssetIt } from './assetit/client.js';
import { registerAssetItReadTools } from './assetit/read-tools.js';
import { TFS4JIRA_CATALOG } from './tfs4jira/catalog.js';
import { probeTfs4Jira } from './tfs4jira/client.js';
import { registerTfs4JiraReadTools } from './tfs4jira/read-tools.js';
import { PORTFOLIO_ROADMAPS_CATALOG } from './portfolioroadmaps/catalog.js';
import { probePortfolioRoadmaps } from './portfolioroadmaps/client.js';
import { registerPortfolioRoadmapsReadTools } from './portfolioroadmaps/read-tools.js';
import { EASY_AGILE_ROADMAPS_CATALOG } from './easyagileroadmaps/catalog.js';
import { probeEasyAgileRoadmaps } from './easyagileroadmaps/client.js';
import { registerEasyAgileRoadmapsReadTools } from './easyagileroadmaps/read-tools.js';
import { PLANYWAY_CATALOG } from './planyway/catalog.js';
import { probePlanyway } from './planyway/client.js';
import { registerPlanywayReadTools } from './planyway/read-tools.js';
import { EXPORTER_CATALOG } from './exporter/catalog.js';
import { probeExporter } from './exporter/client.js';
import { registerExporterReadTools } from './exporter/read-tools.js';
import { VERSIONS_HIERARCHY_CATALOG } from './versionshierarchy/catalog.js';
import { probeVersionsHierarchy } from './versionshierarchy/client.js';
import { registerVersionsHierarchyReadTools } from './versionshierarchy/read-tools.js';
import { OBOARD_CATALOG } from './oboard/catalog.js';
import { probeOboard } from './oboard/client.js';
import { registerOboardReadTools } from './oboard/read-tools.js';
import { ELEMENTS_CONNECT_CATALOG } from './elementsconnect/catalog.js';
import { probeElementsConnect } from './elementsconnect/client.js';
import { registerElementsConnectReadTools } from './elementsconnect/read-tools.js';
import { DEFAULT_VALUES_CATALOG } from './defaultvalues/catalog.js';
import { probeDefaultValues } from './defaultvalues/client.js';
import { registerDefaultValuesReadTools } from './defaultvalues/read-tools.js';
import { DYNAMIC_FORMS_CATALOG } from './dynamicforms/catalog.js';
import { probeDynamicForms } from './dynamicforms/client.js';
import { registerDynamicFormsReadTools } from './dynamicforms/read-tools.js';
import { COPY_SYNC_CATALOG } from './elementscopysync/catalog.js';
import { probeCopySync } from './elementscopysync/client.js';
import { registerCopySyncReadTools } from './elementscopysync/read-tools.js';
import { CMJ_CATALOG } from './cmj/catalog.js';
import { probeCmj } from './cmj/client.js';
import { registerCmjReadTools } from './cmj/read-tools.js';
import { DRAWIO_CATALOG } from './drawio/catalog.js';
import { registerGapTools } from './gaps.js';
import { startDrawioRequest } from './drawio/client.js';
import { registerDrawioReadTools } from './drawio/read-tools.js';
import { EXALATE_CATALOG } from './exalate/catalog.js';
import { probeExalate } from './exalate/client.js';
import { registerExalateReadTools } from './exalate/read-tools.js';
import { GANTT_CATALOG } from './gantt/catalog.js';
import { startGanttRequest } from './gantt/client.js';
import { registerGanttReadTools } from './gantt/read-tools.js';
import { GIT_INTEGRATION_CATALOG } from './gitintegration/catalog.js';
import { startGitIntegrationRequest } from './gitintegration/client.js';
import { registerGitIntegrationReadTools } from './gitintegration/read-tools.js';
import { INBOX_CATALOG } from './inbox/catalog.js';
import { startInboxRequest } from './inbox/client.js';
import { registerInboxReadTools } from './inbox/read-tools.js';
import { registerInboxWriteTools } from './inbox/write-tools.js';
import { ISSUE_TEMPLATES_CATALOG } from './issuetemplates/catalog.js';
import { startIssueTemplatesRequest } from './issuetemplates/client.js';
import { registerIssueTemplatesReadTools } from './issuetemplates/read-tools.js';
import { JETI_CATALOG } from './jeti/catalog.js';
import { startJetiRequest } from './jeti/client.js';
import { registerJetiReadTools } from './jeti/read-tools.js';
import { JMWE_CATALOG } from './jmwe/catalog.js';
import { startJmweRequest } from './jmwe/client.js';
import { registerJmweOptInTools } from './jmwe/opt-in-tools.js';
import { registerJmweReadTools } from './jmwe/read-tools.js';
import { JSD_EXTENSION_CATALOG } from './jsdextension/catalog.js';
import { startJsdExtensionRequest } from './jsdextension/client.js';
import { registerJsdExtensionReadTools } from './jsdextension/read-tools.js';
import { JWT_CATALOG } from './jwt/catalog.js';
import { startJwtRequest } from './jwt/client.js';
import { registerJwtReadTools } from './jwt/read-tools.js';
import { PLANNING_POKER_CATALOG } from './planningpoker/catalog.js';
import { probePlanningPoker } from './planningpoker/client.js';
import { registerPlanningPokerReadTools } from './planningpoker/read-tools.js';
import { REFINED_CATALOG } from './refined/catalog.js';
import { startRefinedRequest } from './refined/client.js';
import { registerRefinedReadTools } from './refined/read-tools.js';
import { RESOURCE_PLANNING_CATALOG } from './resourceplanning/catalog.js';
import { probeResourcePlanning } from './resourceplanning/client.js';
import { registerResourcePlanningReadTools } from './resourceplanning/read-tools.js';
import { RICH_FILTERS_CATALOG } from './richfilters/catalog.js';
import { startRichFiltersRequest } from './richfilters/client.js';
import { registerRichFiltersReadTools } from './richfilters/read-tools.js';
import { RISK_REGISTER_CATALOG } from './riskregister/catalog.js';
import { probeRiskRegister } from './riskregister/client.js';
import { registerRiskRegisterReadTools } from './riskregister/read-tools.js';
import { TIMETRACKER_CATALOG } from './timetracker/catalog.js';
import { probeTimetracker } from './timetracker/client.js';
import { registerTimetrackerReadTools } from './timetracker/read-tools.js';
import { REPORTS_TIMESHEETS_CATALOG } from './reportstimesheets/catalog.js';
import { probeReportsTimesheets } from './reportstimesheets/client.js';
import { registerReportsTimesheetsReadTools } from './reportstimesheets/read-tools.js';
import { ROADMAPS_CATALOG } from './roadmaps/catalog.js';
import { startRoadmapsRequest } from './roadmaps/client.js';
import { registerRoadmapsReadTools } from './roadmaps/read-tools.js';
import { SCRIPTRUNNER_CATALOG } from './scriptrunner/catalog.js';
import { startScriptRunnerRequest } from './scriptrunner/client.js';
import { registerScriptRunnerReadTools } from './scriptrunner/read-tools.js';
import { registerScriptRunnerOptInTools } from './scriptrunner/opt-in-tools.js';
import { SMART_CHECKLIST_CATALOG } from './smartchecklist/catalog.js';
import { startSmartChecklistRequest } from './smartchecklist/client.js';
import { registerSmartChecklistReadTools } from './smartchecklist/read-tools.js';
import { STAGIL_CATALOG } from './stagil/catalog.js';
import { startStagilRequest } from './stagil/client.js';
import { registerStagilReadTools } from './stagil/read-tools.js';
import { registerStagilWriteTools } from './stagil/write-tools.js';
import { STRUCTURE_CATALOG } from './structure/catalog.js';
import { startStructureRequest } from './structure/client.js';
import { registerStructureReadTools } from './structure/read-tools.js';
import { registerStructureWriteTools } from './structure/write-tools.js';
import { TEAMRHYTHM_CATALOG } from './teamrhythm/catalog.js';
import { probeTeamRhythm } from './teamrhythm/client.js';
import { registerTeamRhythmReadTools } from './teamrhythm/read-tools.js';
import { TEMPO_CATALOG } from './tempo/catalog.js';
import { startTempoRequest } from './tempo/client.js';
import { registerTempoReadTools } from './tempo/read-tools.js';
import { registerTempoWriteTools } from './tempo/write-tools.js';
import { TEMPO_PLANNER_CATALOG } from './tempoplanner/catalog.js';
import { startTempoPlannerRequest } from './tempoplanner/client.js';
import { registerTempoPlannerReadTools } from './tempoplanner/read-tools.js';
import { registerTempoPlannerWriteTools } from './tempoplanner/write-tools.js';
import { THE_SCHEDULER_CATALOG } from './thescheduler/catalog.js';
import { probeTheScheduler } from './thescheduler/client.js';
import { registerTheSchedulerReadTools } from './thescheduler/read-tools.js';
import { TIMESHEET_TRACKING_CATALOG } from './timesheettracking/catalog.js';
import { startTimesheetTrackingRequest } from './timesheettracking/client.js';
import { registerTimesheetTrackingReadTools } from './timesheettracking/read-tools.js';
import { TIME_TO_SLA_CATALOG } from './timetosla/catalog.js';
import { startTimeToSlaRequest } from './timetosla/client.js';
import { registerTimeToSlaReadTools } from './timetosla/read-tools.js';
import { WBS_GANTT_CATALOG } from './wbsgantt/catalog.js';
import { startWbsGanttRequest } from './wbsgantt/client.js';
import { registerWbsGanttReadTools } from './wbsgantt/read-tools.js';
import { XRAY_CATALOG } from './xray/catalog.js';
import { startXrayRequest } from './xray/client.js';
import { registerXrayReadTools } from './xray/read-tools.js';
import { registerXrayWriteTools } from './xray/write-tools.js';
import { ZEPHYR_CATALOG } from './zephyr/catalog.js';
import { startZephyrRequest } from './zephyr/client.js';
import { registerZephyrReadTools } from './zephyr/read-tools.js';
import { registerZephyrWriteTools } from './zephyr/write-tools.js';
import { ZEPHYR_ESSENTIAL_CATALOG } from './zephyressential/catalog.js';
import { startZephyrEssentialRequest } from './zephyressential/client.js';
import { registerZephyrEssentialReadTools } from './zephyressential/read-tools.js';
import { registerZephyrEssentialWriteTools } from './zephyressential/write-tools.js';

/** Jira apps (Marketplace plugins) whose REST APIs this server can use; see detectApps in common. */

export const JIRA_APPS_ENV_VAR = 'JIRA_APPS';

export type JiraApp = ProductApp<JiraToolContext>;

export const JIRA_APPS: JiraApp[] = [
  {
    id: 'xray',
    name: 'Xray',
    pluginKeys: ['com.xpandit.plugins.xray'],
    catalog: XRAY_CATALOG,
    probe: (timeoutMs) => withTimeout(startXrayRequest('1.0', { method: 'GET', url: '/api/settings/teststatuses' }), timeoutMs),
    register: (tools, context) => {
      registerXrayReadTools(tools, context);
      registerXrayWriteTools(tools, context);
    },
  },
  {
    id: 'scriptrunner',
    name: 'ScriptRunner',
    pluginKeys: ['com.onresolve.jira.groovy.groovyrunner'],
    catalog: SCRIPTRUNNER_CATALOG,
    // Any signed-in user may read the JQL function docs, unlike most ScriptRunner routes.
    probe: (timeoutMs) => withTimeout(startScriptRunnerRequest('scriptrunner-jira', { method: 'GET', url: '/jqlfunctions/docs' }), timeoutMs),
    register: (tools, context) => {
      registerScriptRunnerReadTools(tools, context);
      registerScriptRunnerOptInTools(tools, context);
    },
  },
  {
    id: 'drawio',
    name: 'draw.io',
    pluginKeys: ['com.mxgraph.jira.plugins.drawio'],
    catalog: DRAWIO_CATALOG,
    // Every signed-in user has a list of shape libraries, often empty.
    probe: (timeoutMs) => withTimeout(startDrawioRequest({ method: 'GET', url: '/library/list' }), timeoutMs),
    register: registerDrawioReadTools,
  },
  {
    id: 'zephyr',
    name: 'Zephyr',
    pluginKeys: ['com.kanoah.test-manager'],
    catalog: ZEPHYR_CATALOG,
    probe: (timeoutMs) => withTimeout(startZephyrRequest({ method: 'GET', url: '/healthcheck' }), timeoutMs),
    register: (tools, context) => {
      registerZephyrReadTools(tools, context);
      registerZephyrWriteTools(tools, context);
    },
  },
  {
    id: 'bigpicture',
    name: 'BigPicture',
    pluginKeys: ['eu.softwareplant.bigpicture'],
    catalog: BIGPICTURE_CATALOG,
    // BigPicture's API needs its own token, from this route, which any signed-in user may call.
    probe: (timeoutMs) => withTimeout(startBigPictureAuth(), timeoutMs),
    register: (tools, context) => {
      registerBigPictureReadTools(tools, context);
      registerBigPictureWriteTools(tools, context);
    },
  },
  {
    id: 'tempo',
    name: 'Tempo Timesheets',
    pluginKeys: ['is.origo.jira.tempo-plugin'],
    catalog: TEMPO_CATALOG,
    probe: (timeoutMs) => withTimeout(startTempoRequest({ method: 'GET', url: '/period/current' }), timeoutMs),
    register: (tools, context) => {
      registerTempoReadTools(tools, context);
      registerTempoWriteTools(tools, context);
    },
  },
  {
    id: 'jmwe',
    name: 'JMWE',
    pluginKeys: ['com.innovalog.jmwe.jira-misc-workflow-extensions'],
    catalog: JMWE_CATALOG,
    probe: (timeoutMs) => withTimeout(startJmweRequest({ method: 'GET', url: '/status/picker' }), timeoutMs),
    register: (tools, context) => {
      registerJmweReadTools(tools, context);
      registerJmweOptInTools(tools, context);
    },
  },
  {
    id: 'structure',
    name: 'Structure',
    pluginKeys: ['com.almworks.jira.structure'],
    catalog: STRUCTURE_CATALOG,
    // Structure's documented structure search; a signed-in user who may use Structure gets a page, often empty.
    probe: (timeoutMs) => withTimeout(startStructureRequest({ method: 'GET', url: '/structure', query: { limit: 1 } }), timeoutMs),
    register: (tools, context) => {
      registerStructureReadTools(tools, context);
      registerStructureWriteTools(tools, context);
    },
  },
  {
    id: 'timesheettracking',
    name: 'Timesheet Tracking',
    pluginKeys: ['com.tda.timesheet.report'],
    catalog: TIMESHEET_TRACKING_CATALOG,
    // Jira's time tracking settings as the app reads them, for any signed-in user.
    probe: (timeoutMs) => withTimeout(startTimesheetTrackingRequest({ method: 'GET', url: '/reportrestglobal/get-jira-settings' }), timeoutMs),
    register: registerTimesheetTrackingReadTools,
  },
  {
    id: 'zephyressential',
    name: 'Zephyr Essential',
    pluginKeys: ['com.thed.zephyr.je'],
    catalog: ZEPHYR_ESSENTIAL_CATALOG,
    // The execution statuses, for any signed-in user.
    probe: (timeoutMs) => withTimeout(startZephyrEssentialRequest({ method: 'GET', url: '/util/testExecutionStatus' }), timeoutMs),
    register: (tools, context) => {
      registerZephyrEssentialReadTools(tools, context);
      registerZephyrEssentialWriteTools(tools, context);
    },
  },
  {
    id: 'tempoplanner',
    name: 'Tempo Capacity Planner',
    pluginKeys: ['com.tempoplugin.tempo-planner'],
    catalog: TEMPO_PLANNER_CATALOG,
    // Plans on one day in 1970, which is none: Tempo's planning API answers whenever Capacity Planner or Timesheets serves it.
    probe: (timeoutMs) => withTimeout(startTempoPlannerRequest({
      method: 'GET', url: '/allocation', query: { startDate: '1970-01-01', endDate: '1970-01-01' },
    }), timeoutMs),
    register: (tools, context) => {
      registerTempoPlannerReadTools(tools, context);
      registerTempoPlannerWriteTools(tools, context);
    },
  },
  {
    id: 'gitintegration',
    name: 'Git Integration for Jira',
    pluginKeys: ['com.xiplink.jira.git.jira_git_plugin'],
    catalog: GIT_INTEGRATION_CATALOG,
    // One repository in short form, of those the user may see.
    probe: (timeoutMs) => withTimeout(startGitIntegrationRequest({
      method: 'GET', url: '/repository', query: { short: true, offset: 0, limit: 1 },
    }), timeoutMs),
    register: registerGitIntegrationReadTools,
  },
  {
    id: 'inbox',
    name: 'Inbox for Jira',
    pluginKeys: ['com.inboxforjira.inbox'],
    catalog: INBOX_CATALOG,
    // The signed-in user's unread count, which changes nothing.
    probe: (timeoutMs) => withTimeout(startInboxRequest({ method: 'GET', url: '/message/count/unread' }), timeoutMs),
    register: (tools, context) => {
      registerInboxReadTools(tools, context);
      registerInboxWriteTools(tools, context);
    },
  },
  {
    id: 'assets',
    name: 'Assets',
    pluginKeys: ['com.riadalabs.jira.plugins.insight'],
    catalog: ASSETS_CATALOG,
    // The object schemas the user may see. Assets comes with Jira Service Management, so Jira Software alone answers 404.
    probe: (timeoutMs) => withTimeout(startAssetsRequest({ method: 'GET', url: '/objectschema/list' }), timeoutMs),
    register: (tools, context) => {
      registerAssetsReadTools(tools, context);
      registerAssetsWriteTools(tools, context);
    },
  },
  {
    id: 'refined',
    name: 'Refined for Jira Service Management',
    pluginKeys: ['com.refinedwiki.jira.servicedesk.refinedtheme'],
    catalog: REFINED_CATALOG,
    // The sites the user may view; Refined answers it to any signed-in user, with an empty list if none.
    probe: (timeoutMs) => withTimeout(startRefinedRequest({ method: 'GET', url: '/site' }), timeoutMs),
    register: registerRefinedReadTools,
  },
  {
    id: 'timetosla',
    name: 'Time to SLA',
    pluginKeys: ['plugin.tts'],
    catalog: TIME_TO_SLA_CATALOG,
    // The Time to SLA field of an issue that can't exist: the app answers 200 with success false before any permission check.
    probe: (timeoutMs) => withTimeout(startTimeToSlaRequest({
      method: 'GET', url: '/sla/timeToSla/{issueKey}', path: { issueKey: 'TTS-0' },
    }), timeoutMs),
    register: registerTimeToSlaReadTools,
  },
  {
    id: 'roadmaps',
    name: 'Advanced Roadmaps',
    pluginKeys: ['com.radiantminds.roadmaps-jira', 'com.atlassian.jpo', 'com.atlassian.teams'],
    catalog: ROADMAPS_CATALOG,
    // The teams API's heartbeat, which answers any signed-in user; reading teams needs the shared team management permission.
    probe: (timeoutMs) => withTimeout(startRoadmapsRequest({ method: 'GET', url: '/heartbeat' }), timeoutMs),
    register: registerRoadmapsReadTools,
  },
  {
    id: 'stagil',
    name: 'STAGIL Tables and Checklists',
    pluginKeys: ['de.stagil.jira.stagil-table-field'],
    catalog: STAGIL_CATALOG,
    // STAGIL's own list of its table fields and their configurations, which answers any signed-in user while the app is licensed.
    probe: (timeoutMs) => withTimeout(startStagilRequest({ method: 'GET', url: '/tableNavigator' }), timeoutMs),
    register: (tools, context) => {
      registerStagilReadTools(tools, context);
      registerStagilWriteTools(tools, context);
    },
  },
  {
    id: 'richfilters',
    name: 'Rich Filters for Jira Dashboards',
    pluginKeys: ['com.qotilabs.jira.rich-filters-plugin'],
    catalog: RICH_FILTERS_CATALOG,
    // The app's license status, which any signed-in user may read and which changes nothing.
    probe: (timeoutMs) => withTimeout(startRichFiltersRequest({ method: 'GET', url: '/rich-filters/license-status' }), timeoutMs),
    register: registerRichFiltersReadTools,
  },
  {
    id: 'gantt',
    name: 'Gantt Charts for Structure',
    pluginKeys: ['com.almworks.structure.gantt'],
    catalog: GANTT_CATALOG,
    // Charts by a name no chart is expected to have: Gantt answers [] to any signed-in user while it is licensed, and 403 when not.
    probe: (timeoutMs) => withTimeout(startGanttRequest({ method: 'GET', url: '/gantt/', query: { name: 'mcp-detection' } }), timeoutMs),
    register: registerGanttReadTools,
  },
  {
    id: 'jeti',
    name: 'Email This Issue',
    pluginKeys: ['com.metainf.jira.plugin.emailissue'],
    catalog: JETI_CATALOG,
    // Validates an empty JQL, which answers "true" to any signed-in user and does nothing else, licensed or not.
    probe: (timeoutMs) => withTimeout(startJetiRequest({ method: 'GET', url: '/validate/jql' }), timeoutMs),
    register: registerJetiReadTools,
  },
  {
    id: 'wbsgantt',
    name: 'WBS Gantt-Chart for Jira',
    pluginKeys: ['jp.ricksoft.plugins.wbsgantt-for-jira'],
    catalog: WBS_GANTT_CATALOG,
    // Jira's statuses as WBS Gantt-Chart lists them: any signed-in user may read them, and it changes nothing.
    probe: (timeoutMs) => withTimeout(startWbsGanttRequest({ method: 'GET', url: '/status' }), timeoutMs),
    register: registerWbsGanttReadTools,
  },
  {
    id: 'bigtemplate',
    name: 'BigTemplate',
    catalog: BIGTEMPLATE_CATALOG,
    pluginKeys: ['softwareplant.bigtemplate'],
    // BigTemplate's token for the signed-in user, which every other call needs; any signed-in user may ask for it.
    probe: (timeoutMs) => withTimeout(startBigTemplateAuth(), timeoutMs),
    register: registerBigTemplateReadTools,
  },
  {
    id: 'biggantt',
    name: 'BigGantt',
    catalog: BIGGANTT_CATALOG,
    pluginKeys: ['eu.softwareplant.biggantt'],
    // BigGantt's token for the signed-in user, which every other call needs; any signed-in user may ask for it.
    probe: (timeoutMs) => withTimeout(startBigGanttAuth(), timeoutMs),
    register: registerBigGanttReadTools,
  },
  {
    id: 'jsdextension',
    name: 'Extension for Jira Service Management',
    catalog: JSD_EXTENSION_CATALOG,
    pluginKeys: ['com.intenso.jira.plugins.jsd-extender'],
    // Whether the signed-in user may share portal links, which any licensed user may ask and which changes nothing.
    probe: (timeoutMs) => withTimeout(startJsdExtensionRequest({ method: 'GET', url: '/jsdextender/jsdextenerlinks/sharepermission' }), timeoutMs),
    register: registerJsdExtensionReadTools,
  },
  {
    id: 'jwt',
    name: 'Jira Workflow Toolbox',
    catalog: JWT_CATALOG,
    pluginKeys: ['com.fca.jira.plugins.workflowToolbox.workflow-toolbox'],
    // The server time zone's name for calculated fields, which any signed-in user may read and which changes nothing.
    probe: (timeoutMs) => withTimeout(startJwtRequest({ method: 'GET', url: '/timezone', query: { timezoneValue: 'SERVER_LOCAL' } }), timeoutMs),
    register: registerJwtReadTools,
  },
  {
    id: 'smartchecklist',
    name: 'Smart Checklists for Jira',
    catalog: SMART_CHECKLIST_CATALOG,
    pluginKeys: ['rw-smart-checklist-biz'],
    // Smart Checklists' feature flags, which any signed-in user may read and which change nothing.
    probe: (timeoutMs) => withTimeout(startSmartChecklistRequest({ method: 'GET', url: '/features' }), timeoutMs),
    register: registerSmartChecklistReadTools,
  },
  {
    id: 'issuetemplates',
    name: 'Issue Templates for Jira',
    catalog: ISSUE_TEMPLATES_CATALOG,
    pluginKeys: ['com.intenso.jira.issue-templates'],
    // The template categories, which any signed-in user may read and which change nothing.
    probe: (timeoutMs) => withTimeout(startIssueTemplatesRequest({ method: 'GET', url: '/template/category/all' }), timeoutMs),
    register: registerIssueTemplatesReadTools,
  },
  {
    id: 'cmj',
    name: 'Configuration Manager for Jira',
    catalog: CMJ_CATALOG,
    pluginKeys: ['com.botronsoft.jira.configurationmanager'],
    // The snapshot list, which changes nothing; CMJ answers administrators only, and a refusal leaves it out quietly.
    probe: probeCmj,
    register: registerCmjReadTools,
  },
  {
    id: 'exalate',
    name: 'Exalate',
    catalog: EXALATE_CATALOG,
    pluginKeys: ['com.exalate.jiranode'],
    // GET /isauthenticated, which answers any signed-in user with 204 and changes nothing.
    probe: probeExalate,
    register: registerExalateReadTools,
  },
  {
    id: 'planningpoker',
    name: 'Planning Poker',
    catalog: PLANNING_POKER_CATALOG,
    pluginKeys: ['agile.estimation.3.0_private'],
    // GET /game/last, the signed-in user's latest game or nothing, which changes nothing.
    probe: probePlanningPoker,
    register: registerPlanningPokerReadTools,
  },
  {
    id: 'aiotests',
    name: 'AIO Tests',
    catalog: AIO_TESTS_CATALOG,
    pluginKeys: ['com.kaanha.jira.tcms'],
    // GET /rest/aio-tcms/1.0/user/keep-alive, 200 with no body for any signed-in user, which changes nothing.
    probe: probeAioTests,
    register: registerAioTestsReadTools,
  },
  {
    id: 'teamrhythm',
    name: 'Easy Agile TeamRhythm',
    catalog: TEAMRHYTHM_CATALOG,
    pluginKeys: ['com.kretar.jira.plugin.user-story-map'],
    // GET /rest/eausm/1.0/user/properties, the signed-in user's own TeamRhythm settings, which changes nothing.
    probe: probeTeamRhythm,
    register: registerTeamRhythmReadTools,
  },
  {
    id: 'thescheduler',
    name: 'The Scheduler',
    catalog: THE_SCHEDULER_CATALOG,
    pluginKeys: ['pl.com.tt.jira.plugin.theschedulerpro'],
    // GET /rest/thescheduler/1.0/users/user-timezone, the signed-in user's time zone, which changes nothing.
    probe: probeTheScheduler,
    register: registerTheSchedulerReadTools,
  },
  {
    id: 'resourceplanning',
    name: 'DevSamurai Resource Planning',
    catalog: RESOURCE_PLANNING_CATALOG,
    pluginKeys: ['com.devsamurai.plugin.jira.team-board'],
    // GET /rest/tbps/1.0/site/dateformat, Jira's date picker format, which changes nothing.
    probe: probeResourcePlanning,
    register: registerResourcePlanningReadTools,
  },
  {
    id: 'backbone',
    name: 'Backbone Work Sync',
    catalog: BACKBONE_CATALOG,
    pluginKeys: ['com.k15t.backbone.backbone-issue-sync'],
    // GET /plugins/servlet/backbone-issue-sync/api/1/backboneInfo, Backbone's name and version, which changes nothing.
    probe: probeBackbone,
    register: registerBackboneReadTools,
  },
  {
    id: 'calendarforjira',
    name: 'Calendar for Jira',
    catalog: CALENDAR_FOR_JIRA_CATALOG,
    pluginKeys: ['doitbetter.calendar'],
    // GET /rest/doitbetter-calendar/1.0/timeZone/regions, the time zone regions it offers, which changes nothing.
    probe: probeCalendarForJira,
    register: registerCalendarForJiraReadTools,
  },
  {
    id: 'oboard',
    name: 'OKR in Jira',
    catalog: OBOARD_CATALOG,
    pluginKeys: ['okrplugin_prod'],
    // GET /rest/oboard/1.0/getPluginInfo, the app's version, which changes nothing.
    probe: probeOboard,
    register: registerOboardReadTools,
  },
  {
    id: 'elementsconnect',
    name: 'Elements Connect',
    catalog: ELEMENTS_CONNECT_CATALOG,
    pluginKeys: ['com.valiantys.jira.plugins.SQLFeed'],
    // GET /rest/elements-connect/3.0/nFeed/field/input/configuration with no field ids, an empty list, which changes nothing.
    probe: probeElementsConnect,
    register: registerElementsConnectReadTools,
  },
  {
    id: 'defaultvalues',
    name: 'Default Values for \'Create Issue\' screen',
    catalog: DEFAULT_VALUES_CATALOG,
    pluginKeys: ['com.gebsun.plugins.jira.defaultvalues'],
    // GET on the app's one POST route, which Jira answers 405 without running it while the app is installed.
    probe: probeDefaultValues,
    register: registerDefaultValuesReadTools,
  },
  {
    id: 'dynamicforms',
    name: 'Dynamic Forms for Jira',
    catalog: DYNAMIC_FORMS_CATALOG,
    pluginKeys: ['com.intenso.jira.plugin.dynamic-forms'],
    probe: probeDynamicForms,
    register: registerDynamicFormsReadTools,
  },
  {
    id: 'elementscopysync',
    name: 'Elements Copy & Sync',
    catalog: COPY_SYNC_CATALOG,
    pluginKeys: ['com.valiantys.jira.plugins.exocet.jira-plugin-exocet-pro'],
    // GET /rest/exocet/1.0/exocet/admin/models/labels, the labels its configuration is filtered by; changes nothing.
    probe: probeCopySync,
    register: registerCopySyncReadTools,
  },
  {
    id: 'riskregister',
    name: 'Risk Register',
    catalog: RISK_REGISTER_CATALOG,
    pluginKeys: ['com.projectbalm.riskregister.riskregister-jira'],
    // GET /rest/projectbalm/riskregister/1.0/models, the risk models, open to any signed-in user; changes nothing.
    probe: probeRiskRegister,
    register: registerRiskRegisterReadTools,
  },
  {
    id: 'timetracker',
    name: 'Timetracker',
    catalog: TIMETRACKER_CATALOG,
    pluginKeys: ['org.everit.jira.timetracker.plugin'],
    // GET /rest/jttp-rest/latest/worklog-category/getEnabledCategories, the worklog attributes; changes nothing.
    probe: probeTimetracker,
    register: registerTimetrackerReadTools,
  },
  {
    id: 'reportstimesheets',
    name: 'Reports and Timesheets for Jira',
    catalog: REPORTS_TIMESHEETS_CATALOG,
    pluginKeys: ['com.kaanha.reports'],
    // GET /rest/aio-jr/1.0/public/ping, which answers UP without making the app's profile of anyone; changes nothing.
    probe: probeReportsTimesheets,
    register: registerReportsTimesheetsReadTools,
  },
  {
    id: 'capture',
    name: 'Capture for Jira',
    catalog: CAPTURE_CATALOG,
    pluginKeys: ['com.atlassian.bonfire.plugin'],
    // GET /rest/bonfire/1.0/plugin/details, the app's version and build; changes nothing.
    probe: probeCapture,
    register: registerCaptureReadTools,
  },
  {
    id: 'eventcalendar',
    name: 'Event Calendar for Jira',
    catalog: EVENT_CALENDAR_CATALOG,
    pluginKeys: ['aldeva.app.jira.team.calendar'],
    // GET /secure/EventTypesGetAction.jspa, the app's fixed list of event types, which reads no table; changes nothing.
    probe: probeEventCalendar,
    register: registerEventCalendarReadTools,
  },
  {
    id: 'qmetry',
    name: 'QMetry Test Management for Jira',
    catalog: QMETRY_CATALOG,
    pluginKeys: ['com.infostretch.QmetryTestManager'],
    // GET /rest/qtm4j/ui/latest/projects with one result, a page of the projects QMetry is on for; changes nothing.
    probe: probeQmetry,
    register: registerQmetryReadTools,
  },
  {
    id: 'easytemplates',
    name: 'Easy Templates for Jira',
    catalog: EASY_TEMPLATES_CATALOG,
    pluginKeys: ['com.appliger.jira.templates'],
    // GET /rest/et/api/1.0/platform/context, whether Jira Software is installed; reads no template, changes nothing.
    probe: probeEasyTemplates,
    register: registerEasyTemplatesReadTools,
  },
  {
    id: 'silengine',
    name: 'SIL Engine',
    catalog: SIL_ENGINE_CATALOG,
    pluginKeys: ['com.keplerrominfo.jira.plugins.commons'],
    // GET /rest/keplerrominfo/commons/latest/common/issuetype/expand without ids: an empty list for anyone signed in.
    probe: probeSilEngine,
    register: registerSilEngineReadTools,
  },
  {
    id: 'rtm',
    name: 'Requirements & Test Management for Jira',
    catalog: RTM_CATALOG,
    pluginKeys: ['com.deviniti.atlassian.apps.rtm'],
    // GET /rest/rtm/1.0/testkey/mcp-dc-probe, whether a test key no item has is free: true; changes nothing.
    probe: probeRtm,
    register: registerRtmReadTools,
  },
  {
    id: 'cannedresponses',
    name: 'Canned Responses Pro Templates for Jira',
    catalog: CANNED_RESPONSES_CATALOG,
    pluginKeys: ['com.spartez.jira.plugins.commenttemplates'],
    // GET /rest/comment-templates/1.0/license, whether the app's licence is valid; answers anyone, changes nothing.
    probe: probeCannedResponses,
    register: registerCannedResponsesReadTools,
  },
  {
    id: 'esu',
    name: 'ESU - Progress Bars, Budget & Hierarchy Sum-Up',
    catalog: ESU_CATALOG,
    pluginKeys: ['aptis.plugins.epicSumUp'],
    // GET /rest/aptis/plugins/epicSumUp/1.0/licenseValidator, whether the app's licence is valid; changes nothing.
    probe: probeEsu,
    register: registerEsuReadTools,
  },
  {
    id: 'storymap',
    name: 'Agile User Story Map, Portfolio Roadmaps & Persona for Jira',
    catalog: STORY_MAP_CATALOG,
    pluginKeys: ['com.devsamurai.plugin.jira.story-mapping'],
    // GET /plugins/servlet/smb/app, the app's version, which reads none of its tables; changes nothing.
    probe: probeStoryMap,
    register: registerStoryMapReadTools,
  },
  {
    id: 'easerequirements',
    name: 'easeRequirements - Requirements Management for Jira',
    catalog: EASE_REQUIREMENTS_CATALOG,
    pluginKeys: ['com.easesolutions.jira.plugins.requirements'],
    // GET /rest/com.easesolutions.jira.plugins.requirements/1.0/version, the app's version; changes nothing.
    probe: probeEaseRequirements,
    register: registerEaseRequirementsReadTools,
  },
  {
    id: 'agilepoker',
    name: 'Agile Poker for Jira',
    catalog: AGILE_POKER_CATALOG,
    pluginKeys: ['com.spartez.jira.plugins.jiraplanningpoker'],
    // GET /rest/pokerng/1.0/global-settings, how the app's pages connect for live updates; changes nothing.
    probe: probeAgilePoker,
    register: registerAgilePokerReadTools,
  },
  {
    id: 'powerscripts',
    name: 'Power Scripts for Jira',
    catalog: POWER_SCRIPTS_CATALOG,
    pluginKeys: ['com.keplerrominfo.jira.plugins.jjupin'],
    // GET on the app's one POST route, which Jira answers 405 without running it while the app is installed.
    probe: probePowerScripts,
    register: registerPowerScriptsReadTools,
  },
  {
    id: 'slack',
    name: 'Slack for Jira Data Center',
    catalog: SLACK_CATALOG,
    pluginKeys: ['com.atlassian.jira.plugins.jira-slack-server-integration-plugin'],
    // GET /rest/slack/1.0/info, the app's name and version, which it gives anyone; changes nothing.
    probe: probeSlack,
    register: registerSlackReadTools,
  },
  {
    id: 'jemh',
    name: 'Enterprise Mail Handler for Jira (JEMH)',
    catalog: JEMH_CATALOG,
    pluginKeys: ['com.javahollic.jira.jemh-ui'],
    // GET on the app's POST /api/auditing/search, which Jira answers 405 without running it while the app is installed.
    probe: probeJemh,
    register: registerJemhReadTools,
  },
  {
    id: 'releasenotes',
    name: 'Automated Release Notes & Reports for Jira',
    catalog: RELEASE_NOTES_CATALOG,
    pluginKeys: ['amoeboids.releasenotes'],
    // GET on the app's POST /calendar/formatDate, which Jira answers 405 without running it while the app is installed.
    probe: probeReleaseNotes,
    register: registerReleaseNotesReadTools,
  },
  {
    id: 'projectconfigurator',
    name: 'Project Configurator for Jira',
    catalog: PROJECT_CONFIGURATOR_CATALOG,
    pluginKeys: ['com.awnaba.projectconfigurator.projectconfigurator'],
    // GET /history-log/total/1, a count that changes nothing; the app's filter answers 403 to all but system admins.
    probe: probeProjectConfigurator,
    register: registerProjectConfiguratorReadTools,
  },
  {
    id: 'capacitytracker',
    name: 'Capacity Tracker',
    catalog: CAPACITY_TRACKER_CATALOG,
    pluginKeys: ['capacity-tracker-plugin'],
    // GET /license/status, whether the app's licence is valid; it reads no board and changes nothing.
    probe: probeCapacityTracker,
    register: registerCapacityTrackerReadTools,
  },
  {
    id: 'qality',
    name: 'QAlity Plus - Test Management for Jira',
    catalog: QALITY_CATALOG,
    pluginKeys: ['com.soldevelo.apps.test_management_premium'],
    // GET /attachments/config, whether Jira allows attachments; the app reads nothing of its own and changes nothing.
    probe: probeQality,
    register: registerQalityReadTools,
  },
  {
    id: 'assetit',
    name: 'IT Assets, License - Asset Management for Jira',
    catalog: ASSETIT_CATALOG,
    pluginKeys: ['com.devsamurai.plugin.jira.asset'],
    // GET /permissions/user, what the app lets the caller do; it reads their permission groups and changes nothing.
    probe: probeAssetIt,
    register: registerAssetItReadTools,
  },
  {
    id: 'tfs4jira',
    name: 'TFS4JIRA Azure DevOps integration',
    catalog: TFS4JIRA_CATALOG,
    pluginKeys: ['com.spartez.jira.plugins.bork.tfs4jira'],
    // GET /sync/configuration, which the app gives Jira administrators and answers 401 to others; it changes nothing.
    probe: probeTfs4Jira,
    register: registerTfs4JiraReadTools,
  },
  {
    id: 'portfolioroadmaps',
    name: 'Portfolio Roadmaps, Kanban & Timeline Structure for Jira',
    catalog: PORTFOLIO_ROADMAPS_CATALOG,
    pluginKeys: ['com.devsamurai.plugin.jira.route-map'],
    // GET /roadmap/is-show-leave-review-modal, which counts the instance's roadmaps; it changes nothing.
    probe: probePortfolioRoadmaps,
    register: registerPortfolioRoadmapsReadTools,
  },
  {
    id: 'easyagileroadmaps',
    name: 'Easy Agile Roadmaps for Jira',
    catalog: EASY_AGILE_ROADMAPS_CATALOG,
    pluginKeys: ['com.arijea.easy-agile-roadmaps'],
    // GET /config, the start and due date fields the app uses, which it gives any signed-in user; it changes nothing.
    probe: probeEasyAgileRoadmaps,
    register: registerEasyAgileRoadmapsReadTools,
  },
  {
    id: 'planyway',
    name: 'Planyway',
    catalog: PLANYWAY_CATALOG,
    pluginKeys: ['com.planyway'],
    // GET /jql-filters, the caller's own and shared Jira filters, which the app reads from Jira; it changes nothing.
    probe: probePlanyway,
    register: registerPlanywayReadTools,
  },
  {
    id: 'exporter',
    name: 'Exporter for Jira (Export issues to Excel & CSV)',
    catalog: EXPORTER_CATALOG,
    pluginKeys: ['com.deiser.jira.exporter'],
    // GET /license/isLicense, whether the app's licence is valid, for any signed-in user; it changes nothing.
    probe: probeExporter,
    register: registerExporterReadTools,
  },
  {
    id: 'versionshierarchy',
    name: 'Versions Hierarchy: Cross-Project Release Tree for Jira',
    catalog: VERSIONS_HIERARCHY_CATALOG,
    pluginKeys: ['net.brokenbuild.subversions'],
    // GET /license, whether the app's licence is valid, for anyone; it changes nothing.
    probe: probeVersionsHierarchy,
    register: registerVersionsHierarchyReadTools,
  },
];

export const JIRA_APPS_CATALOG = mergeToolCatalogs(...JIRA_APPS.map((app) => app.catalog));

/** The Jira apps whose tools to register: named in JIRA_APPS, or found on the instance when it is unset or `auto`. */
export function detectJiraApps(policy: ToolPolicy, options: AppDetectionOptions = {}): Promise<JiraApp[]> {
  return detectApps(JIRA_APPS, JIRA_APPS_ENV_VAR, policy, options);
}

/** Registers the tools of `apps`, and the gap tools, which know every app. */
export function registerJiraAppTools(tools: PolicyRegistrar, context: JiraToolContext, apps: JiraApp[]): void {
  registerApps(tools, context, apps);
  registerGapTools(tools, context, { known: JIRA_APPS, offered: apps.map((app) => app.id) });
}
