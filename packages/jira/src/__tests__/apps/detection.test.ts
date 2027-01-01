import { resolveToolPolicy } from '@mcp-dc/common';
import { CancelablePromise } from '../../jira-client/core/CancelablePromise.js';
import { request } from '../../jira-client/core/request.js';
import { detectJiraApps } from '../../apps/index.js';
import { JIRA_TOOL_CATALOG } from '../../tool-catalog.js';

jest.mock('../../jira-client/core/request.js', () => ({
  request: jest.fn(),
}));

const mockedRequest = request as jest.Mock;

const answer = (outcome: () => unknown) =>
  new CancelablePromise((resolve, reject) => {
    try {
      resolve(outcome());
    } catch (error) {
      reject(error);
    }
  });

const apiError = (status: number, statusText: string) => Object.assign(new Error(statusText), { status, statusText });

const XRAY_PROBE = '/raven/1.0/api/settings/teststatuses';
const SCRIPTRUNNER_PROBE = '/scriptrunner-jira/latest/jqlfunctions/docs';
const DRAWIO_PROBE = '/drawio/1.0/library/list';
const ZEPHYR_PROBE = '/atm/1.0/healthcheck';
const BIGPICTURE_PROBE = '/softwareplant-bigpicture/1.0/system/auth';
const TEMPO_PROBE = '/tempo-timesheets/4/period/current';
const JMWE_PROBE = '/jmwe/1/status/picker';
const STRUCTURE_PROBE = '/structure/2.0/structure';
const TIMESHEET_TRACKING_PROBE = '/reportrest/1.0/reportrestglobal/get-jira-settings';
const ZEPHYR_ESSENTIAL_PROBE = '/zapi/latest/util/testExecutionStatus';
const TEMPO_PLANNER_PROBE = '/tempo-planning/1/allocation';
const GIT_INTEGRATION_PROBE = '/gitplugin/1.0/repository';
const INBOX_PROBE = '/inbox/1.0/message/count/unread';
const ASSETS_PROBE = '/assets/1.0/objectschema/list';
const REFINED_PROBE = '/refinedtheme-jsd/1.0/site';
const TIME_TO_SLA_PROBE = '/tts-api/1.0/sla/timeToSla/{issueKey}';
const ROADMAPS_PROBE = '/teams-api/1.0/heartbeat';
const STAGIL_PROBE = '/stj/1.0/tableNavigator';
const RICH_FILTERS_PROBE = '/qoti-rich-filters/1.0/rich-filters/license-status';
const GANTT_PROBE = '/structure-gantt/public/1.0/gantt/';
const JETI_PROBE = '/jeti/1.0/validate/jql';
const WBS_GANTT_PROBE = '/wbsgantt/1.0/status';
const BIGTEMPLATE_PROBE = '/softwareplant-bigtemplate/1.0/system/auth';
const BIGGANTT_PROBE = '/softwareplant-biggantt/1.0/system/auth';
const JSD_EXTENSION_PROBE = '/sp4jsd/1.0/jsdextender/jsdextenerlinks/sharepermission';
const JWT_PROBE = '/decadis-jwt/1.0/timezone';
const SMART_CHECKLIST_PROBE = '/railsware/1.0/features';
const ISSUE_TEMPLATES_PROBE = '/it/1.0/template/category/all';
const CMJ_PROBE = '/configuration-manager/api/1.7/snapshots';
const EXALATE_PROBE = '/issuehub/4.0/isauthenticated';
const PLANNING_POKER_PROBE = '/agile.estimation.3.0_private/1.0/game/last';
const AIO_TESTS_PROBE = '/aio-tcms/1.0/user/keep-alive';
const TEAMRHYTHM_PROBE = '/eausm/1.0/user/properties';
const THE_SCHEDULER_PROBE = '/thescheduler/1.0/users/user-timezone';
const RESOURCE_PLANNING_PROBE = '/tbps/1.0/site/dateformat';
const BACKBONE_PROBE = '/plugins/servlet/backbone-issue-sync/api/1/backboneInfo';
const CALENDAR_FOR_JIRA_PROBE = '/doitbetter-calendar/1.0/timeZone/regions';
const OBOARD_PROBE = '/oboard/1.0/getPluginInfo';
const ELEMENTS_CONNECT_PROBE = '/elements-connect/3.0/nFeed/field/input/configuration';
const DEFAULT_VALUES_PROBE = '/default/1.0/values/list';
const DYNAMIC_FORMS_PROBE = '/dfcfg/1.0/global-configuration';
const COPY_SYNC_PROBE = '/exocet/1.0/exocet/admin/models/labels';
const RISK_REGISTER_PROBE = '/projectbalm/riskregister/1.0/models';
const TIMETRACKER_PROBE = '/jttp-rest/latest/worklog-category/getEnabledCategories';
const REPORTS_TIMESHEETS_PROBE = '/aio-jr/1.0/public/ping';
const CAPTURE_PROBE = '/bonfire/1.0/plugin/details';
const EVENT_CALENDAR_PROBE = '/secure/EventTypesGetAction.jspa';
const QMETRY_PROBE = '/qtm4j/ui/latest/projects';
const EASY_TEMPLATES_PROBE = '/et/api/1.0/platform/context';
const SIL_ENGINE_PROBE = '/keplerrominfo/commons/latest/common/issuetype/expand';
const RTM_PROBE = '/rtm/1.0/testkey/mcp-dc-probe';
const CANNED_RESPONSES_PROBE = '/comment-templates/1.0/license';
const ESU_PROBE = '/aptis/plugins/epicSumUp/1.0/licenseValidator';
const STORY_MAP_PROBE = '/plugins/servlet/smb/app';
const EASE_REQUIREMENTS_PROBE = '/com.easesolutions.jira.plugins.requirements/1.0/version';
const AGILE_POKER_PROBE = '/pokerng/1.0/global-settings';
const POWER_SCRIPTS_PROBE = '/keplerrominfo/jjupin/latest/wfoperations/movelast';
const SLACK_PROBE = '/slack/1.0/info';
const JEMH_PROBE = '/jemh/1.0/api/auditing/search';
const RELEASE_NOTES_PROBE = '/arn/1.0/calendar/formatDate';
const PROJECT_CONFIGURATOR_PROBE = '/projectconfigurator/1.0/history-log/total/1';
const CAPACITY_TRACKER_PROBE = '/capacity-tracker/1.0/license/status';
const QALITY_PROBE = '/com.soldevelo.apps.test_management_premium/1.0/attachments/config';
const ASSETIT_PROBE = '/ast/1.0/permissions/user';
const TFS4JIRA_PROBE = '/com.spartez.jira.plugins.bork/1.0/sync/configuration';
const PORTFOLIO_ROADMAPS_PROBE = '/routemap/1.0/roadmap/is-show-leave-review-modal';
const EASY_AGILE_ROADMAPS_PROBE = '/ear/1.0/config';
const PLANYWAY_PROBE = '/planyway/1/jql-filters';
const EXPORTER_PROBE = '/exporter/1.0/license/isLicense';
const VERSIONS_HIERARCHY_PROBE = '/net.brokenbuild.versions-hierarchy/1.0/license';
const NOT_FOUND = () => { throw apiError(404, 'Not Found'); };

/** Answer each app's check by its URL. */
function answerProbes(outcomes: Record<string, () => unknown>) {
  mockedRequest.mockImplementation((_config: unknown, options: { url: string }) => answer(outcomes[options.url]));
}

const probedUrls = () => mockedRequest.mock.calls.map((call) => (call[1] as { url: string }).url).sort();

const policy = (env: Record<string, string> = {}) => resolveToolPolicy(JIRA_TOOL_CATALOG, env, () => undefined);

async function detect(env: Record<string, string>, timeoutMs = 50) {
  const warnings: string[] = [];
  const apps = await detectJiraApps(policy(env), { env, warn: (message) => warnings.push(message), timeoutMs });
  return { ids: apps.map((app) => app.id), warnings };
}

describe('detectJiraApps', () => {
  beforeEach(() => jest.resetAllMocks());

  it('asks each app for something cheap when JIRA_APPS is unset, and offers the apps that answer', async () => {
    answerProbes({ [XRAY_PROBE]: () => [{ name: 'PASS' }], [SCRIPTRUNNER_PROBE]: () => ({}), [DRAWIO_PROBE]: () => [], [ZEPHYR_PROBE]: () => undefined, [BIGPICTURE_PROBE]: () => ({ authentication: 'bp-token' }), [TEMPO_PROBE]: () => ({}), [JMWE_PROBE]: () => [], [STRUCTURE_PROBE]: () => ({ structures: [], haveMore: false }), [TIMESHEET_TRACKING_PROBE]: () => ({ hoursPerDay: '8' }), [ZEPHYR_ESSENTIAL_PROBE]: () => [], [TEMPO_PLANNER_PROBE]: () => [], [GIT_INTEGRATION_PROBE]: () => ({ items: [], total: 0 }), [INBOX_PROBE]: () => ({ count: 0 }), [ASSETS_PROBE]: () => ({ objectschemas: [] }), [REFINED_PROBE]: () => [], [TIME_TO_SLA_PROBE]: () => ({ success: false, message: 'Issue not exists: TTS-0' }), [ROADMAPS_PROBE]: () => undefined, [STAGIL_PROBE]: () => [], [RICH_FILTERS_PROBE]: () => ({ valid: true }), [GANTT_PROBE]: () => [], [JETI_PROBE]: () => 'true', [WBS_GANTT_PROBE]: () => [{ value: '1', label: 'Open' }], [BIGTEMPLATE_PROBE]: () => ({ authentication: 'bt-token' }), [BIGGANTT_PROBE]: () => ({ authentication: 'bg-token' }), [JSD_EXTENSION_PROBE]: () => true, [JWT_PROBE]: () => ({ value: 'SERVER_LOCAL', description: 'Server timezone' }), [SMART_CHECKLIST_PROBE]: () => ({ multipleChecklists: true }), [ISSUE_TEMPLATES_PROBE]: () => [{ name: 'Onboarding' }], [CMJ_PROBE]: () => ({ snapshotsMetadata: [] }), [EXALATE_PROBE]: () => undefined, [PLANNING_POKER_PROBE]: () => null, [AIO_TESTS_PROBE]: () => '', [TEAMRHYTHM_PROBE]: () => [], [THE_SCHEDULER_PROBE]: () => ({ formattedTimeZone: '(GMT+01:00) Warsaw', timeZoneId: 'Europe/Warsaw' }), [RESOURCE_PLANNING_PROBE]: () => ({ key: 'jira.date.picker.java.format', value: 'd/MMM/yy' }), [BACKBONE_PROBE]: () => ({ name: 'Backbone Work Sync', version: '5.23.3' }), [CALENDAR_FOR_JIRA_PROBE]: () => [{ value: 'Europe', label: 'Europe' }], [OBOARD_PROBE]: () => ({ version: '10.0.13' }), [ELEMENTS_CONNECT_PROBE]: () => [], [DEFAULT_VALUES_PROBE]: () => { throw apiError(405, 'Method Not Allowed'); }, [DYNAMIC_FORMS_PROBE]: () => ({ useStatistics: false, useTabsRequired: false, useMapperManualSave: false }), [COPY_SYNC_PROBE]: () => [], [RISK_REGISTER_PROBE]: () => [{ id: 1, name: 'Default', context: { singleton: {} }, health: 'HEALTHY' }], [TIMETRACKER_PROBE]: () => [{ categoryId: 1, categoryName: 'Billable', isEnabled: true }], [REPORTS_TIMESHEETS_PROBE]: () => 'UP', [CAPTURE_PROBE]: () => ({ version: '11.0.0', buildNumber: '1100245' }), [EVENT_CALENDAR_PROBE]: () => '{"status":true,"data":[]}', [QMETRY_PROBE]: () => ({ startAt: 0, maxResults: 1, total: 0, data: [] }), [EASY_TEMPLATES_PROBE]: () => ({ isJiraSoftwareInstalled: true }), [SIL_ENGINE_PROBE]: () => [], [RTM_PROBE]: () => true, [CANNED_RESPONSES_PROBE]: () => ({ valid: true }), [ESU_PROBE]: () => ({ hasValidLicense: true }), [STORY_MAP_PROBE]: () => ({ appVersion: '8.0.19-j12' }), [EASE_REQUIREMENTS_PROBE]: () => ({ version: '5.6.1-1950-jira11' }), [AGILE_POKER_PROBE]: () => ({ transport: 'long-polling' }), [POWER_SCRIPTS_PROBE]: () => { throw apiError(405, 'Method Not Allowed'); }, [SLACK_PROBE]: () => ({ name: 'Slack for Jira Data Center', version: '5.0.4' }), [JEMH_PROBE]: () => { throw apiError(405, 'Method Not Allowed'); }, [RELEASE_NOTES_PROBE]: () => { throw apiError(405, 'Method Not Allowed'); }, [PROJECT_CONFIGURATOR_PROBE]: () => '3.0', [CAPACITY_TRACKER_PROBE]: () => ({ valid: true }), [QALITY_PROBE]: () => true, [ASSETIT_PROBE]: () => ({ isAdmin: false }), [TFS4JIRA_PROBE]: () => { throw apiError(401, 'Unauthorized'); }, [PORTFOLIO_ROADMAPS_PROBE]: () => ({ isShow: false }), [EASY_AGILE_ROADMAPS_PROBE]: () => ({ startDateFieldId: null, dueDateFieldId: 'duedate' }), [PLANYWAY_PROBE]: () => [], [EXPORTER_PROBE]: () => true, [VERSIONS_HIERARCHY_PROBE]: () => ({ active: true }) });

    expect(await detect({})).toEqual({ ids: ['xray', 'scriptrunner', 'drawio', 'zephyr', 'bigpicture', 'tempo', 'jmwe', 'structure', 'timesheettracking', 'zephyressential', 'tempoplanner', 'gitintegration', 'inbox', 'assets', 'refined', 'timetosla', 'roadmaps', 'stagil', 'richfilters', 'gantt', 'jeti', 'wbsgantt', 'bigtemplate', 'biggantt', 'jsdextension', 'jwt', 'smartchecklist', 'issuetemplates', 'cmj', 'exalate', 'planningpoker', 'aiotests', 'teamrhythm', 'thescheduler', 'resourceplanning', 'backbone', 'calendarforjira', 'oboard', 'elementsconnect', 'defaultvalues', 'dynamicforms', 'elementscopysync', 'riskregister', 'timetracker', 'reportstimesheets', 'capture', 'eventcalendar', 'qmetry', 'easytemplates', 'silengine', 'rtm', 'cannedresponses', 'esu', 'storymap', 'easerequirements', 'agilepoker', 'powerscripts', 'slack', 'jemh', 'releasenotes', 'projectconfigurator', 'capacitytracker', 'qality', 'assetit', 'tfs4jira', 'portfolioroadmaps', 'easyagileroadmaps', 'planyway', 'exporter', 'versionshierarchy'], warnings: [] });
    expect(probedUrls()).toEqual([XRAY_PROBE, SCRIPTRUNNER_PROBE, DRAWIO_PROBE, ZEPHYR_PROBE, BIGPICTURE_PROBE, TEMPO_PROBE, JMWE_PROBE, STRUCTURE_PROBE, TIMESHEET_TRACKING_PROBE, ZEPHYR_ESSENTIAL_PROBE, TEMPO_PLANNER_PROBE, GIT_INTEGRATION_PROBE, INBOX_PROBE, ASSETS_PROBE, REFINED_PROBE, TIME_TO_SLA_PROBE, ROADMAPS_PROBE, STAGIL_PROBE, RICH_FILTERS_PROBE, GANTT_PROBE, JETI_PROBE, WBS_GANTT_PROBE, BIGTEMPLATE_PROBE, BIGGANTT_PROBE, JSD_EXTENSION_PROBE, JWT_PROBE, SMART_CHECKLIST_PROBE, ISSUE_TEMPLATES_PROBE, CMJ_PROBE, EXALATE_PROBE, PLANNING_POKER_PROBE, AIO_TESTS_PROBE, TEAMRHYTHM_PROBE, THE_SCHEDULER_PROBE, RESOURCE_PLANNING_PROBE, BACKBONE_PROBE, CALENDAR_FOR_JIRA_PROBE, OBOARD_PROBE, ELEMENTS_CONNECT_PROBE, DEFAULT_VALUES_PROBE, DYNAMIC_FORMS_PROBE, COPY_SYNC_PROBE, RISK_REGISTER_PROBE, TIMETRACKER_PROBE, REPORTS_TIMESHEETS_PROBE, CAPTURE_PROBE, EVENT_CALENDAR_PROBE, QMETRY_PROBE, EASY_TEMPLATES_PROBE, SIL_ENGINE_PROBE, RTM_PROBE, CANNED_RESPONSES_PROBE, ESU_PROBE, STORY_MAP_PROBE, EASE_REQUIREMENTS_PROBE, AGILE_POKER_PROBE, POWER_SCRIPTS_PROBE, SLACK_PROBE, JEMH_PROBE, RELEASE_NOTES_PROBE, PROJECT_CONFIGURATOR_PROBE, CAPACITY_TRACKER_PROBE, QALITY_PROBE, ASSETIT_PROBE, TFS4JIRA_PROBE, PORTFOLIO_ROADMAPS_PROBE, EASY_AGILE_ROADMAPS_PROBE, PLANYWAY_PROBE, EXPORTER_PROBE, VERSIONS_HIERARCHY_PROBE].sort());
    expect(mockedRequest.mock.calls.find((call) => call[1].url === TEMPO_PLANNER_PROBE)?.[1].query).toEqual({ startDate: '1970-01-01', endDate: '1970-01-01' });
    expect(mockedRequest.mock.calls.every((call) => call[1].method === 'GET')).toBe(true);
  });

  it('offers only the apps that are installed', async () => {
    answerProbes({ [XRAY_PROBE]: NOT_FOUND, [SCRIPTRUNNER_PROBE]: () => ({}), [DRAWIO_PROBE]: NOT_FOUND, [ZEPHYR_PROBE]: NOT_FOUND, [BIGPICTURE_PROBE]: NOT_FOUND, [TEMPO_PROBE]: NOT_FOUND, [JMWE_PROBE]: NOT_FOUND, [STRUCTURE_PROBE]: NOT_FOUND, [TIMESHEET_TRACKING_PROBE]: NOT_FOUND, [ZEPHYR_ESSENTIAL_PROBE]: NOT_FOUND, [TEMPO_PLANNER_PROBE]: NOT_FOUND, [GIT_INTEGRATION_PROBE]: NOT_FOUND, [INBOX_PROBE]: NOT_FOUND, [ASSETS_PROBE]: NOT_FOUND, [REFINED_PROBE]: NOT_FOUND, [TIME_TO_SLA_PROBE]: NOT_FOUND, [ROADMAPS_PROBE]: NOT_FOUND, [STAGIL_PROBE]: NOT_FOUND, [RICH_FILTERS_PROBE]: NOT_FOUND, [GANTT_PROBE]: NOT_FOUND, [JETI_PROBE]: NOT_FOUND, [WBS_GANTT_PROBE]: NOT_FOUND, [BIGTEMPLATE_PROBE]: NOT_FOUND, [BIGGANTT_PROBE]: NOT_FOUND, [JSD_EXTENSION_PROBE]: NOT_FOUND, [JWT_PROBE]: NOT_FOUND, [SMART_CHECKLIST_PROBE]: NOT_FOUND, [ISSUE_TEMPLATES_PROBE]: NOT_FOUND, [CMJ_PROBE]: NOT_FOUND, [EXALATE_PROBE]: NOT_FOUND, [PLANNING_POKER_PROBE]: NOT_FOUND, [AIO_TESTS_PROBE]: NOT_FOUND, [TEAMRHYTHM_PROBE]: NOT_FOUND, [THE_SCHEDULER_PROBE]: NOT_FOUND, [RESOURCE_PLANNING_PROBE]: NOT_FOUND, [BACKBONE_PROBE]: NOT_FOUND, [CALENDAR_FOR_JIRA_PROBE]: NOT_FOUND, [OBOARD_PROBE]: NOT_FOUND, [ELEMENTS_CONNECT_PROBE]: NOT_FOUND, [DEFAULT_VALUES_PROBE]: NOT_FOUND, [DYNAMIC_FORMS_PROBE]: NOT_FOUND, [COPY_SYNC_PROBE]: NOT_FOUND, [RISK_REGISTER_PROBE]: NOT_FOUND, [TIMETRACKER_PROBE]: NOT_FOUND, [REPORTS_TIMESHEETS_PROBE]: NOT_FOUND, [CAPTURE_PROBE]: NOT_FOUND, [EVENT_CALENDAR_PROBE]: NOT_FOUND, [QMETRY_PROBE]: NOT_FOUND, [EASY_TEMPLATES_PROBE]: NOT_FOUND, [SIL_ENGINE_PROBE]: NOT_FOUND, [RTM_PROBE]: NOT_FOUND, [CANNED_RESPONSES_PROBE]: NOT_FOUND, [ESU_PROBE]: NOT_FOUND, [STORY_MAP_PROBE]: NOT_FOUND, [EASE_REQUIREMENTS_PROBE]: NOT_FOUND, [AGILE_POKER_PROBE]: NOT_FOUND, [POWER_SCRIPTS_PROBE]: NOT_FOUND, [SLACK_PROBE]: NOT_FOUND, [JEMH_PROBE]: NOT_FOUND, [RELEASE_NOTES_PROBE]: NOT_FOUND, [PROJECT_CONFIGURATOR_PROBE]: NOT_FOUND, [CAPACITY_TRACKER_PROBE]: NOT_FOUND, [QALITY_PROBE]: NOT_FOUND, [ASSETIT_PROBE]: NOT_FOUND, [TFS4JIRA_PROBE]: NOT_FOUND, [PORTFOLIO_ROADMAPS_PROBE]: NOT_FOUND, [EASY_AGILE_ROADMAPS_PROBE]: NOT_FOUND, [PLANYWAY_PROBE]: NOT_FOUND, [EXPORTER_PROBE]: NOT_FOUND, [VERSIONS_HIERARCHY_PROBE]: NOT_FOUND });

    expect(await detect({})).toEqual({ ids: ['scriptrunner'], warnings: [] });
  });

  it('leaves the apps out quietly when the instance answers 404', async () => {
    mockedRequest.mockReturnValue(answer(() => { throw apiError(404, 'Not Found'); }));

    expect(await detect({ JIRA_APPS: 'auto' })).toEqual({ ids: [], warnings: [] });
  });

  it('leaves an app out with a warning when its check fails another way', async () => {
    answerProbes({ [XRAY_PROBE]: () => { throw apiError(500, 'Server Error'); }, [SCRIPTRUNNER_PROBE]: NOT_FOUND, [DRAWIO_PROBE]: NOT_FOUND, [ZEPHYR_PROBE]: NOT_FOUND, [BIGPICTURE_PROBE]: NOT_FOUND, [TEMPO_PROBE]: NOT_FOUND, [JMWE_PROBE]: NOT_FOUND, [STRUCTURE_PROBE]: NOT_FOUND, [TIMESHEET_TRACKING_PROBE]: NOT_FOUND, [ZEPHYR_ESSENTIAL_PROBE]: NOT_FOUND, [TEMPO_PLANNER_PROBE]: NOT_FOUND, [GIT_INTEGRATION_PROBE]: NOT_FOUND, [INBOX_PROBE]: NOT_FOUND, [ASSETS_PROBE]: NOT_FOUND, [REFINED_PROBE]: NOT_FOUND, [TIME_TO_SLA_PROBE]: NOT_FOUND, [ROADMAPS_PROBE]: NOT_FOUND, [STAGIL_PROBE]: NOT_FOUND, [RICH_FILTERS_PROBE]: NOT_FOUND, [GANTT_PROBE]: NOT_FOUND, [JETI_PROBE]: NOT_FOUND, [WBS_GANTT_PROBE]: NOT_FOUND, [BIGTEMPLATE_PROBE]: NOT_FOUND, [BIGGANTT_PROBE]: NOT_FOUND, [JSD_EXTENSION_PROBE]: NOT_FOUND, [JWT_PROBE]: NOT_FOUND, [SMART_CHECKLIST_PROBE]: NOT_FOUND, [ISSUE_TEMPLATES_PROBE]: NOT_FOUND, [CMJ_PROBE]: NOT_FOUND, [EXALATE_PROBE]: NOT_FOUND, [PLANNING_POKER_PROBE]: NOT_FOUND, [AIO_TESTS_PROBE]: NOT_FOUND, [TEAMRHYTHM_PROBE]: NOT_FOUND, [THE_SCHEDULER_PROBE]: NOT_FOUND, [RESOURCE_PLANNING_PROBE]: NOT_FOUND, [BACKBONE_PROBE]: NOT_FOUND, [CALENDAR_FOR_JIRA_PROBE]: NOT_FOUND, [OBOARD_PROBE]: NOT_FOUND, [ELEMENTS_CONNECT_PROBE]: NOT_FOUND, [DEFAULT_VALUES_PROBE]: NOT_FOUND, [DYNAMIC_FORMS_PROBE]: NOT_FOUND, [COPY_SYNC_PROBE]: NOT_FOUND, [RISK_REGISTER_PROBE]: NOT_FOUND, [TIMETRACKER_PROBE]: NOT_FOUND, [REPORTS_TIMESHEETS_PROBE]: NOT_FOUND, [CAPTURE_PROBE]: NOT_FOUND, [EVENT_CALENDAR_PROBE]: NOT_FOUND, [QMETRY_PROBE]: NOT_FOUND, [EASY_TEMPLATES_PROBE]: NOT_FOUND, [SIL_ENGINE_PROBE]: NOT_FOUND, [RTM_PROBE]: NOT_FOUND, [CANNED_RESPONSES_PROBE]: NOT_FOUND, [ESU_PROBE]: NOT_FOUND, [STORY_MAP_PROBE]: NOT_FOUND, [EASE_REQUIREMENTS_PROBE]: NOT_FOUND, [AGILE_POKER_PROBE]: NOT_FOUND, [POWER_SCRIPTS_PROBE]: NOT_FOUND, [SLACK_PROBE]: NOT_FOUND, [JEMH_PROBE]: NOT_FOUND, [RELEASE_NOTES_PROBE]: NOT_FOUND, [PROJECT_CONFIGURATOR_PROBE]: NOT_FOUND, [CAPACITY_TRACKER_PROBE]: NOT_FOUND, [QALITY_PROBE]: NOT_FOUND, [ASSETIT_PROBE]: NOT_FOUND, [TFS4JIRA_PROBE]: NOT_FOUND, [PORTFOLIO_ROADMAPS_PROBE]: NOT_FOUND, [EASY_AGILE_ROADMAPS_PROBE]: NOT_FOUND, [PLANYWAY_PROBE]: NOT_FOUND, [EXPORTER_PROBE]: NOT_FOUND, [VERSIONS_HIERARCHY_PROBE]: NOT_FOUND });

    const { ids, warnings } = await detect({});

    expect(ids).toEqual([]);
    expect(warnings).toEqual([expect.stringContaining('Could not check whether Xray is installed (500 Server Error)')]);
    expect(warnings[0]).toContain('Set JIRA_APPS=xray');
  });

  it('gives up on an instance that doesn\'t answer in time', async () => {
    mockedRequest.mockReturnValue(new CancelablePromise(() => undefined));

    const { ids, warnings } = await detect({}, 20);

    expect(ids).toEqual([]);
    expect(warnings[0]).toContain('no answer within 20 ms');
  });

  it('offers named apps without checking, and warns about unknown names', async () => {
    expect(await detect({ JIRA_APPS: 'xray, ScriptRunner, not-an-app' })).toEqual({
      ids: ['xray', 'scriptrunner'],
      warnings: [expect.stringContaining('Ignoring unknown app "not-an-app"')],
    });
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('offers no apps with JIRA_APPS=off', async () => {
    expect((await detect({ JIRA_APPS: 'off' })).ids).toEqual([]);
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it('skips the check when the policy could not offer any app tool', async () => {
    expect((await detect({ ENABLED_TOOLS: 'jira_getIssue' })).ids).toEqual([]);
    expect((await detect({ TOOL_GATEWAY: 'off' })).ids).toEqual([]);
    expect(mockedRequest).not.toHaveBeenCalled();
  });
});
