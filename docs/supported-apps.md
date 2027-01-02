# Supported Jira and Confluence apps: Xray, ScriptRunner, Tempo, Structure and more

Marketplace apps add their own REST APIs. The Jira server, `mcp-jira-dc`, and the Confluence server,
`mcp-confluence-dc`, have tools for the apps below. The Bitbucket server doesn't support any apps yet.

| App | Server | Versions | Status |
|---|---|---|---|
| [Xray](#xray), test management | Jira | 8 | Beta |
| [ScriptRunner](#scriptrunner), scripting and automation | Jira | 9 and 10 | Stable on 10, beta on 9 |
| [Jira Service Management](#jira-service-management) | Jira | 11.3 | Stable; request tools beta |
| [draw.io](#drawio-for-confluence), diagrams | Confluence | 16 | Beta, read-only |
| [draw.io](#drawio-for-jira), diagrams | Jira | 11 | Beta, read-only |
| [Gliffy](#gliffy), diagrams | Confluence | 13 | Beta, read-only |
| [Zephyr](#zephyr), test management | Jira | 12 | Stable |
| [BigPicture](#bigpicture), portfolio and project management | Jira | 8 | Stable |
| [Tempo Timesheets](#tempo-timesheets), time tracking | Jira | 20 | Beta |
| [JMWE](#jmwe), workflow extensions | Jira | 10 | Stable |
| [Structure](#structure), hierarchies and portfolio planning | Jira | 9 | Beta |
| [Timesheet Tracking](#timesheet-tracking), planned work and timers | Jira | 9 | Beta, read-only |
| [Zephyr Essential](#zephyr-essential), test management (formerly Zephyr Squad) | Jira | 11 | Beta |
| [Tempo Capacity Planner](#tempo-capacity-planner), resource planning | Jira | 20 | Beta |
| [Git Integration for Jira](#git-integration-for-jira), commits, branches and pull requests | Jira | 6 | Beta, read-only |
| [Inbox for Jira](#inbox-for-jira), in-app notifications and reminders | Jira | 6 | Stable |
| [Assets](#assets), the JSM CMDB (formerly Insight) | Jira | 21, with JSM 11.3 | Stable |
| [Refined for Jira Service Management](#refined-for-jira-service-management), portal sites and categories | Jira | 4 | Stable, read-only |
| [Time to SLA](#time-to-sla), SLAs and business calendars | Jira | 12 | Stable, read-only |
| [Advanced Roadmaps](#advanced-roadmaps), teams and plans (bundled with Jira Software) | Jira | 11.3 | Stable, read-only |
| [STAGIL Tables and Checklists](#stagil-tables-and-checklists), tables and checklists on issues | Jira | 4 | Stable |
| [Rich Filters for Jira Dashboards](#rich-filters-for-jira-dashboards), dashboard gadgets | Jira | 4 | Stable, read-only |
| [Gantt Charts for Structure](#gantt-charts-for-structure), schedules, baselines and critical path | Jira | 5 | Beta, read-only |
| [Email This Issue](#email-this-issue), customer email on issues | Jira | 10 | Beta, read-only |
| [WBS Gantt-Chart for Jira](#wbs-gantt-chart-for-jira), work breakdown and schedules | Jira | 9 | Beta, read-only |
| [BigTemplate](#bigtemplate), BigPicture's export templates | Jira | 8 | Beta, read-only |
| [BigGantt](#biggantt), BigPicture's Gantt module | Jira | 8 | Beta, read-only |
| [Extension for Jira Service Management](#extension-for-jira-service-management), portal visibility and dynamic forms | Jira | 9 | Beta, read-only |
| [Jira Workflow Toolbox](#jira-workflow-toolbox), workflow functions and automation | Jira | 3 | Beta, read-only |
| [Smart Checklists for Jira](#smart-checklists-for-jira), checklists on issues | Jira | 7 | Beta, read-only |
| [Issue Templates for Jira](#issue-templates-for-jira), templates offered when creating issues | Jira | 8 | Beta, read-only |
| [Configuration Manager for Jira](#configuration-manager-for-jira), configuration snapshots and deployments | Jira | 9 | Beta, read-only |
| [Exalate](#exalate), issue sync with other trackers | Jira | 5 | Beta, read-only |
| [Planning Poker](#planning-poker), estimation games and votes | Jira | 4 | Beta, read-only |
| [AIO Tests](#aio-tests), test cases, cycles and runs | Jira | 4 | Beta, read-only |
| [Easy Agile TeamRhythm](#easy-agile-teamrhythm), retrospectives and story maps | Jira | 16 | Beta, read-only |
| [The Scheduler](#the-scheduler), recurring scheduled issues | Jira | 6 | Beta, read-only |
| [DevSamurai Resource Planning](#devsamurai-resource-planning), resource planning and Gantt charts | Jira | 10 | Beta, read-only |
| [Backbone Work Sync](#backbone-work-sync), issue sync between Jira projects | Jira | 5 | Beta, read-only |
| [Calendar for Jira](#calendar-for-jira), team calendars of issues and events | Jira | 4 | Beta, read-only |
| [OKR in Jira](#okr-in-jira), objectives, key results and check-ins | Jira | 10 | Beta, read-only |
| [Elements Connect](#elements-connect), fields from external data sources | Jira | 7 and 8 | Beta, read-only |
| [Default Values for 'Create Issue' screen](#default-values-for-create-issue-screen), create screen defaults | Jira | 7 | Beta, read-only |
| [Dynamic Forms for Jira](#dynamic-forms-for-jira), field and tab visibility rules | Jira | 8 | Beta, read-only |
| [Elements Copy & Sync](#elements-copy--sync), issue copy and sync between projects, Jira instances and Confluence | Jira | 4 and 5 | Beta, read-only |
| [Risk Register](#risk-register), risks scored by probability and impact | Jira | 9 | Beta, read-only |
| [Timetracker](#timetracker), worklog reports and attributes | Jira | 7 | Beta, read-only |
| [Reports and Timesheets for Jira](#reports-and-timesheets-for-jira), saved reports, teams and timesheet approvals | Jira | 8 | Beta, read-only |
| [Capture for Jira](#capture-for-jira), exploratory test sessions, their notes and raised issues | Jira | 11 | Beta, read-only |
| [Event Calendar for Jira](#event-calendar-for-jira), team and personal calendars of events | Jira | 1 | Beta, read-only |
| [QMetry Test Management for Jira](#qmetry-test-management-for-jira), test cases, cycles and their results | Jira | 4 | Beta, read-only |
| [Easy Templates for Jira](#easy-templates-for-jira), templates that create trees of issues | Jira | 3 | Beta, read-only |
| [SIL Engine](#sil-engine), the SIL scripting language behind Power Scripts | Jira | 8 | Beta, read-only |
| [Requirements & Test Management for Jira](#requirements--test-management-for-jira), requirements, test cases, plans and executions | Jira | 11 | Beta, read-only |
| [Canned Responses Pro Templates for Jira](#canned-responses-pro-templates-for-jira), reply templates for comments | Jira | 4 | Beta, read-only |
| [ESU - Progress Bars, Budget & Hierarchy Sum-Up](#esu---progress-bars-budget--hierarchy-sum-up), sums rolled up an issue hierarchy | Jira | 4 | Beta, read-only |
| [Agile User Story Map, Portfolio Roadmaps & Persona for Jira](#agile-user-story-map-portfolio-roadmaps--persona-for-jira), story map goals, personas, milestones and notes | Jira | 8 | Beta, read-only |
| [easeRequirements - Requirements Management for Jira](#easerequirements---requirements-management-for-jira), requirements trees, child requirements and baselines | Jira | 5 | Beta, read-only |
| [Agile Poker for Jira](#agile-poker-for-jira), estimation sessions, rounds and votes | Jira | 5 and 6 | Beta, read-only |
| [Power Scripts for Jira](#power-scripts-for-jira), where SIL scripts run: listeners, jobs, panels, Live Fields and workflows | Jira | 8 | Beta, read-only |
| [Slack for Jira Data Center](#slack-for-jira-data-center), Slack messages that mention issues and issues' own channels | Jira | 5 and 6 | Beta, read-only |
| [Enterprise Mail Handler for Jira (JEMH)](#enterprise-mail-handler-for-jira-jemh), mail turned into issues: status, profiles and each project's mail audit | Jira | 7 | Beta, read-only |
| [Automated Release Notes & Reports for Jira](#automated-release-notes--reports-for-jira), release note rules, templates and the log of their runs | Jira | 8 | Beta, read-only |
| [Project Configurator for Jira](#project-configurator-for-jira), the history of configuration exports and imports and their saved settings | Jira | 5 | Beta, read-only |
| [Capacity Tracker](#capacity-tracker), the work each person on a board has left against their time | Jira | 1 | Beta, read-only |
| [QAlity Plus - Test Management for Jira](#qality-plus---test-management-for-jira), test cycles, test case folders, test steps and executions | Jira | 3 | Beta, read-only |
| [IT Assets, License - Asset Management for Jira](#it-assets-license---asset-management-for-jira), hardware assets, software licences with their seats, and stock | Jira | 2 | Beta, read-only |
| [TFS4JIRA Azure DevOps integration](#tfs4jira-azure-devops-integration), the Azure DevOps and Team Foundation Server check-ins linked to issues | Jira | 13 | Beta, read-only |
| [Portfolio Roadmaps, Kanban & Timeline Structure for Jira](#portfolio-roadmaps-kanban--timeline-structure-for-jira), roadmaps with their lanes, timeline issues, milestones and releases | Jira | 2 | Beta, read-only |
| [Easy Agile Roadmaps for Jira](#easy-agile-roadmaps-for-jira), board roadmaps with their themes, markers and scheduled issues | Jira | 5 | Beta, read-only |
| [Planyway](#planyway) (Resource Capacity Planning, Advanced Roadmaps, Time Tracking), issues' planned dates and parts, milestones and timesheet approvals | Jira | 2 | Beta, read-only |
| [Exporter for Jira (Export issues to Excel & CSV)](#exporter-for-jira-export-issues-to-excel--csv), scheduled exports and the log of their runs | Jira | 5 | Beta, read-only |
| [Versions Hierarchy: Cross-Project Release Tree for Jira](#versions-hierarchy-cross-project-release-tree-for-jira), versions nested under versions and folders | Jira | 2 | Beta, read-only |
| [Comala Document Management](#comala-document-management), page workflows, approvals and read confirmations | Confluence | 10 | Beta, read-only |
| [ScriptRunner for Confluence](#scriptrunner-for-confluence), scripting and automation | Confluence | 10 | Beta, read-only |
| [Questions for Confluence](#questions-for-confluence), questions and answers | Confluence | 9 | Beta, read-only |
| [Scroll Content Manager](#scroll-content-manager), document versions, variants, translations and read requests | Confluence | 4 | Beta, read-only |
| [Viewtracker](#viewtracker), page and space analytics | Confluence | 11 | Beta, read-only |
| [Elements Spreadsheet](#elements-spreadsheet), spreadsheets on pages | Confluence | 5 | Beta, read-only |
| [Handy Macros for Confluence](#handy-macros-for-confluence), page statuses and Handy Status values | Confluence | 6 | Beta, read-only |
| [ConfiForms for Confluence](#confiforms-for-confluence), forms on pages and their entries | Confluence | 3 | Beta, read-only |
| [Open API Documentation for Confluence](#open-api-documentation-for-confluence), OpenAPI descriptions on pages | Confluence | 5 | Beta |
| [Easy Dropdown Menu](#easy-dropdown-menu), dropdown and status menus on pages and their option sets | Confluence | 8 | Beta, read-only |
| [Requirement Yogi for Confluence](#requirement-yogi-for-confluence), requirements on pages, their links, dependencies and baselines | Confluence | 4 | Beta, read-only |
| [Excel-like Tables for Confluence](#excel-like-tables-for-confluence), spreadsheet tables on pages | Confluence | 2 | Beta, read-only |
| [Comala Publishing](#comala-publishing), draft and public spaces, and what the next publish would change | Confluence | 5 | Beta, read-only |

- **Stable** means the tools were run against a live instance of that app version and worked, as the app's section records.
- **Beta** means the tools were built and checked as described below, but not yet run against a live instance. Please
  [open an issue](https://github.com/tekthar/atlassian-data-center-mcp/issues) if something doesn't work with your
  version, and say which version you have.

To find the installed apps that have no tools yet, a Jira administrator can ask an agent to run `jira_findAppGaps`: each
one comes with a link to an app support request, filled in with the app and Jira versions. When an agent meets a task
that a supported app's tools can't do, `jira_reportToolGap` drafts the request. Nothing is sent until you submit it;
see [Asking for missing tools](../packages/jira/README.md#asking-for-missing-tools).

This page records exactly which version each app's tools were built from and how they were checked, so you can compare
with the version on your instance. Your Jira administrator can see app versions under **Administration** > **Manage
apps**.

## Xray

Test management by Xpand IT, Marketplace key `com.xpandit.plugins.xray`. Added in 0.47.0.

| | |
|---|---|
| Built from | Xray **8.6.0-j11** for Data Center (Marketplace build 2008006002) |
| Checked against | Xray **8.6.1-j11** (Marketplace build 2008006013, released 2026-11-09), on 2026-11-15: the routes the tools call are unchanged. See [Checking newer builds](#checking-newer-builds) |
| Jira | Xray's Marketplace page lists the Jira versions each Xray release supports. This build's REST resources use Jakarta REST (`jakarta.ws.rs`) |
| REST APIs used | `/rest/raven/1.0` for tests, test executions, test plans and test sets; `/rest/raven/2.0` for test runs and test steps |
| Tools | 15, in the toolsets `xray_tests`, `xray_test_executions`, `xray_test_plans`, `xray_test_sets` and `xray_test_runs` |
| Detection | `GET /rest/raven/1.0/api/settings/teststatuses` at startup, unless `JIRA_APPS` names the apps to offer |
| Status | Beta: not yet run against a live Xray instance |

**How the tools were built.** We had no OpenAPI description of Xray's Data Center API, so every path, query parameter
and request body comes from the 8.6.0 app itself. Its `atlassian-plugin.xml` gave the two REST modules,
`javap` on its JAX-RS resource classes gave all 188 routes, and `javap` on its request classes gave the JSON bodies,
such as `{ "add": [...], "remove": [...] }` for adding tests and the test run update fields.

**How they were checked.**

- Unit tests check the exact URL, path, query and body each tool sends, and the input checks that stop a call before
  it is sent.
- Detection is tested for an installed app, a 404, another error, a timeout, and the `JIRA_APPS` settings.
- The bundled server was driven against a test HTTP server answering Xray's routes: detection found it, the tool
  search found the test run tools, and a `jira_runCode` script combined three Xray calls.

**Other 8.x versions** are expected to work: these tools use Xray's public v1 and v2 REST APIs, not its internal
ones. Only 8.6.0 was read, though, so earlier versions may lack an endpoint, and responses may differ in detail.

**Review (2026-11-16).** Each tool's request was checked again against the 8.6.1 routes, and the code behind the
add routes was read with `javap -c`:

- **Fixed:** the tools that add tests or test executions reported every key as added. Xray answers 200 even when it
  leaves keys out, such as ones that aren't tests or that it can't find, with a message about each in a list. The tools
  now return `requested`, `allAdded`, and `notAdded` with Xray's messages.
- **Added:** `xray_getTests` takes `filterId`, a saved Jira filter, which Xray's `/api/test` reads as `filter`.
- **Documented:** `/api/test` returns every matching test at once, with no paging and no cap, so the tool's
  description asks for a narrow selection. Adding a test set's key to a test execution adds the set's tests.

**Not covered yet.** Removing tests from executions, plans and sets (removing a test from an execution deletes its
results), test repository folders, preconditions, datasets, and importing automated test results. Two query options
aren't offered: `testDefinition` on a test set's tests, and `includeTestFields` on the test run search.

**To mark it Stable**, we need the tools run against a live Xray 8 instance, including detection with an ordinary
user's token, since it hasn't been confirmed that every user can read the test statuses detection asks for.

## ScriptRunner

Scripting and automation by Adaptavist, Marketplace key `com.onresolve.jira.groovy.groovyrunner`. Added in
0.48.0.

| | |
|---|---|
| Built from | ScriptRunner for Jira **9.46.0** for Data Center (Marketplace build 1011110, released 2026-10-20) |
| Checked against | ScriptRunner for Jira **10.20.0** (Marketplace build 1011210, released 2026-11-11), on 2026-11-15: the same routes, parameters and permission filters. See [Checking newer builds](#checking-newer-builds) |
| Jira | 10.0 to 10.7 with ScriptRunner 9.46, whose REST resources use `javax.ws.rs`, and 11.0 to 11.3 with ScriptRunner 10.20, which moved them to `jakarta.ws.rs`; as the two builds' Marketplace listings give |
| REST APIs used | `/rest/scriptrunner/latest` for the script editor, built-in scripts, the script console, scheduled jobs, REST endpoints and fragments; `/rest/scriptrunner-jira/latest` for listeners, scripted fields, workflow functions and JQL functions; `/rest/scriptrunner/behaviours/latest` for behaviours |
| Tools | 12 that read, in the toolsets `scriptrunner_script_editor`, `scriptrunner_builtin_scripts`, `scriptrunner_features` and `scriptrunner_behaviours`; 9 opt-in tools that run, validate, preview or save code or change behaviours, in `scriptrunner_console`, `scriptrunner_builtin_scripts`, `scriptrunner_script_editor` and `scriptrunner_behaviours` |
| Run against | ScriptRunner for Jira **10.20.0** on Jira Software Data Center **11.3.13**, on 2026-11-26, as a Jira administrator and as an ordinary user, each with a personal access token. See [Live run](#scriptrunner-live-run) |
| Detection | `GET /rest/scriptrunner-jira/latest/jqlfunctions/docs` at startup, which any signed-in user may read, unless `JIRA_APPS` names the apps to offer |
| Status | Stable on ScriptRunner 10: all 21 tools run against a live instance. Beta on 9, which hasn't been run |

**How the tools were built.** ScriptRunner publishes no OpenAPI description of these routes, so every path, query
parameter and body comes from the 9.46.0 app itself. Its `atlassian-plugin.xml` gave the REST modules, and `javap` on
their resource classes gave 69 routes under `/scriptrunner`, 43 under `/scriptrunner-jira` and 26 under
`/scriptrunner/behaviours`.

Scripted fields, scheduled jobs, REST endpoints and fragments declare only their base path. Their routes come from
ScriptRunner's shared base endpoints, which answer `GET <path>` with every configured item and `GET <path>/{id}` with
one. `javap` on those base classes gave the inherited routes.

`javap -c` on the endpoints gave the response shapes the tools rely on:

- the script editor sends a file's content as base64, which `scriptrunner_getScriptFile` decodes;
- it lists each script root's files as a map from path to file details;
- a built-in script is described by its `className`, `name`, `description`, `tags` and `helpUrl`;
- the parameters route calls ScriptRunner's own parameter builder, which returns the form and runs nothing;
- the script console takes `{ "script": ... }` or `{ "scriptPath": ... }`. It answers `{ output, snapshot }`, whose
  snapshot holds the run's log and time. A failed script answers 500 with the exception, its stack trace and the
  snapshot;
- a built-in script runs with its parameter values as a JSON object, the same keys the parameters route returns;
- the script editor saves a file from its base64-encoded content, sent as `application/octet-stream`. `POST` refuses
  to replace an existing file and `PUT` replaces it;
- a behaviour is saved whole, by `POST /admin/behaviour`, as the same object `GET /admin/behaviour/{id}` returns.
  That object has its `id`, `name`, `description`, `disabled`, `guideWorkflow`, the initialiser `init`, and
  `fields`, each with its rules and scripts. Without an `id`, the post creates a behaviour;
- a mapping is added with `{ behaviourId, type, projectIds, issueTypeIds }`, or `serviceDesk` and `requestTypes` for
  `SERVICEDESK`. It is removed by `DELETE /admin/mapping` with the behaviour `id`, `type`, and the mapping's `pid`
  and `issueTypeId`, or its `serviceDeskId` and `requestTypeId`.

**Who may use them.** Every route the read tools call but the JQL function docs is for Jira administrators, whatever
ScriptRunner's own settings say. `javap` on 10.23.0 (build 1011400) finds `@AdminOnly` on each of their resources,
apart from the built-in scripts', which `DefaultAdminOnlyResourceFilter` guards: it refuses anyone Jira's
`UserManager.isAdmin` doesn't find to be an administrator. ScriptRunner's permission settings only narrow that further,
through `CodeEditPermissionRequiredFilter`. The JQL function docs are open to every signed-in user. So
`PERMISSION_FILTER` hides every read tool but `scriptrunner_getJqlFunctions` from anyone it doesn't find to be a Jira
administrator (`ADMINISTER` or `SYSTEM_ADMIN`). With `PERMISSION_FILTER=off`, a user ScriptRunner doesn't allow gets a
403, and the tool says that ScriptRunner is for Jira administrators.

**Running and saving code, and changing behaviours.** `scriptrunner_runConsoleScript`,
`scriptrunner_runBuiltInScript` with `scriptrunner_validateBuiltInScript` and `scriptrunner_previewBuiltInScript`,
`scriptrunner_saveScriptFile` and the four behaviour tools
(`scriptrunner_saveBehaviour`, `scriptrunner_setBehaviourEnabled`, `scriptrunner_mapBehaviour` and
`scriptrunner_unmapBehaviour`) can change anything on the instance, or the screens of everyone who uses it. So each is
guarded in four ways:

- It is destructive.
- It is registered only when its own setting is `true`: `JIRA_SCRIPTRUNNER_CONSOLE_ENABLED`,
  `JIRA_SCRIPTRUNNER_BUILTIN_RUN_ENABLED` for running, validating and previewing a built-in script,
  `JIRA_SCRIPTRUNNER_FILE_SAVE_ENABLED`, or, for all four behaviour tools, `JIRA_SCRIPTRUNNER_BEHAVIOURS_EDIT_ENABLED`.
- It is listed only when `TOOLSETS` names its toolset.
- It is hidden from anyone `PERMISSION_FILTER` doesn't find to be a Jira administrator.

The tool search and `jira_runCode` never offer them. Saving creates a file unless you pass `overwrite: true`. A failed
console script returns its exception, the first 15 lines of the stack trace and its log, rather than the whole trace.

The behaviour tools also refuse three things before calling ScriptRunner:

- replacing a behaviour without its `fields`, because a behaviour saved without them loses its field rules;
- a mapping that names nothing to map to;
- removing a mapping without both of its ids, so one call never removes more than one mapping.

**How they were checked.**

- Unit tests check the exact URL, method, query and body each tool sends, the base64 decoding, the built-in script
  search, and the 403 and 404 messages.
- They also check that each tool that runs or saves code is registered only with its own setting. The catalog test
  checks that the tool search never offers them, even with `TOOLSETS=all`, and that `READ_ONLY_MODE` leaves them out.
- The bundled server was driven with `JIRA_SCRIPTRUNNER_CONSOLE_ENABLED`:
  - with the setting and `TOOLSETS` naming `scriptrunner_console`, `scriptrunner_runConsoleScript` was listed as
    destructive and ran one script;
  - with either one alone, it wasn't listed;
  - the tool search never offered it, `jira_runReadTool` and `jira_runWriteTool` didn't know it, and a `jira_runCode`
    script that called it was refused before anything reached ScriptRunner.
- The bundled server was driven with `JIRA_SCRIPTRUNNER_BEHAVIOURS_EDIT_ENABLED` and `scriptrunner_behaviours` in
  `TOOLSETS`. The four behaviour tools were listed as destructive, and switching a behaviour off sent one `POST` to its
  `disable` route. The tool search didn't offer them, and a `jira_runCode` script was refused. Without the setting,
  only `scriptrunner_getBehaviours` was listed.
- Detection is tested with both Xray and ScriptRunner installed, with only one of them, and with the `JIRA_APPS`
  settings.
- The bundled server was driven against a test HTTP server answering ScriptRunner's routes. Detection found
  ScriptRunner and quietly left out Xray, which answered 404. The tool search found all seven tools, and
  `jira_runReadTool` ran one of them. A `jira_runCode` script listed the script files and read one.
- Validating and previewing a built-in script are tested on their own routes, registered only with the run setting,
  and refused values come back as `valid: false` with ScriptRunner's errors by field.
- With the feature tools added, the tool search ranked the right tool first for "scheduled jobs", "scripted field",
  "rest endpoint", "workflow post function" and "web panel fragment". A `jira_runCode` script read the scheduled jobs.

**Review (2026-11-16).** Every route the tools call was checked against 10.20.0: the paths, query parameters and
permission filters match, the console's JSON body is ScriptRunner's `ScriptConfiguration` (`script`, `scriptPath`),
and running a built-in script answers when it's done, with no background task to poll. No bug turned up. One gap was
filled: `scriptrunner_validateBuiltInScript` and `scriptrunner_previewBuiltInScript` call the `validate` and
`preview` routes that ScriptRunner's own page uses before a run, so an agent can check the values and see what a bulk
fix would change first. They run the built-in script's own code, and nothing in the build shows that code never
changes anything, so they come with running a built-in script: the same setting, destructive, and never offered by the
tool search or `jira_runCode`.

<a id="scriptrunner-live-run"></a>**Live run (2026-11-26).** The bundled server was started over stdio against ScriptRunner 10.20.0, and every tool
was called the way an MCP client calls it. One of each feature was set up first (a listener, a scripted field, a
scheduled job, a REST endpoint, a web item fragment, a workflow post function and two behaviours), so the read tools
had real items to read:

- **Script editor.** A file was listed, read, created, refused when it already existed, and replaced with
  `overwrite: true`, with non-ASCII text intact.
- **Script console.** Inline Groovy and a script file ran and returned their output and log. A script that threw
  returned the exception, a short stack trace and the log. Right after a file is replaced, ScriptRunner may run its
  previous version for a few seconds, until it notices the change; this is ScriptRunner's own compile cache.
- **Built-in scripts.** They were listed and searched, and their parameters came back, including filters created for
  the run. Validation answered `valid: true` and `valid: false` with the errors by field. A preview of a bulk fix
  said which issues it would change, and a run on an empty filter changed none.
- **Features.** Listeners, scripted fields, scheduled jobs, REST endpoints, fragments and workflow functions were
  listed with their scripts, and read one at a time by id or workflow name. An unknown id or workflow is reported as
  not found.
- **Behaviours.** A behaviour was created, mapped to a project's issue types and to a service desk's request types,
  switched off and on, read back, changed and saved whole, and unmapped. Its initialiser script, state and mappings
  survived. A behaviour created with the initialiser shape in the tool's description kept its script.
- **Guards.** With every opt-in setting on and default `TOOLSETS`, the tool search offered only the read tools,
  `jira_runReadTool` and `jira_runWriteTool` didn't know the opt-in tools, and `jira_runCode` refused them, while
  a `jira_runCode` script combined three read tools.
- **An ordinary user.** Detection found ScriptRunner, the permission filter hid all 9 opt-in tools, the JQL function
  docs were read, and the admin-only reads gave the 403 message.

The run found these problems, all fixed:
[#70](https://github.com/tekthar/atlassian-data-center-mcp/issues/70), built-in scripts listed without a class
name, since 10.20 sends it as `class`;
[#71](https://github.com/tekthar/atlassian-data-center-mcp/issues/71), refused values reported as a failed call,
since 10.20 answers them with a 500;
[#72](https://github.com/tekthar/atlassian-data-center-mcp/issues/72), a behaviour read back couldn't be saved,
one behaviour's on/off state read wrong, and the initialiser's shape wasn't described;
[#73](https://github.com/tekthar/atlassian-data-center-mcp/issues/73), an unknown item id returned a success with
no data.

**Other 9.x and 10.x versions** are expected to work. 9.46.0 and 10.20.0 were read, and 10.20.0 was run, so an
earlier version may lack a route or answer differently.

**Left out on purpose:**

- **Deleting a behaviour.** Switching one off keeps it and its mappings, and can be undone.
- **ScriptRunner's resources.** These are database and other connections, and their settings can hold passwords.
- **Script search.** It lists the same files as the script editor.

The XML behaviours configuration (`/config`) isn't used: the JSON admin routes cover the same behaviours.

## draw.io for Confluence

Diagrams by Seibert (draw.io), Marketplace key `com.mxgraph.confluence.plugins.diagramly`. Added in 0.48.0.

| | |
|---|---|
| Built from | draw.io for Confluence **16.1.12** for Data Center (Marketplace build 16001001200) |
| Checked against | draw.io for Confluence **16.1.13** (Marketplace build 16001001300, released 2026-11-12), on 2026-11-15: the same 66 routes. See [Checking newer builds](#checking-newer-builds) |
| REST API used | `/rest/drawio/1.0`, and Confluence's own `/rest/api/content/{id}` for a page's storage format |
| Tools | 3, all read-only, in the toolset `drawio_diagrams` |
| Detection | `GET /rest/drawio/1.0/config` at startup, which the diagram editor reads for every user, unless `CONFLUENCE_APPS` names the apps to offer |
| Status | Beta: not yet run against a live draw.io instance |

**How the tools were built.**

- **Routes.** The Marketplace download is an OBR bundle. The plugin jar inside declares one REST module, `drawio`
  version 1.0, served with Atlassian's REST v2, so its resources are found by their annotations. `javap` on the
  Jakarta REST classes gave every route.
- **Responses.** `javap -c` gave the response shapes:
  - a diagram read (`GET /diagram/crud/{diagramName}/{owningPageId}`) returns the diagram's page, space, revisions,
    last change and its file as `xml`;
  - the search (`GET /diagramSearch`) returns the same objects without the file.
- **Macros.** The macro definitions in `atlassian-plugin.xml` gave the parameters of the `drawio`, `drawio-sketch`,
  `inc-drawio` and legacy `diagramly` macros. `drawio_listPageDiagrams` reads `diagramName`, `revision`, and, for an
  embedded diagram, `pageId`.

**Reading a diagram.** A draw.io file holds one model per page, either as XML or compressed: URI-encoded, deflated and
base64-encoded. `drawio_getDiagram` inflates compressed pages. By default it then summarizes each page as its shapes,
with their labels as plain text, their shape and their container, and its connections by the labels they join.
Labels attached to a connection are read too. A page lists at most 300 shapes and 300 connections and counts the rest.
`format: "xml"` returns each page's model instead.

Diagram files and page bodies are written by other people. So they are read with a one-pass tag scanner
(`xml-tags.ts` in the common package) rather than regular expressions, which take quadratic time on crafted input:
200,000 `<` characters took 35 seconds through the first version's label regex. A test feeds crafted files and pages to
both readers and checks they finish quickly. Attributes go into objects without a prototype, so an attribute named
`__proto__` stays data.

**How they were checked.**

- Unit tests check each tool's request, the page-macro scan with an embedded diagram, and the summary of a diagram
  with a container, a wrapped shape, a connection label and a loose connection. They also check a compressed page,
  made the way draw.io compresses it.
- Detection is tested for an installed app, a 404, another error, and the `CONFLUENCE_APPS` settings.
- The catalog test checks that the tools are reached through the tool search unless `TOOLSETS` names
  `drawio_diagrams`.
- The bundled Confluence server was driven against a test HTTP server answering draw.io's routes. Detection found
  draw.io, and no draw.io tool was listed directly. The tool search found all three. A `confluence_runCode` script
  listed a page's diagrams and read a compressed one: "API" connected to "Database" by "SQL".

**Creating and editing diagrams isn't offered.** draw.io's save routes require a PNG preview of the diagram along with
its XML. The preview is the image Confluence shows in PDF and Word exports, emails and some views, and the editor
renders it in the browser. Without one, the save fails: the preview writer throws "Not supported". This server can't
render a diagram to an image, so the [roadmap](#roadmap) lists the options.

Revision history is left out too: its route needs the diagram attachment's id and version, which the other routes don't
return together.

**Review (2026-11-17).** The requests were checked again against 16.1.13, and `javap -c` was run on the code behind
the diagram read:

- **Fixed: reading could write.** draw.io's editor reads diagrams through the same route. When it opens an earlier
  revision of a diagram whose last change is more than a week old, and the user may edit it, draw.io first saves the
  current diagram as a backup attachment on the page, with the comment "draw.io diagram backup". So
  `drawio_getDiagram` with `revision` could add an attachment to the page, as the reader. Its query
  parameter `noHistVerCheck` skips that backup and is used for nothing else, so the tool now always sends
  `noHistVerCheck=true`. A test checks it, and it fails without the fix.
- **Checked:** the search's `diagramTypes` takes `DRAWIO` or `GLIFFY`, and the tool asks for `DRAWIO`. The read
  route also takes a `Sec-Fetch-Site` header, which browsers send, to tell cross-site requests apart. Without the
  header, draw.io treats the request as one from its own pages, which is why the backup could happen.
- **Noted:** a diagram too large for draw.io's request budget answers 413, and the tool reports it as an error.

**The draw.io file format** is shared with [draw.io for Jira](#drawio-for-jira): the decoding and the summary are in
the common package (`drawio-file.ts`).

## draw.io for Jira

Diagrams by Seibert (draw.io), Marketplace key `com.mxgraph.jira.plugins.drawio`. Added in 0.48.0.

| | |
|---|---|
| Built from | draw.io for Jira **11.2.1** for Data Center (Marketplace build 1100200100) |
| REST API used | `/rest/drawio/1.0` |
| Tools | 2, both read-only, in the toolset `drawio_diagrams` |
| Detection | `GET /rest/drawio/1.0/library/list` at startup: every signed-in user has a list of shape libraries, often empty. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta: not yet run against a live draw.io instance |

**How the tools were built.** Diagrams are attachments on issues. `javap` on the app's Jakarta REST resources gave its
routes:

- `GET /diagram/list/{issueKey}` lists an issue's diagrams, as the same diagram objects draw.io for Confluence uses,
  plus a `displayName`;
- `GET /diagram/crud/{diagramName}/{issueKey}` reads one, with its file as `xml`.

Both check that the user may browse the issue.

**Reading a diagram** works as in [draw.io for Confluence](#drawio-for-confluence). `drawio_getDiagram` returns each
page as shapes and connections by label, or as XML with `format: "xml"`. Compressed pages are inflated.

**How they were checked.** Unit tests check both tools' requests, the summary of a compressed diagram, the 404 message
and the issue key check. Detection is tested with all three Jira apps installed, with only some of them, and with
`JIRA_APPS`. The catalog test checks that the tools are reached through the tool search unless `TOOLSETS` names
`drawio_diagrams`.

The bundled Jira server was driven against a test HTTP server answering draw.io's routes. Detection found draw.io, and
neither tool was listed directly. The tool search found both, and a `jira_runCode` script listed an issue's diagrams
and read a compressed one: "Client" connected to "Gateway" by "HTTPS".

**Review (2026-11-17).** Both requests match 11.2.1's routes, and its diagram read has no editor side effect like the
Confluence app's backup: it only reads. No bug turned up.

**Not covered yet:** creating and editing diagrams. As in Confluence, a save needs a PNG preview ("A save reached the
image writer with no preview"); see the [roadmap](#roadmap). Revision history needs the attachment's id and version
too: `GET /diagram/revisions/{diagramName}/{issueKey}` and `GET /diagram/revision/{diagramName}/{issueKey}` answer 400
unless `containerId`, `attachmentId` and `expectedVersion` are all given.

## Zephyr

Test management by SmartBear, formerly Zephyr Scale and Test Management for Jira, Marketplace key
`com.kanoah.test-manager`. Added in 0.48.0.

| | |
|---|---|
| Built from | Zephyr **12.12.1-jira11** for Data Center (Marketplace build 800702964, released 2026-11-03) |
| Jira | 11.0 to 11.3, as this build's Marketplace listing gives. SmartBear publishes a separate build for each Jira line; the public API below is the same in all of them |
| Run against | Zephyr **12.12.1-jira11** on Jira Software Data Center **11.3.13**, on 2026-11-30, as a Jira administrator and as an ordinary user, each with a personal access token. See [Live run](#zephyr-live-run) |
| REST API used | `/rest/atm/1.0`, Zephyr's public API |
| Tools | 15 in the toolsets `zephyr_test_cases`, `zephyr_test_cycles` and `zephyr_test_plans`: 10 that read, and 5 that record results or create a test case, cycle or plan |
| Detection | `GET /rest/atm/1.0/healthcheck` at startup, unless `JIRA_APPS` names the apps to offer |
| Status | Stable: all 15 tools run against a live instance |

**How the tools were built.** The app declares four REST modules. Only `atm` is public, the API SmartBear documents as
Zephyr Scale Server API v1; `tests` and `kanoahtests` serve Zephyr's own pages, and `tm4j/admin` serves its
administration. `javap` on the public API's Jakarta REST resources gave its 59 routes, which match SmartBear's
published v1 reference. Search routes default to 200 results, so the tools page with the server's page size instead.

**Names.** This API calls a test cycle a "test run". Zephyr 12 keys test cycles like `QA-C4`, and older versions like
`QA-R4`; the tools take both. They use the names Zephyr's pages show, so `zephyr_getTestCycle` calls
`GET /rest/atm/1.0/testrun/{testRunKey}`. Test cases have keys such as `QA-T12`,
and test plans keys such as `QA-P2`. Searches take TQL, Zephyr's query language, for example
`projectKey = "QA" AND folder = "/Regression"`.

**Writing.** `javap -p` on the request classes gave the bodies, which match SmartBear's reference:

- a result (`TestResultDTO`) carries `status`, `comment`, `environment`, `executionTime`, `executedBy`, `issueLinks`
  and per-step `scriptResults`;
- a test case (`TestCaseDTO`) carries `testScript`, whose `type` is `STEP_BY_STEP`, `PLAIN_TEXT` or `BDD`;
- a test cycle (`TestRunDTO`) lists its test cases as `items`;
- a test plan (`TestPlanDTO`) lists its cycles as `testRunKeys`.

The tools take friendlier names and map them:

| Tool | Request |
|---|---|
| `zephyr_recordTestResult` | `POST /testrun/{testRunKey}/testcase/{testCaseKey}/testresult` adds an execution. With `replaceLatest`, `PUT` on the same route updates the latest one. `stepResults` become `scriptResults`, and `executedBy` is sent as a user key, the token's own user's when it is left out |
| `zephyr_recordTestResults` | `POST /testrun/{testRunKey}/testresults` with a list of results, each naming its `testCaseKey`, adds an execution for each, up to 200 in one call |
| `zephyr_createTestCase` | `POST /testcase`. `steps` become a `STEP_BY_STEP` script and `plainText` a `PLAIN_TEXT` one; the tool refuses both together |
| `zephyr_createTestCycle` | `POST /testrun`. `testCaseKeys` become `items` |
| `zephyr_createTestPlan` | `POST /testplan`. `testCycleKeys` become `testRunKeys` |

Fields left out aren't sent, so Zephyr's project defaults apply, apart from `executedBy`: Zephyr records no one when
it is left out, and takes only a user key, so the tools send the token's own user's key, or look up a username. Zephyr
marks every result sent through this API as automated. Zephyr decides who may write, with its own project
permissions. Jira's permission list doesn't report those, so the writes are ungated, as Xray's test run update is.

**How they were checked.** Unit tests check each tool's URL, path and query, the paging defaults, the 404 message
and the key checks. They also check each write's method, path and body, the date and key checks, both cycle key
forms, and how `executedBy` is filled in and looked up. Detection is tested with all four Jira apps installed, with only
some of them, and with
`JIRA_APPS`. The catalog test checks that the tools are reached through the tool search unless `TOOLSETS` names
their toolset.

The bundled Jira server was driven against a test HTTP server answering Zephyr's routes. Detection accepted the
health check's empty answer, and no Zephyr tool was listed directly. The tool search ranked the right tool first for
"test cycle results", "test cases covering issue" and "test plan". One `jira_runCode` script found the test cases
covering `QA-12` and the latest result of each: three calls, one answer.

With the writes added, the tool search listed `zephyr_recordTestResult` as a write. `jira_runReadTool` refused it and
pointed to `jira_runWriteTool`, which created a test cycle and recorded a result with exactly the bodies above. A
`jira_runCode` script couldn't call it.

**Review (2026-11-17).** Every request was checked again against 12.12.1-jira11, still the newest build: the query
parameters of each read, and the fields of each body against `TestResultDTO`, `TestScriptResultDTO`, `TestScriptDTO`,
`StepDTO`, `TestCaseDTO`, `TestRunDTO` and `TestPlanDTO`. They all match, and no bug turned up. The result routes
also take `environment` and `userKey` as query parameters, but the body carries the same fields, so the tools send them
there. One gap was filled: `zephyr_recordTestResults` uses Zephyr's bulk route, so an automated run's results go in
one call instead of one per test case. Its unit tests check the body list and that an empty list, or a result without
its test case, is refused.

<a id="zephyr-live-run"></a>**Live run (2026-11-30).** The bundled server was started over stdio against Zephyr
12.12.1-jira11, and every tool was called the way an MCP client calls it, on a new Jira Software project with Zephyr
switched on, two environments, a requirement and a defect:

- **Test cases.** One was created with steps, status, priority, labels and a linked requirement, and one with a
  plain-text script. Steps and plain text together were refused before calling Zephyr, and a missing folder or project
  gave Zephyr's own message. They were read whole and with `fields`, found by TQL a page at a time, and found from the
  requirement by `zephyr_getIssueTestCases`. Invalid TQL gave Zephyr's message.
- **Test cycles and plans.** A cycle was created with its test cases, requirement and planned dates, and a second
  inside a plan with `testPlanKey`. A plan was created with both cycles. Both were read and searched.
- **Results.** A failure with step results, an environment, a run time and a linked defect was recorded, then
  replaced with a pass with `replaceLatest`. Two more were recorded in one bulk call. Results were read back by test
  case and by cycle, all of them or only the latest. An unknown status or test case gave Zephyr's message.
- **Unknown keys.** An unknown test case, cycle or plan gave the tool's 404 message.
- **Ordinary user.** With Zephyr's own permission system off for the project, an ordinary user with Jira access to
  it read test cases and recorded a result.

Two issues came out of the run and were fixed: Zephyr 12 keys test cycles `QA-C1`, which `zephyr_createTestPlan`
refused ([#108](https://github.com/tekthar/atlassian-data-center-mcp/issues/108)), and a result recorded without
`executedBy` had no executor, while a username was refused
([#109](https://github.com/tekthar/atlassian-data-center-mcp/issues/109)). Zephyr itself answered a 500 to a test
case created in a project where it had not been switched on yet.

**Not covered yet:** updating test cases and plans, attachments, folders, custom fields, BDD scripts, importing
automation results, and deleting. Deleting is left out on purpose. A result's `executionDate`, actual start and end
dates, `assignedTo`, `version` and `iteration` aren't offered either.

## BigPicture

Portfolio and project management by Appfire (formerly SoftwarePlant), Marketplace key `eu.softwareplant.bigpicture`.
Added in 0.48.0.

| | |
|---|---|
| Built from | BigPicture **8.70.11.6** for Data Center (Marketplace build 40002006696, released 2026-10-28) |
| Jira | 11.0 to 11.3, as this build's Marketplace listing gives |
| Run against | BigPicture **8.70.11.6** on Jira Software Data Center **11.3.13**, on 2026-11-30, as a Jira administrator and as an ordinary user, each with a personal access token. See [Live run](#bigpicture-live-run) |
| REST API used | `/rest/softwareplant-bigpicture/1.0/public`, BigPicture's public API, with a BigPicture token from `GET /system/auth`, and `GET /extplatform` for its id for Jira |
| Tools | 23: 18 read, 4 write and 1 destructive, in the toolsets `bigpicture_boxes`, `bigpicture_issues`, `bigpicture_teams` and `bigpicture_resources` |
| Detection | `GET /rest/softwareplant-bigpicture/1.0/system/auth` at startup, the token the other calls need, unless `JIRA_APPS` names the apps to offer |
| Status | Stable: all 23 tools run against a live instance |

**BigPicture's own token.** BigPicture 8.70.11.6 registers SoftwarePlant's `JiraServerJwtAuthorizationResourceFilterV2`
on every REST resource in `com.softwareplant`, the `/public` API included. It reads `Authorization: Bearer` as a
SoftwarePlant token, so a Jira personal access token alone gets a 500. The filter skips `GET /system/auth`, which any
signed-in Jira user may call: it answers `{ authentication, refresh }`, and BigPicture's pages then send
`bp-authorization: Bearer <authentication>` beside Jira's own authorization. The tools do the same. The token lasts 15
minutes, so they fetch a new one a minute before it expires, or when BigPicture refuses one: a 401, or a 500 for a
read, which is safe to repeat ([#114](https://github.com/tekthar/atlassian-data-center-mcp/issues/114)).

**Answers.** BigPicture 8.70 wraps every answer, errors included, as `{ currentVersion, latestVersion, cargo }`; the
tools answer with the cargo. An unknown box answers 410, which the tools report as not found
([#115](https://github.com/tekthar/atlassian-data-center-mcp/issues/115)).

**Issues.** The public API names a task by its BigPicture task id or by `<platform id>@<task type>@<issue id>`, which
`ExtPlatformTaskKeyStringToTaskIdMapper` splits on `@`, and refuses an issue key. A Jira issue's task type is 1. The
platform id is BigPicture's id for the Jira it runs in, which only `GET /extplatform` lists, as `type: "JiraServer"`.
The issue tools take an issue key, read its id from Jira and the platform id once from BigPicture, and send
`2@1@10101` for an issue whose id is 10101 on a platform with id 2
([#116](https://github.com/tekthar/atlassian-data-center-mcp/issues/116)).

**How the tools were built.** The app declares two REST modules served with Atlassian's REST v2:
`softwareplant-bigpicture` and its alias `bigpicture`, both version 1.0. 372 classes carry REST resources, most of them
BigPicture's own pages. Only the classes in packages named `publicapi` serve the public API that Appfire documents, and
`javap` on those gave its 68 routes, all under `/public`. BigPicture marks them `UnrestrictedAccess`, which leaves the
permission checks to BigPicture itself, box by box. `javap -p` on the response classes gave the box fields: `boxId`,
`boxName`, `boxTypeId`, `boxStatus`, the dates, `boxLeader`, `boxArchived`, and in the hierarchy, `boxChildren`.

**Boxes and issues.** BigPicture's boxes are its portfolios, programs, projects and iterations. What it calls tasks
are Jira issues, which the API takes by key, so the tools say "issue": `bigpicture_getIssueBoxes` and
`bigpicture_getIssueFields`. That also lets the tool search match the word people use. `bigpicture_getBoxHierarchy`
leaves out archived boxes, and everything under them, unless `includeArchived` is set, so a long-lived instance's tree
stays readable.

**Writes.** `javap -p -c` on the request classes and the code that reads them showed what each write needs:

- `bigpicture_updateIssueField` sends `fieldName`, `dataTypeId` and `fieldValue`, which BigPicture parses with Gson as
  the JSON of the type's value object. The tool wraps a plain value for the five simple types: `{"value": ...}` for
  `STRING`, `DATE` and `BOOLEAN`, `{"number": ...}` for `NUMBER` and `PERCENTAGE`. Gson skips keys a type doesn't have,
  so a value of the wrong kind would arrive empty; the tool refuses it instead. Other types take the value object in
  the shape `bigpicture_getIssueFields` returns. Field names are BigPicture's display names, such as `Story Points`.
- `bigpicture_addBox` needs both dates, as `YYYY-MM-DD`, and an icon: BigPicture reads `boxIconId` without a null
  check and has no default for it in the public API. The tool sends BigPicture's own default box icon,
  `font-awesome-box-open@lightPurple`, unless one is given. New boxes start as not started.
- A team membership is a series of periods, each with a start date and an availability that lasts until the next.
  Adding a member takes a start date and an availability (BigPicture assumes 100% when it's left out) and ignores an
  end date, so the tool doesn't offer one. Changing one names the period by its start date. People are named by
  BigPicture's `individualId`, `EXT_USER@<platform>@<user key>`; the tools ask for it as `bigpicture_getTeamMembers`
  lists it, or as the `resourceKey` the holiday and workload plan tools list, rather than building it.
- `bigpicture_removeTeamMember` removes the person with every period of their membership, so it is destructive: the
  tool search never offers it, and it is listed only when `TOOLSETS` names `bigpicture_teams`.

Setting an issue's fields is offered only to people with Jira's Edit Issues permission. BigPicture checks box and team
permissions itself, so those writes aren't gated on a Jira permission.

**Resource planning.** BigPicture plans with resources: the people on its teams, named by the same `individualId`.
`javap -p` on the `resource/publicapi` classes gave what the read tools return:

- `bigpicture_getSkills` lists the skills, and `bigpicture_getPersonSkills` a person's skills with the dates each
  applies. `bigpicture_getPersonAbsences` gives a person's absences: dates, type, comment and
  `percentageUnavailability`.
- `bigpicture_getHolidayPlans` and `bigpicture_getWorkloadPlans` list the plans that set people's working days and
  hours, or get one by id. `bigpicture_getHolidayPlanPeople` and `bigpicture_getWorkloadPlanPeople` list who each plan
  applies to and from when, each person with their `resourceKey`, which is the `individualId` the other tools take.
- `bigpicture_getCapacity` asks BigPicture how much working time people have between two dates. It is a `POST`, but it
  only reads: it takes Jira user keys and returns each person's total in seconds, optionally day by day, and the keys
  BigPicture doesn't know. The tool adds each total in hours.

These read tools are in the `bigpicture_resources` toolset. BigPicture checks a person's resource access itself.

**Older versions.** BigPicture added the public API for global teams, team members, and holiday and workload plans in
8.70.1.3, for Jira 10, and 8.70.11.3, for Jira 11, as those releases' notes say. On an older version the nine tools that
use it get a 404 whatever they ask for, so their message for a 404 names the version they need:
`bigpicture_getGlobalTeams`, `bigpicture_getTeamMembers`, `bigpicture_addTeamMember`, `bigpicture_updateTeamMember`,
`bigpicture_removeTeamMember`, and the four holiday and workload plan reads. `bigpicture_getBoxTeams` lists the members
of a box's teams on older versions too. All 18 read tools were run against BigPicture 8.64.3 on Jira 10.3 on 2026-12-27:
the six reads of that API answered 404, and the other 12 worked.

**How they were checked.** Unit tests check each tool's URL, path, query and body, the archived-box pruning, the
combined types and statuses read, and the 404 message. For the writes they also check how each field type's value is
sent, that values of the wrong kind and badly formatted dates, icons and availabilities are refused before any
request, the default icon, and that fields left out stay out of the body. For resource planning they check each path,
plan by id and all plans, the capacity body and the hours added, and that a capacity request with no people or a
badly written date is refused. They also check the token sent with each call and fetched once, a new token and one
more try when BigPicture refuses one, the cargo unwrapped, the 410 reported as not found, the issue key turned into
BigPicture's task key, all fields read when none are named, and the messages for an issue no box plans and an issue
Jira doesn't know. Detection is tested with all five Jira apps installed, with only some of them, and
with `JIRA_APPS`. The catalog test checks that the tools are reached through the tool search unless
`TOOLSETS` names their toolset.

**Review (2026-11-18).** Every route the tools call was checked again against 8.70.11.6, still the newest build: the
paths, query parameters and bodies match, `/ppm/teams` reads `boxIds` as a set, which the repeated query keys fill,
and the hierarchy's `boxArchived` and `boxChildren` are the names the pruning uses. `javap -c` on every read route's
handler found no call that saves, creates, updates or deletes, unlike the draw.io for Confluence read. No bug turned
up. One gap was filled: the tools could say which boxes an issue is in, but not which issues a box plans.
`bigpicture_getBoxIssues` asks `POST /ppm/boxarea/task/scope` for the box's tasks, which it names by BigPicture task
id, then reads each page's Key and Summary, or the fields asked for, with `POST /ppm/task/core/task/field/bulk`. Both
handlers only query. Field values come back plain, such as `"PROJ-1"` or `5`, and richer ones as objects.

<a id="bigpicture-live-run"></a>**Live run (2026-11-30).** The bundled server was started over stdio against
BigPicture 8.70.11.6, and every tool was called the way an MCP client calls it. BigPicture's onboarding was finished
first, a Jira project was imported as an Agile Project box with its issues, and a global team was created through the
public API:

- **Boxes.** A classic project and a program were added under the root, one with BigPicture's default icon and one with
  its own. A box type that can't sit under the root, and an end date before the start, gave BigPicture's messages. The
  hierarchy, one box, an unknown box, and the box types and statuses were read.
- **Issues.** A box's issues were listed a page at a time with the default and named fields. An issue's boxes and
  fields were read by its key, all fields and named ones. Its start date, end date and story points were set and read
  back, and a value of the wrong kind was refused. An issue no box plans, and one Jira doesn't know, were each told as
  such.
- **Teams.** A person was added to the team at 80%, changed to 50%, and removed; the box and global teams and an
  unknown team were read.
- **Resources.** Skills, a person's skills and absences, the holiday and workload plans and who they apply to, and
  capacity were read. Capacity gave 40 hours for a week of five working days, and named a user key BigPicture doesn't
  know.
- **Ordinary user.** With BigPicture open to every Jira user, an ordinary user got a token, and read the hierarchy, an
  issue's boxes and the teams. Detection found BigPicture for them without `JIRA_APPS`.

Three issues came out of the run and were fixed:
[#114](https://github.com/tekthar/atlassian-data-center-mcp/issues/114),
[#115](https://github.com/tekthar/atlassian-data-center-mcp/issues/115) and
[#116](https://github.com/tekthar/atlassian-data-center-mcp/issues/116).

**Not covered yet:** changing resource planning (skills, absences, holiday and workload plans); box fields and box
scope definitions; duplicating and deleting boxes; creating and changing global teams; and updating many issues' fields
at once. Deleting boxes is left out on purpose.

## Tempo Timesheets

Time tracking by Tempo Software, Marketplace key `is.origo.jira.tempo-plugin`. Added in 0.48.0. It was the first app chosen from the Marketplace's most popular Data Center apps; see the
[roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Timesheets by Tempo **20.0.1** for Data Center (Marketplace build 1313322, released 2026-10-26) |
| Jira | 10.0 to 11.3, as this build's Marketplace listing gives |
| REST APIs used | `/rest/tempo-timesheets/4`, the Timesheets REST API that Tempo documents for Data Center; `/rest/tempo-accounts/1` and `/rest/tempo-teams/2` from its bundled Accounts and Teams apps |
| Tools | 19: 14 read, 4 write and 1 destructive, in the toolsets `tempo_worklogs`, `tempo_timesheets`, `tempo_accounts` and `tempo_teams` |
| Detection | `GET /rest/tempo-timesheets/4/period/current` at startup, unless `JIRA_APPS` names the apps to offer |
| Status | Beta: not yet run against a live Tempo instance |

**How the tools were built.** The Marketplace download is an OBR bundle: the Timesheets plugin jar, with Tempo's
accounts, teams, planning and platform jars beside it. The Timesheets jar declares REST modules for versions 1 to 5 under
`/tempo-timesheets`, each in a Jakarta and a `javax` copy. Version 4 is the one Tempo documents. `javap` on its Jakarta
resources gave 40 routes, and these tools use six of them:

| Tool | Request |
|---|---|
| `tempo_searchWorklogs` | `POST /worklogs/search`. The body's JSON names come from `@JsonProperty` on `SearchParamsBean`: `from`, `to`, `worker`, `taskKey`, `projectKey`, `epicKey`, `teamId`, `accountKey`, `filterId` and `includeSubtasks`, matching Tempo's documentation |
| `tempo_getWorklog` | `GET /worklogs/{worklogId}` |
| `tempo_getPeriods` | `GET /period/current`, or `GET /period?dateFrom&dateTo` for a range |
| `tempo_getTimesheetApproval` | `GET /timesheet-approval/current?userKey&periodStartDate` |
| `tempo_getTeamTimesheetApprovals` | `GET /timesheet-approval?teamId&periodStartDate` |
| `tempo_getPendingTimesheetApprovals` | `GET /timesheet-approval/pending?reviewerKey` |

A worklog comes back with `tempoWorklogId`, `issue`, `worker`, `started`, `timeSpentSeconds`, `billableSeconds`,
`comment` and `attributes`, from the getters of `TempoWorklogV4Bean`. A timesheet approval carries its `status`
(`open`, `ready_to_submit`, `waiting_for_approval` or `approved`), `workedSeconds`, `submittedSeconds`,
`requiredSeconds`, and the reviewer's last action.

**Searching worklogs.** The search handler calls `WorklogSearchService.findWorklogs` and returns every match, without
paging or a cap. So `tempo_searchWorklogs` requires both dates, adds up `hours` and `billableHours` over every match,
and lists only the first `limit` worklogs, marking the answer `truncated` when there are more.

**Reading only reads.** `javap -c` on the handler behind each of the six routes, and on the approval services they call,
found only lookups: `findWorklogs`, `findWorklogById`, `getPeriods`, `getCurrentPeriod`, `findCurrentForDateFrom` and
`getPendingApprovals`. None of the six routes has a resource filter; Tempo checks each user's access itself.

**Writing.** `javap -v -p` on the request classes gave the JSON names, and `javap -c` on the code that reads them gave
the formats:

| Tool | Request |
|---|---|
| `tempo_logTime` | `POST /worklogs` with `TimesheetWorklogBean`: `worker`, `originTaskId` (the issue key), `started`, `timeSpentSeconds`, `billableSeconds`, `remainingEstimate`, `comment`, `endDate` and `includeNonWorkingDays`. Tempo's validator refuses a worklog without a worker or a date, and can require a comment |
| `tempo_updateWorklog` | `PUT /worklogs/{worklogId}` with only the keys `WorklogChangesBean` reads: `started`, `timeSpentSeconds`, `billableSeconds`, `comment` and `remainingEstimate` |
| `tempo_deleteWorklog` | `DELETE /worklogs/{worklogId}` |
| `tempo_getSuggestedReviewers` | `GET /timesheet-approval/user/{userKey}/suggestedreviewers` |
| `tempo_submitTimesheet`, `tempo_reviewTimesheet` | `POST /timesheet-approval` with `ApprovalBean`: `user`, `period.dateFrom` and `action` (`name`, `comment`, `reviewer`). Tempo finds each user by `key` or `name`; the tools send `key`. The action names are Tempo's `Approval$Action`: `submit`, `approve`, `reject` and `reopen` |

The tools take hours and convert them to seconds. `started` is a day, or a day and start time, which the tool sends as
`yyyy-MM-dd` or `yyyy-MM-dd'T'HH:mm:ss.SSS`, two of the four formats Tempo's `UIDateParser` reads. Tempo needs the
worker's Jira user key, so when none is given the tools read the token owner's from `/rest/api/2/myself`.

Logging time needs Jira's Work On Issues permission, changing a worklog Edit Own or Edit All Worklogs, and deleting one
Delete Own or Delete All Worklogs; Tempo checks them too. Deleting is destructive, so the tool search never offers it.
Submitting and reviewing timesheets are decided by Tempo's own permissions, which Jira's permission list doesn't report,
so those two are ungated.

**How they were checked.** Unit tests check each tool's method, URL, path, query and body, the search's JSON names,
the totals and the truncation, the date checks, and the 404 message. For the writes they check the bodies under
Tempo's names, the conversion to seconds and Tempo's date format, the current-user lookup and when it is skipped, that
an update sends only what changes, and the approval bodies. Detection is tested with all six Jira apps
installed, with only some of them, and with `JIRA_APPS`. The catalog test checks that the tools are reached through the
tool search unless `TOOLSETS` names their toolset.

**Accounts and teams.** Tempo's Accounts (`com.tempoplugin.tempo-accounts`) and Teams (`com.tempoplugin.tempo-teams`)
apps come in the same OBR bundle, each with its own REST modules. The tools use the versions Tempo documents:

| Tool | Request |
|---|---|
| `tempo_getAccounts` | `GET /rest/tempo-accounts/1/account?skipArchived` |
| `tempo_getAccount` | `GET /rest/tempo-accounts/1/account/key/{accountKey}` |
| `tempo_getIssueAccount` | `GET /rest/tempo-accounts/1/account/issue/{issueKey}/current` |
| `tempo_getTeams` | `GET /rest/tempo-teams/2/team`, the teams `TeamVisibilityService` lets the user see |
| `tempo_getTeam` | `GET /rest/tempo-teams/2/team/{id}` |
| `tempo_getTeamMembers` | `GET /rest/tempo-teams/2/team/{id}/member?onlyActive` |
| `tempo_getUserTeams` | `GET /rest/tempo-teams/2/user/{userName}/memberships?from&to` |

An account carries `id`, `key`, `name`, `status`, `lead`, `contact`, `customer`, `category`, `monthlyBudget`, `global`
and `links`; a team `id`, `name`, `mission`, `summary`, `lead` and `program`; a member their `member` and their
`membership`, with `role`, `availability`, `dateFrom`, `dateTo` and `status`. `javap -c` on each handler found only
lookups: `AccountService.getAccounts`, `getAccountByKey` and `getCurrentAccountForIssue`, and `TeamService.getTeam`,
`getActiveUsers`, `getAllUsers` and `getMembershipsForUser`. Unit tests check each request's path and query.

**Not covered yet:** work attributes on a worklog; moving a worklog to another issue; and changing accounts and teams.
Plans, which Tempo Timesheets and Capacity Planner share, are read by the [Tempo Capacity
Planner](#tempo-capacity-planner) tools.

## JMWE

Jira Misc Workflow Extensions by Appfire, Marketplace key `com.innovalog.jmwe.jira-misc-workflow-extensions`. Added
in 0.48.0. It was the second app chosen from the Marketplace's most popular Data Center apps;
see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | JMWE **10.1.3** for Data Center (Marketplace build 900300580, released 2026-10-29) |
| Jira | 11.0 to 11.3, as this build's Marketplace listing gives |
| Run against | JMWE **10.1.3** on Jira Software Data Center **11.3.13**, on 2026-11-30, as a Jira administrator and as an ordinary user, each with a personal access token. See [Live run](#jmwe-live-run) |
| REST API used | `/rest/jmwe/1`, the API JMWE's own admin pages use. JMWE doesn't publish it as a public API |
| Tools | 8: 7 that read, in the toolsets `jmwe_workflows`, `jmwe_actions` and `jmwe_logs`, and 1 opt-in tool that runs a scheduled action, in `jmwe_actions` |
| Detection | `GET /rest/jmwe/1/status/picker` at startup, which reads Jira's statuses without a permission check, unless `JIRA_APPS` names the apps to offer |
| Status | Stable: all 8 tools run against a live instance |

**How the tools were built.** The plugin declares one REST module, `jmwe` version 1, with its resources found by their
annotations. `javap` on them gave 91 routes. These tools use the list and get routes:

| Tool | Request |
|---|---|
| `jmwe_getWorkflowExtensions` | `GET /configurations/export`, whose `workflowExtensions` give each JMWE extension's workflow, transition, type, name and settings. Without a name, the workflows that have them; with one, that workflow's extensions by transition |
| `jmwe_getSharedItems` | `GET /shared-actions`, `/shared-conditions`, `/shared-validators` or `/shared-scripts`, or one by id or name. Lists leave out each item's post-functions, conditions or validators unless asked (`skipContent`) |
| `jmwe_getEventBasedActions` | `GET /event-actions`, or `/event-actions/{actionId}` |
| `jmwe_getScheduledActions` | `GET /scheduled-actions`, or `/scheduled-actions/{actionId}` |
| `jmwe_getScheduledActionStatus` | `GET /scheduled-actions/status`: whether each is running, its last run and number of issues, its last error and its next run |
| `jmwe_getLogs` | `GET /logs?issueKey&extensionName&triggeredBy&errors&warnings&successes&skipped&page&pageSize`. JMWE's own defaults apply to what's left out: errors and warnings, 20 to a page. `triggeredBy` is matched against the user key, so a username is looked up first |
| `jmwe_getLogDetails` | `GET /logs/{correlationId}` |

**Reading only reads.** `javap -c` on each of these handlers found no call that saves, changes or runs anything; the
only setters fill in the objects they answer with. One route needs care: `GET /scheduled-actions/{actionId}/run` runs a
scheduled action although it is a `GET`, so no read tool calls it, and a test checks the scheduled action read tools
stay on their list, get and status routes. Some handlers check Jira's global permissions themselves; none of the routes has a
resource filter. `javap -c` on `ConfigurationsExportApi` and its service found no call that saves anything either.

**Older versions.** JMWE 9.3.6, for Jira 10, has the same routes as 10.1.3 apart from the configuration export and three
migration readiness downloads, which it doesn't have, and `javap -p` shows the same methods on the resources the tools
use. None of its other routes lists the extensions on workflows, so there `jmwe_getWorkflowExtensions` says that this
version has no export and points to `jira_getWorkflowDefinition`, which reads a workflow with all its rules from Jira's
own XML export, in an approved administrator session. The other seven tools' routes are there. On Jira 10.3 on
2026-12-27, the lists of shared items, actions and logs answered on 9.3.6, with nothing set up in JMWE to list. Newer
9.x versions weren't checked for the export.

**Who may use them.** JMWE refuses its workflow, shared item, action and export routes to anyone but Jira
administrators, and decides itself who may read logs (`LogsApi.userCannotAccessLogs`). So `PERMISSION_FILTER` hides the
workflow and action read tools from anyone it doesn't find to be a Jira administrator (`ADMINISTER` or
`SYSTEM_ADMIN`), and leaves the log tools for JMWE to decide. With `PERMISSION_FILTER=off`, a refusal says that JMWE's
configuration is for administrators.

**What the answers look like.** These routes serve JMWE's admin pages, so each post-function, condition and validator
comes with the page's markup (`html`) and its settings as an XML string (`configuration`). The tools leave out the
markup and give the settings as `args`, the non-empty `<arg>` values, unescaped. When a list skips content, JMWE
answers with the lists of post-functions, conditions or validators empty; the tools leave those lists out rather than
show an item that seems to do nothing. A failed run's error is in its log's `message`; the two Java stack traces are
left out of `jmwe_getLogs` and given by `jmwe_getLogDetails`. JMWE answers an unknown shared script name with 400, where
the other kinds answer 404; the tool reports both as not found.

**How they were checked.** Unit tests check each tool's path and query, the shared items' content switch, the logs'
defaults, and the 403 message. They also check the workflows and transitions read from the export, settings turned from
XML into `args`, stack traces kept out of the log list, and the username lookup for `triggeredBy`. Detection is tested
with all seven Jira apps installed, with only some of them, and with
`JIRA_APPS`. The catalog test checks that the tools are reached through the tool search unless `TOOLSETS` names their
toolset.

**Running a scheduled action.** `jmwe_runScheduledAction` calls that run route. `javap -c` shows it queues a manual run
(`ScheduledActionJobManager.createActionManualJobSchedule`) and answers at once, while the action works through its
issues in the background; the tool says so and points to `jmwe_getScheduledActionStatus` to follow the run. The run
route answers 200 for any id, so the tool reads the action first and refuses an unknown one. It follows
ScriptRunner's rule for running code: it is destructive, for Jira administrators, registered only when
`JIRA_JMWE_SCHEDULED_ACTION_RUN_ENABLED` is `true`, listed only when `TOOLSETS` names `jmwe_actions`, and never offered
by the tool search or `jira_runCode`. Unit tests check that it is registered only with its setting, its catalog entry,
and its request.

<a id="jmwe-live-run"></a>**Live run (2026-11-30).** The bundled server was started over stdio against JMWE 10.1.3,
and every tool was called the way an MCP client calls it. JMWE's configuration was set up first through its own admin
pages and the REST calls they make: a scheduled action that comments on one issue, a second that fails on purpose, an
event-based action on issue creation, a shared action, condition, validator and Groovy script, and a JMWE
post-function and condition on a workflow transition.

- **Workflow extensions.** The workflows with JMWE extensions were listed, and one workflow's post-function and
  condition came back under their transition, with their settings. A workflow without JMWE extensions was reported
  as such.
- **Shared items.** Each kind was listed with and without content, and read by id or script name; an unknown id or
  script name was reported as not found.
- **Actions.** The event-based and scheduled actions were listed and read by id, with their post-functions and
  settings. `jmwe_runScheduledAction` started both scheduled actions, `jmwe_getScheduledActionStatus` showed their
  runs, and an unknown action id was refused before anything ran.
- **Logs.** The failed run's error and the successful runs were found by issue, by extension name, by the triggering
  user's username, and a page at a time. `jmwe_getLogDetails` gave one run's entries with its stack traces.
- **Permissions.** As an ordinary user, JMWE refused every tool, and the tools said that JMWE's configuration is for
  administrators.

Three issues came out of the run and were fixed:
[#103](https://github.com/tekthar/atlassian-data-center-mcp/issues/103),
[#104](https://github.com/tekthar/atlassian-data-center-mcp/issues/104) and
[#105](https://github.com/tekthar/atlassian-data-center-mcp/issues/105).

**Not covered yet:** running or testing Groovy and Nunjucks, switching actions on and off, changing actions, shared
items and preferences, and acknowledging or deleting logs.

## Structure

Structure by Tempo, formerly by ALM Works, Marketplace key `com.almworks.jira.structure`. Added in 0.48.0. It was the third app chosen from the Marketplace's most popular Data Center apps; see the
[roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Structure **9.14.1** for Data Center (Marketplace build 1004183, released 2026-10-21) |
| Jira | 9.12 to 11.3, as this build's Marketplace listing gives |
| REST API used | `/rest/structure/2.0`, which Tempo documents in its [Structure REST API reference](https://help.tempo.io/structure-dc/latest/structure-rest-api-reference) |
| Tools | 10 in the toolset `structure_hierarchies`: 5 that read, and 5 that create structures and folders and add, move and remove rows |
| Detection | `GET /rest/structure/2.0/structure?limit=1` at startup, the documented structure search, unless `JIRA_APPS` names the apps to offer |
| Status | Beta: not yet run against a live Structure instance |

**How the tools were built.** The plugin declares its REST modules once for each Jira line: `javax` resources for
Jira 9 and 10 and `jakarta` ones for Jira 11. `javap` on the version 2.0 resources gave the same 115 routes for both.
Tempo's reference documents the search, structure, forest and value routes these tools use, and calls version 2.0
not yet stable, so each new build is worth checking.

| Tool | Request |
|---|---|
| `structure_getStructures` | `GET /structure?name&permission&archived&limit&page&withOwner`. Structure matches the name, ignoring case, or the id, sorts by name, and allows up to 100 to a page; the tool asks for 25 unless told |
| `structure_getStructure` | `GET /structure/{id}?withOwner&withPermissions`. Structure gives the sharing rules only to those who control the structure |
| `structure_getStructureRows` | `GET /forest/latest?s={"structureId":…}` for the rows, then `POST /value` for the values of one page of them, each attribute as `text` |
| `structure_getIssueStructures` | `GET /rest/api/2/issue/{key}` for the issue's id, then `GET /structure/list?anchorIssue` |
| `structure_getStructureHistory` | `GET /history/{id}/versions?maxCount&maxVersion` |
| `structure_addIssues` | `POST /rest/api/2/search` for the issues' ids, `GET /forest/latest` for the rows and version, then `POST /forest/update` with an `add` action |
| `structure_moveRows` | `GET /forest/latest`, then `POST /forest/update` with a `move` action |
| `structure_removeRows` | `GET /forest/latest`, then `POST /forest/update` with a `remove` action. Destructive |
| `structure_createStructure` | `POST /structure` with a name and description |
| `structure_addFolder` | `GET /forest/latest`, then `POST /item/create` with the folder type |

**Reading the rows.** `/forest/latest` sends a structure's rows as a formula: comma-separated rows, each
`rowId:depth:item`, sometimes followed by a fourth field Structure keeps for itself. An issue's item is its id; any
other item is `typeId/id`, or `typeId//id` for a URI-encoded string id, and `itemTypes` names each type. `javap -c` on
Structure's `ItemSerializer` confirms the format Tempo documents. The tool turns each row into its rowId, depth, item
type (`issue`, `folder`, `generator`, ...) and item id, narrows them to one row's subtree or a depth when asked, and
asks `/value` for the page's values: `key`, `summary` and `status` unless other attributes are named. The attribute
ids are Structure's `CoreAttributeSpecs`; Structure converts numbers, times, durations, users and yes-or-no values to
text. `/value` lists the rows the user may not read, and the tool marks them `inaccessible`.

**The structures an issue is in.** `/structure/list` isn't in Tempo's reference. It lists your recent, favorite and
default structures and, given an issue id, the ones Structure's issue index says hold the issue and that you can view,
recent ones first, with their total. It shortens each list to a length it takes from a Jira setting, so the tool
reports the total and says when the list is shorter.

**The change history.** Structure records each change to a structure's rows as a new version, with the user or the
synchronizer that made it and each change in it: added, copied, moved or removed, the item at the top of the change,
how many rows it covered, and the issue's key and summary when the item is an issue the user may see. `javap -c` on
the history resource and its SQL shows that versions come newest first and that `maxVersion` is exclusive: the query
is `C_ID < (structureId << 32 | maxVersion)`, ordered by `C_ID` descending. So the tool's `beforeVersion` is sent as
`maxVersion`, and the oldest version of a full page is the next page's `beforeVersion`. The resource accepts a
`minVersion` but doesn't use it in 9.14.1, so the tool doesn't offer it. A change's item is written the way the
forest formula writes items, and is read the same way.

**Changing rows.** Tempo's reference shows `POST /forest/update` with `add`, `move` and `remove` actions, each placed by
row ids `under`, `after` and `before`, where 0 means the top level, the first place or the last. `add` takes a forest
in the formula's format with negative temporary row ids. `javap -c` on `ForestResource` gives the rest:
- Structure wants the forest's `version` back, so each tool reads the forest first and places the rows from it: last
  under the parent unless `afterRowId` names a sibling.
- The answer maps the temporary row ids to the new ones in `oldRowIds` and `newRowIds`.
- When Structure refuses a change, or needs the user to choose between two meanings of it, it answers 200 with
  `updateError`. The tools report that as an error. They can't answer Structure's question, so they say to make that
  change in Structure itself.
- Each action is applied whole or not at all, and the tools send one at a time.

A change can do more than change the rows. In a structure built by generators, moving a row between groups sets the
grouping field, moving it in a structure sorted by rank changes the rank, and removing a row a generator added through
an issue link deletes the link. Structure lists these in `effects`, which the tools return. Removing rows is
destructive, so the tool search never offers it. Structure decides who may change each structure, so these tools name
no Jira permission. `structure_addIssues` checks first that Jira finds every issue, and adds none if it doesn't.

**Creating structures and folders.** `POST /structure` checks that Structure's settings let the user create
structures, requires a name, and makes the user the owner; the tool sends only the name and description, so sharing is
left to Structure. A folder is an item Structure creates and places in one call, `POST /item/create`, with the type
`com.almworks.jira.structure:type-folder` and its name as the `summary` value (`FolderItemType` reads that key). The
request carries the forest's version, a negative temporary row id and the place, worked out as for the other changes.
`javap -c` on `ItemResource` shows it reads `items.version` only after it has made the folder, so the tool always
sends one (version 0); without it the folder would be made and the call would still fail. The answer gives the new row
id, the folder's item id, and Structure's form and field errors, which the tool reports.

**Reading only reads.** `javap -c` on each handler the read tools reach found no call that saves or changes anything:
they only build their answers, and `/value` sets the request's rendering context. Building the forest formula may give
an item type Structure hasn't met before a number in Structure's own type registry. Structure can rate-limit the
structure search per user, but only once an administrator turns that on; the tools then pass on its 429.

**How they were checked.** Unit tests check each tool's requests, the formula with issues, folders, generators and a
string id, the subtree and depth filters, paging, inaccessible rows, the issue lookup, the history's users,
synchronizers, changes and paging, and the 404 message. For the changes, they check each action's body and
placement, the temporary row ids, the issue lookup, refusals and Structure's questions, the effects, the new structure,
and the folder's request, new row and errors. Detection
is tested with all eight Jira apps installed, with only some of them, and with `JIRA_APPS`. The catalog test checks
that the tools are reached through the tool search unless `TOOLSETS` names their toolset.

**Not covered yet:** where in the structure each change happened (`GET /history/{id}/version/{v}` gives the parent rows
before and after); formula columns and other attributes with parameters, such as progress; generators and automation;
copying rows; sharing, renaming, archiving and deleting structures; and renaming folders.

## Zephyr Essential

Zephyr Essential by SmartBear, formerly Zephyr Squad and Zephyr for Jira, Marketplace key `com.thed.zephyr.je`. It
is a different app from [Zephyr](#zephyr), formerly Zephyr Scale. Added in 0.48.0. It was the
sixth app chosen from the Marketplace's most popular Data Center apps; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Zephyr Essential **11.1.0** for Data Center (Marketplace build 111010383, released 2026-11-05) |
| Jira | 11.0 to 11.3, as this build's Marketplace listing gives |
| REST API used | `/rest/zapi/latest` (ZAPI), which SmartBear documents. Its pages render in the browser, so the app's own response beans were the source |
| Tools | 10 in the toolset `zephyressential_tests`: 6 that read, and 4 that record execution and step results, create cycles and add tests to them |
| Detection | `GET /rest/zapi/latest/util/testExecutionStatus` at startup, the execution statuses any signed-in user reads, unless `JIRA_APPS` names the apps to offer |
| Status | Beta: not yet run against a live Zephyr Essential instance |

**How the tools were built.** The plugin declares two REST modules, `zephyr` and `zapi`, both version 1.0 and both
serving every resource it annotates. `javap` on its Jakarta resources gave 257 routes. These tools use ten:

| Tool | Request |
|---|---|
| `zephyressential_searchExecutions` | `GET /zql/executeSearch?zqlQuery&offset&maxRecords`. On `/rest/zapi/latest` the app allows up to 10,000 records a call (`ApplicationConstants.MAX_ITEM_IN_ZAPI_REQUEST_CALL`); the tool asks for up to 100 |
| `zephyressential_getTestSteps` | `GET /rest/api/2/issue/{key}` for the test's id, then `GET /teststep/{issueId}` |
| `zephyressential_getStepResults` | `GET /stepResult?executionId` |
| `zephyressential_getCycles` | `GET /rest/api/2/project/{key}` for the project's id, then `GET /cycle?projectId&versionId` |
| `zephyressential_getCycleFolders` | The project's id as above, then `GET /cycle/{cycleId}/folders?projectId&versionId` |
| `zephyressential_getRequirementCoverage` | `GET /traceability/testsByRequirement?requirementIdOrKeyList&versionId` |
| `zephyressential_recordResult` | `GET /util/testExecutionStatus` for the status's id, then `PUT /execution/{id}/execute` |
| `zephyressential_recordStepResult` | `GET /util/teststepExecutionStatus` for the status's id, then `PUT /stepResult/{id}` |
| `zephyressential_createCycle` | `GET /rest/api/2/project/{key}` for the project's id, then `POST /cycle` |
| `zephyressential_addTestsToCycle` | The project's id as above, then `POST /execution/addTestsToCycle`, then `GET /execution/jobProgress/{token}?type=add_tests_to_cycle_job_progress` until the job is done |

The answers are the app's JAXB beans, whose JSON names are their field names:
- `ZQLSearchResultBean` holds `executions` (`ZQLScheduleBean`: the test, cycle, version, folder, `status` with its
  `name`, who ran it and when, the assignee, the comment, and `defects` with `key`, `summary` and `status`) and
  `totalCount`.
- `TeststepBeanWrapper` holds `stepBeanCollection` (`TeststepBean`: `step`, `data`, `result`, `orderId`). The tool
  also takes a bare list, as older versions answered.
- `StepResultBean` gives each step's `status` as an id, and its `executionStatus` list names the ids.

**Cycles, folders and coverage.** `javap -c` on `CycleResourceDelegateImpl` shows `GET /cycle` answers an object of
cycles by id beside `recordsCount`; `-1` is the version's ad hoc cycle. Each cycle has its build, environment, dates,
`totalExecutions`, `totalExecuted`, and `executionSummaries.executionSummary` with a count for each status. Given a
project and no version, the same route groups the cycles by version instead, so the tool always sends a version: `-1`
for Unscheduled, or an id from `jira_getProjectVersions`. `GET /cycle/{cycleId}/folders` answers the cycle's folders
(`folderId`, `folderName`, `folderDescription`) with the same summaries. `TraceabilityResource` answers each
requirement with its `tests`, each with `test`, `executionStat` and `defectStat` (a `total` and `statuses` with a
`count` each), and `totalDefects`. The tools give the counts by status name.

**Recording results.** `ScheduleResource.executeExecution` hands the body to `ScheduleResourceDelegateImpl.editExecution`,
which reads `status` (a status id as a string), `comment` (up to 750 characters), and `defectList`, which replaces the
linked defects when `updateDefectList` is `"true"`. `StepResultResource.updateStepResult` reads the same fields from a
`StepResultBean`. Both answer the saved bean with the status as an id. The tools take a status by name or id, look it
up in the execution or step status list (so statuses an administrator added work too), refuse one Zephyr doesn't have
by naming the ones it does, and give the saved status by name. `zephyressential_getStepResults` now gives each step
result's `id` for `zephyressential_recordStepResult`. Both routes refuse an execution whose workflow is complete, with
a 400 and Zephyr's message.

**Creating and filling cycles.** `CycleResource.createCycle` checks the request with `inputCycleDataValidation`
(a name of up to 255 characters, a version of the project) and `CycleResourceDelegateImpl.createCycle` saves it,
answering `{ id, responseMessage }`. It answers 200 without an `id` when saving fails, which the tool reports as an
error. Dates are parsed with the signed-in user's Jira date picker format (`DateTimeStyle.DATE_PICKER`), the same
format `GET /cycle` shows them in, so the tool passes them through as given, such as `25/Nov/26`.
`ScheduleResourceDelegateImpl.addTestsToCycle` takes `issues` as keys or ids with `method` `"1"` (`"2"` adds a
saved filter's tests and `"3"` copies another cycle's) and runs the work as a job, answering a `jobProgressToken`.
The tool waits up to about 10 seconds on `GET /execution/jobProgress/{token}`, whose `progress` reaches 1 when the
job is done. The job's `message` is Zephyr's localized `cycle.operation.add.tests.warn` text, with six `<strong>`
slots in a fixed order: tests added, invalid, in another project, already in the cycle, not a test, and without
permission. The tool reads the slots by position, so it works in any language, and gives which of the tests it sent
each slot names. Slots hold issue keys, some inside links, so the tool looks only for the keys it sent rather than
stripping the markup. A message without slots is passed on as Zephyr wrote it.

**Who may record results.** Both routes check the project permissions Zephyr Essential adds to Jira,
`ZEPHYR_BROWSE_CYCLE` and `ZEPHYR_EDIT_EXECUTION`, through `ZephyrPermissionManagerImpl`. It checks them only when
Zephyr's own permissions are turned on (`JiraUtil.getPermissionSchemeFlag`); otherwise browsing the project is enough.
Jira's permission list would report `ZEPHYR_EDIT_EXECUTION` as missing for anyone not granted it, even with Zephyr's
permissions off, so the two tools aren't hidden by it. Creating a cycle checks `ZEPHYR_CREATE_CYCLE`, and adding
tests `ZEPHYR_CREATE_EXECUTION`, in the same way, so those tools aren't hidden either. A refusal says what Zephyr needs.

**Reading only reads.** `javap -c` on the read handlers found only reads from Zephyr's managers, and on
`StepResultManagerImpl`, which earlier Zephyr versions used to fill in missing step results on reading, only queries
(`ActiveObjects.find` and `count`).

**How they were checked.** Unit tests check each tool's request, the shape of what it returns, paging, the status
names, both test step answers, the page limit, the cycles with the ad hoc cycle and without the record count, the
folders, the coverage, and the 403 message. For results they check the body sent to each route, a status by name in
any case or by id, replacing, keeping and unlinking defects, a status Zephyr doesn't have, the comment limit, and the
403 message. For cycles they check the body of a new cycle, an answer without an id, the tests added and not added as
read from the job's message (including a link to a host whose name looks like a key, and a key that only starts
like one sent), a message without slots, a job that outlasts the wait, and a job's error. Detection is tested with all ten Jira apps
installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** creating folders, adding the tests a filter finds or copying another cycle's, cloning cycles,
attachments, and the execution workflow (starting, completing and reopening an execution).

## Tempo Capacity Planner

Capacity Planner by Tempo Software, formerly Tempo Planner, Marketplace key `com.tempoplugin.tempo-planner`. Added
in 0.49.0. It was the seventh app chosen from the Marketplace's most popular Data Center apps; see the
[roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Capacity Planner **20.0.02** for Data Center (Marketplace build 7013312, released 2026-11-19) |
| Jira | 10.0 to 11.3, as this build's Marketplace listing gives |
| REST API used | `/rest/tempo-planning/1`, the planning API Tempo documents for Data Center in its published Planner OpenAPI. It comes from the bundled `tempo-plan-core` plugin, which Tempo Timesheets bundles too |
| Tools | 9 in the toolset `tempoplanner_plans`: 5 that read, 3 that change a plan or ask for or record its approval, and 1 destructive one that deletes a plan |
| Detection | `GET /rest/tempo-planning/1/allocation` for one day in 1970 at startup, unless `JIRA_APPS` names the apps to offer. It answers whenever Capacity Planner or Tempo Timesheets is installed, since both serve the planning API; Timesheets uses it to plan time in the calendar |
| Status | Beta: not yet run against a live Capacity Planner instance |

**How the tools were built.** Capacity Planner is an OBR: the `tempo-planner` plugin with Tempo's core, accounts,
teams and `tempo-plan-core` plugins. The planning API is `tempo-plan-core`'s `tempo-planning` module, versions 1 and
2; `javap` on its Jakarta resources gave 48 version 1 routes, the same as in the `tempo-plan-core` that Tempo
Timesheets 20.0.1 bundles. Tempo's published Planner OpenAPI documents `/allocation`, `/allocation/{allocationId}`,
`/plan/search` and `/plan` with the same parameters. The tools use these routes:

| Tool | Request |
|---|---|
| `tempoplanner_getPlans` | `GET /allocation?assigneeKeys&assigneeType&planItemId&planItemType&startDate&endDate`. A person's plans use `assigneeType=user`, a team's `assigneeType=team` with its id; an issue's or project's id comes from Jira first. With none of these, the tool asks for your own plans, by your user key from `GET /rest/api/2/myself` |
| `tempoplanner_getPlan` | `GET /allocation/{allocationId}` |
| `tempoplanner_getPlansForReview` | `POST /plan-approval/plans-for-review` with `{ statusCodes, includePastPlans }`. This route is the one Capacity Planner's approval pages use; Tempo doesn't publish it |
| `tempoplanner_getPlanApprovers` | `GET /plan-approval/reviewers/{userKey}?from&to`, the route Tempo's approval dialog uses |
| `tempoplanner_requestPlanApproval` | `POST /plan-approval/{allocationId}` with `{ reviewerKey, statusCode: 1 }` |
| `tempoplanner_approveOrRejectPlan` | `GET /rest/api/2/myself` for your user key, then `PUT /plan-approval/{allocationId}` with `{ reviewerKey, statusCode }`, 3 to approve or 2 to reject |
| `tempoplanner_updatePlan` | `GET /allocation/{allocationId}`, then `PUT /allocation/{allocationId}` with the plan sent back whole |
| `tempoplanner_deletePlan` | `DELETE /allocation/{allocationId}` |
| `tempoplanner_getCapacity` | `POST /planSchedule/users` with `{ assigneeKeys, startDate, endDate, withPlanItemInfo }` for people, yourself by default; `GET /planSchedule/forTeam?teamId&from&to` for a team as a whole. Capacity Planner's own pages use these; Tempo doesn't publish them |

The answers are `AllocationBean`s, serialized from their getters: `id`, `assignee` (`key` and `type`), `planItem`
(`type`, one of ISSUE, PROJECT, EPIC, VERSION, COMPONENT and SPRINT, with its `key`, `summary` or `name`), `start`
and `end`, `secondsPerDay`, `totalPlannedSeconds`, `commitment`, `description`, `recurrence` (`rule` and `endDate`)
and `planApproval`. `AllocationResource.throwIfInvalidParams` refuses `assigneeKeys` without `assigneeType` and
`planItemId` without `planItemType`, and the handler turns usernames into user keys, so either works. The tools give
hours rather than seconds. A plan's approval has a `statusCode` that `PlanWorkflowStatus.getCode` gives as 0 no
change, 1 awaiting review (created or requested), 2 rejected and 3 approved; the tools name it, with the requester,
the reviewer and the latest message. `getPlansForReview` lists the plans the signed-in user reviews.

**Capacity.** Both schedule routes answer `PlanDayScheduleBean`s, serialized from their fields: `assigneeKey`,
`totalCapacity`, `totalPlannedHours`, `totalAvailability`, `plannedPercentage`, `daySchedules` (each day's `date`,
`requiredSeconds`, `type` and `holiday`) and `planLogs` (each day's `day` and `timePlannedSeconds`). `javap -c` on
`PlanDaySchedule` shows the totals are kept in seconds and divided by an hour, so they are hours, and the planned share
is multiplied by 100, so it is a percent. They count only the days from today on: `calculateTotalCapacity`,
`calculatePlannedTotal` and `calculateAvailability` skip days before today. Availability is each day's required time
less what is planned that day, never below zero (`Math.max`), summed, so an overbooked day doesn't take from another. The tool says so, gives the totals as they are, and gives each day's required and planned hours, summing the
day's plan logs; both dates are `yyyy-MM-dd`. The day types are `WORKING_DAY`, `NON_WORKING_DAY`, `HOLIDAY` and
`HOLIDAY_AND_NON_WORKING_DAY`. The people route takes user keys, not usernames. Both take ISO dates and include the
last day. The tool asks for up to 92 days at a time, so a long period doesn't return thousands of days.

**Changing and deleting plans.** `PUT /allocation/{allocationId}` and `DELETE /allocation/{allocationId}`, which
Tempo's Planner OpenAPI documents, with an `AllocationInputBean` for the change. A change replaces the plan, so
`tempoplanner_updatePlan` reads it first and sends it back whole, with its own assignee, plan item, scope and
recurrence, changing only what was asked. `javap -c` on `Allocation.AllocationBuilder` shows a team's plan is kept as
a `commitment`, a percent of the team, and a person's as `secondsPerDay`, falling back to a commitment; so the tool
takes `percentOfTeam` for one and `hoursPerDay` for the other, and refuses the wrong one. It refuses to change a plan
that spreads a total of hours over its days (`isTotalPlan`), since the builder also reads `totalPlannedSeconds` and
that kind of plan is best changed in Tempo. The `folioId` query parameter, for Tempo's financial plans, isn't sent.
Deleting answers 204 and is destructive, so it is listed only when `TOOLSETS` names the toolset. Tempo's own
planning permissions decide who may change whose plans.

**Approvals.** `PlanApprovalResource` takes a `PlanApprovalInputBean`, `{ reviewerKey, statusCode }`, on
`POST /plan-approval/{allocationId}` to ask for a review and `PUT` to record a decision; `PlanApprovalMapperImpl.fromBean`
refuses a blank `reviewerKey`. `PlanWorkflowStatus.fromCode` reads 1 as requested, 2 rejected and 3 approved.
`PlanApprovalServiceImpl.getStatusForUpdate` checks a decision with `PlannerPermissionService.validateCanApprovePlan`
for the signed-in user, so `tempoplanner_approveOrRejectPlan` sends your own user key as the reviewer. `POST` answers with no
body and `PUT` with the `PlanApprovalBean`, which the tool names as for a plan. Both need plan approval turned on in
Tempo (`checkIfFeatureIsEnabled`). `tempoplanner_getPlanApprovers` lists the people whose team permissions let them
approve the person's plans in the period, today by default, as `UserBean`s.

**Why creating a plan waits.** Tempo's OpenAPI marks a plan's `scope` optional, but `AllocationBuilder.validate`
refuses a plan without a scope type, and the scope (`project`, `team`, `account`, `board`, `folio` or `none`) decides
where the plan is filed and, for a team, whether it is reflected onto the team's members
(`AllocationServiceImpl.isSettingPlanToNewTeamScope`). Choosing it for a new plan needs a live instance to confirm
what Tempo's own pages send, so a change keeps each plan's scope as it is.

**Reading only reads.** `javap -c` on the handlers found only `AllocationService.getAllocations` and
`getAllocation`, `PlanApprovalService.getPlanAllocationsForReview`, and `PlanScheduleService.getPlanDaySchedulesForAssignees`
and `getPlanDayScheduleForTeam`.

**How they were checked.** Unit tests check your own plans by default, a team's plans with a repeating, awaiting plan,
an issue's and a project's plans by their ids, refusing a person with a team, an issue with a project and a period
that ends before it starts, one plan, the review list for each status, and the 403 message. For capacity they check
your own by default with the day's plan logs summed, a holiday, a team as a whole, and refusing people with a team and
more than 92 days. For changes they check a person's plan sent back whole with new hours and dates, a team's plan as a
percent with its recurrence kept, refusing hours on a team's plan, any change to a total plan, no change and a start
after the end, and deleting by id. For approvals they check the reviewers for you by default and for someone in a
period, asking for a review, approving and rejecting by status code with your own key, and the 403 message. Detection
is tested with
every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** creating plans (see above); withdrawing a review request (`DELETE /plan-approval/{allocationId}`); changing a total plan; and plan search by account,
customer or Jira filter (`POST /plan/search`).

## Git Integration for Jira

Git Integration for Jira by GitKraken, formerly by BigBrassBand, Marketplace key `com.xiplink.jira.git.jira_git_plugin`.
Added in 0.49.0. It was the eighth app chosen from the Marketplace's most popular Data Center apps; see the
[roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Git Integration for Jira **6.1.9** for Data Center (Marketplace build 1009621, released 2026-10-14) |
| Jira | 11.0 to 11.3, as this build's Marketplace listing gives |
| REST API used | `/rest/gitplugin/1.0`, which GitKraken documents for Data Center |
| Tools | 9, all read-only, in the toolset `gitintegration_code` |
| Detection | `GET /rest/gitplugin/1.0/repository?short=true&limit=1` at startup, which lists the repositories the user may see; only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live Git Integration instance |

**How the tools were built.** The plugin declares three REST modules, `/rest/gitplugin` versions 1.0 and 2.0 and a
webhook module. `javap` on their Jakarta resources, subpackages included, gave 112 version 1.0 routes and 24 version
2.0 routes. GitKraken's REST API pages for Data Center document the issue routes the same way, with the same answer for
an issue's branches. The tools use these:

| Tool | Request |
|---|---|
| `gitintegration_getIssueCommits` | `GET /issues/{issueKey}/commits?showFiles&offset&limit` |
| `gitintegration_getIssueBranches` | `GET /issuegitdetails/issue/{issueKey}` |
| `gitintegration_getIssuePullRequests` | `GET /issuegitdetails/issue/{issueKey}/pullRequest` |
| `gitintegration_getRepositories` | `GET /repository?projectKey&short=true&offset&limit` |
| `gitintegration_getCommit` | `GET /commit-info?repoId&revision`, then `GET /commit-info/files?repoId&revision&skip&count` |
| `gitintegration_getRepositoryBranches` | `GET /repository/branches?repoId` |
| `gitintegration_getIssueTags` | `GET /issuegitdetails/issue/{issueKey}/tag?tagsPerRepository` |
| `gitintegration_getIssueBuilds` | `GET /issuegitdetails/issue/{issueKey}/builds` |
| `gitintegration_getIssueDeployments` | `GET /issuegitdetails/issue/{issueKey}/deployments` |

The answers:
- An issue's commits are the app's public `api.thirdparty.model.Commit`s, from `CommitService.getCommitsForUser`, in a
  `PaginatedResponse` with `items`, `total`, `offset`, `limit` and `hasMore`. Each has a `revision`, `message`,
  `createdAt` (`DefaultCommitService` multiplies JGit's commit time in seconds by 1000, so it is milliseconds),
  `author` with `name` and `email`, `repositoryId`, whether it is a merge commit, its `branches`, and with `showFiles`
  its `files` with `linesAdded` and `linesDeleted` and whether each was added or deleted. The tool reads the boolean
  fields under either JSON spelling (`isAdded` or `added`).
- An issue's branches come in an `IssueWebPanelInfo` with the `commitCount` and, by repository (`repoId`,
  `repoName`), each branch's `name`, how many commits it is `ahead` of and `behind` the main branch, and its
  `externalUrl`. `notAllPermissions` says some repositories are hidden from the user.
- An issue's pull requests (GitHub, Bitbucket, Azure DevOps) and merge requests (GitLab) come in a `MergeRequestsInfo`
  with a `pullRequests` and a `mergeRequests` group, each with `items`: `id`, `state`, `title`, `description`,
  `baseBranch`, `compareBranch`, `url`, `repository`, `author` and `reviewers`. The tool gives both kinds together and
  cuts a description at 1,000 characters.
- Repositories are the app's `publicmodels.Repository`, which also carries credentials: `password`, `pat`, and GitHub
  App secrets and keys. The tool asks for the short form and keeps only the id, name, group, origin, main branch,
  hosting service, whether it is disabled, and when it was last indexed, and cuts any user name and password out of
  the origin URL. `RepositoryResource` lists the repositories the user may see in each project
  (`GitPluginPermissionManager.getRepositoriesForProject`).

- One commit is `CommitInfoResource`'s: `GET /commit-info` answers `{ commit }`, a `CommitInfo` with `revisionId`,
  `commitMessage`, `commitTimeIso`, the author's display name, user name and email, `repoId` and `commentsCount`; and
  `GET /commit-info/files` answers `{ files }`, the same `FileInfo` line counts as above, from `skip` for `count`.
  Both check `GitPluginPermissionManager.checkDiffPermissions`, so they need the app's permission to view a
  repository's code. The files carry line counts, not the diff itself.
- A repository's branches and tags come in a `BranchesResponse` with the `mainBranch` and `branchPairs` and
  `tagPairs`, each a `branch` name and its `commitId` (the commit time is `@XmlTransient`). A repository can have
  thousands, so the tool can keep only names containing some text, gives the totals, and lists up to 100 of each, or
  as many as asked up to 500.
- An issue's tags come in a `TagsInfo` with `tags`, each a `publicmodels.Tag` (`name`, `commitId`, `repoId`,
  `repoName`, `commitDate`, `creationDate`, `message`, `committerName`), up to `tagsPerRepository` a repository, with
  `moreTagsCount`. A `calculationError` is reported as an error.
- An issue's builds and deployments come from `IssueGitDetailsFacade.getDetails` as a `GijDetailsBean`: `builds`
  (`BuildBean`: `displayName`, `buildNumber`, `state`, one of PENDING, IN_PROGRESS, SUCCESSFUL, FAILED, CANCELLED and
  UNKNOWN, `url`, `created`, `updated`, the `headCommit`, and `references` to the branches built) or `deployments`
  (`DeploymentBean`: `displayName`, `state`, which can also be ROLLED_BACK, `url`, `lastUpdated`, the `pipeline`, and
  the `environment` with its `type`, one of PRODUCTION, STAGING, TESTING, DEVELOPMENT and UNMAPPED), with the
  `repositories` they name by id. Those are `RepositoryV2`s, which carry credentials, so the tools read only their
  `displayName`. The times are `long`s whose unit the bytecode doesn't settle, so the tools read one below 10^12 as
  seconds and a larger one as milliseconds; every time after 2001 in either unit falls on the right side.

**Reading only reads.** `javap -c` on the handlers found only reads: `CommitService.getCommitsForUser`,
`IssueGitDetailsService.getBranches`, `getMergeRequests` and `getTags`, `IssueGitDetailsFacade.getDetails`, `getRepositoriesForProject`, the JGit commit
lookups behind `CommitInfoResource`, and `BranchHelper.listBranchPairs` and `listTagPairs`.

**How they were checked.** Unit tests check each tool's request, a page of commits with dates and changed files, a
merge commit and a deleted file under the other JSON spelling, the branches answer as GitKraken documents it, pull and
merge requests together with a long description cut, repositories with no credentials left in them or their origin
URL, and the 403 message. For the second phase they check one commit with a page of files, a commit without files, a
revision that isn't a hash refused before calling the app, branches and tags filtered and cut with their totals, an
issue's tags, and the app's own tag error. For builds and deployments they check each answer with its repository named
and no credentials, and a time in seconds. Detection is tested with every Jira app installed, with only some of them, and with
`JIRA_APPS`.

**Not covered yet:** a commit's diff text; creating branches and pull requests; linking a commit to issues; and the repository and
integration settings, which are for administrators.

## Inbox for Jira

Inbox for Jira by Rixter, Marketplace key `com.inboxforjira.inbox`, an in-app notification inbox. Added for
[#90](https://github.com/tekthar/atlassian-data-center-mcp/issues/90), from the team's live testing.

| | |
|---|---|
| Built from | Inbox for Jira **6.1.1** for Data Center (Marketplace build 310001510, released 2026-11-19) |
| REST API used | `/rest/inbox/1.0`, the one Inbox's own menu calls; Rixter doesn't publish it |
| Tools | 7 in the toolset `inbox_messages`: 3 read, 4 write |
| Detection | `GET /rest/inbox/1.0/message/count/unread` at startup, which answers the user's unread count and changes nothing; only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Run against | Inbox for Jira **6.1.1** on Jira Software Data Center **11.3.13**, on 2026-11-30, as a Jira administrator and as an ordinary user, each with a personal access token. See [Live run](#inbox-live-run) |
| Status | Stable: all 7 tools run against a live instance |

**How the tools were built.** `javap` on the plugin's five Jakarta REST resources gave 21 routes, more than the 14 in
#90. Among them is the list the issue was looking for: `GET /message/list/{page}`, which Inbox's menu calls. The
tools use these:

| Tool | Request |
|---|---|
| `inbox_getUnreadCount` | `GET /message/count/unread` |
| `inbox_openInbox` | `GET /message/list/{page}` |
| `inbox_getIssueMessages` | `GET /message/inactive/{issueId}` |
| `inbox_markRead` | `POST /message/{id}/read?flag`, or `POST /message/markallread` |
| `inbox_setReminder` | `POST /reminder/{issueId}?in&dateTime&text` |
| `inbox_getReminder`, `inbox_deleteReminder` | `GET` and `DELETE /reminder/{issueId}` |

What the bytecode shows, and the tools follow:
- **Opening the inbox marks every message read.** `InboxController.getList` builds the page of cards, then calls
  `markAllAsRead` when the user's "on open" setting is `MARK_AS_READ`, which is Inbox's default. So
  `inbox_openInbox` is a write tool. It reports `markedAllRead` from the page's `base.menuAction`, and
  `unreadBeforeOpening` from the cards, which were read before the marking. `inbox_getIssueMessages` reads one issue's
  messages through `getAllCardsForIssue` and marks nothing.
- **Marking one message changes a setting.** `markAsRead` switches the user's "on open" setting to stay unread
  whenever it was mark as read, before it marks the message, read or unread. Inbox's own menu does the same, and
  `inbox_markRead` says so. Marking everything read leaves the setting alone.
- **Messages are the menu's cards** (`InboxCard`): `id`, `type` (such as `COMMENTED`, `ASSIGNED_TO_YOU` or
  `REMINDER`), `opened` (the message's read flag), `actor`, `issue` with its key and status, `timeAgo`, and `header`
  and `text` as HTML. The tools give the HTML as plain text. A page is 25 cards from page 0, and comes with the
  starred messages, due reminders and pending JSM approvals.
- **Reminders** take Inbox's own time expression in `in` (`TimeUtils`: a number and `m`, `h`, `d`, `w` or `M`, for
  minutes, hours, days, weeks and months) or epoch milliseconds in `dateTime`, and need the user to browse the issue.
  Routes take the numeric issue id, which the tools look up from the key. `GET /reminder/{issueId}` answers the pending
  reminder as Inbox stores it (`text`, `triggerDate`), or an empty 200.
- **Sending messages to other people is left out.** `POST /notification/message/{userName}` and `/notify/{userName}`
  notify someone on the caller's behalf, as #90 asked.

**How they were checked.** Unit tests check each tool's request, the plain text of the cards, `markedAllRead` under
both settings, the refused combinations of `inbox_markRead` and `inbox_setReminder`, a reminder in a while and at a
time, an empty reminder answer, and the 403 message. Detection is tested with Inbox installed and not.

<a id="inbox-live-run"></a>**Live run (2026-11-30).** The bundled server was started over stdio against Inbox 6.1.1, and
every tool was called the way an MCP client calls it, with a notification that another user's change to an issue put in
the administrator's inbox.

- The unread count, the inbox, which marks everything read as opening it does, and an issue's messages were read.
- A message was marked unread and the count went back to 1; marking all read brought it to 0.
- A reminder was set in 2 hours with a note, and another for a date and time with its offset; both were read back
  with their due time in UTC, one deleted, and an issue without one answered none. A reminder with neither `in` nor
  `at` was refused before calling Inbox.
- An ordinary user read their own count and reminders.

No bug came out of the run.

**Not covered yet:** starring messages, deleting messages, and voting on or watching an issue from a message. How
Inbox serializes a stored reminder, a Jira Active Objects entity, needs a live run.

## Assets

Assets, the configuration management database (CMDB) that comes with Jira Service Management Data Center, formerly
Insight by Riada. Plugin key `com.riadalabs.jira.plugins.insight`. Added in 0.49.0 for
[#82](https://github.com/tekthar/atlassian-data-center-mcp/issues/82), from the team's live testing.

| | |
|---|---|
| Built from | Assets **21.3.13-REL-0001** (`insight-21.3.13-REL-0001.jar`), the build bundled with Jira Service Management **11.3.13**, read from the JSM 11.3.13 Data Center download |
| Jira | Jira Service Management 11.3, which bundles it. Assets isn't sold on its own for Data Center any more; the Marketplace's last Insight build for Data Center is 8.11.2, from 2023 |
| Run against | Assets **21.3.13** on Jira Service Management **11.3.13**, on 2026-11-30, as a Jira administrator and as an ordinary user, each with a personal access token. See [Live run](#assets-live-run) |
| REST API used | `/rest/assets/1.0`. Assets serves the same routes at `/rest/insight/1.0`, which it marks deprecated |
| Tools | 9: 3 that read in the toolset `assets_schemas`, and 4 that read and 2 that create and update objects in `assets_objects` |
| Detection | `GET /rest/assets/1.0/objectschema/list` at startup, which lists the object schemas the user may see; only a 404 means Assets isn't there, so a Jira without Jira Service Management doesn't offer the tools. `JIRA_APPS` can name the apps to offer instead |
| Status | Stable: all 9 tools run against a live instance |

**How the tools were built.** The plugin declares four REST modules over the same `com.riadalabs` resources:
`/rest/assets/1.0`, `/rest/insight/1.0` and two for the service desk portal. `javap` on its Jakarta resources gave 320
routes under `/rest/assets/1.0`, and on the beans in `insight-core-model-21.3.13-REL-0001.jar` the fields each answer
carries. Atlassian's published Assets REST reference pages for Data Center answered 404 when this was built, so the
routes were checked against the live run in #82 instead. There, `objectschema/list`, `objectschema/{id}/objecttypes/flat`,
`objecttype/{id}/attributes` and `aql/objects` answered 200 on Assets 21.3.13, with `totalFilterCount` and
`objectEntries` as the bytecode gives them. The tools use these:

| Tool | Request |
|---|---|
| `assets_getSchemas` | `GET /objectschema/list` |
| `assets_getObjectTypes` | `GET /objectschema/{id}/objecttypes/flat`. The route's own `query` matched no type on Assets 21.3.13, not even by its whole name, so the tool matches names itself, ignoring case |
| `assets_getObjectTypeAttributes` | `GET /objecttype/{id}/attributes` |
| `assets_searchObjects` | `GET /aql/objects?qlQuery&objectSchemaId&page&resultPerPage&includeAttributes=true&includeTypeAttributes=true` |
| `assets_getObject` | `GET /aql/objects?qlQuery=objectId = {id}` (or `Key = "{key}"`)`&resultPerPage=1&includeAttributes=true&includeTypeAttributes=true`, then `GET /aql/objects?qlQuery=object HAVING outboundReferences(objectId = {id})&resultPerPage=25` |
| `assets_getObjectTickets` | `GET /aql/objects` to find the object as above, then `GET /objectconnectedtickets/{id}/tickets?limit`, asking for one more than the limit to tell whether there are more |
| `assets_getObjectHistory` | `GET /aql/objects` to find the object as above, then `GET /object/{id}/history?asc=false&abbreviate=true` |

The answers:
- Object schemas come as `{ objectschemas }`, each an `ObjectSchemaEntry` with `id`, `name`, `objectSchemaKey`,
  `status`, `description`, `created`, `updated`, `objectCount` and `objectTypeCount`.
- Object types come as a flat list of `ObjectTypeEntry`: `id`, `name`, `description`, `parentObjectTypeId`,
  `objectCount` and whether the type is abstract.
- Attributes are `ObjectTypeAttributeEntry`s. `type` is the ordinal of `ObjectTypeAttributeBean.Type`: default,
  object reference, user, Confluence page, group, version, project, status. The tool names it, along with the value
  type of a default attribute (`defaultType`: Text, Integer, Select and so on), the object type a reference points to
  and the kind of reference. It also says whether the attribute is required (`minimumCardinality` above 0), takes many
  values (`maximumCardinality` other than 1), is unique, or is the label.
- An AQL search is an `ObjectListResultEntry`: `objectEntries`, `objectTypeAttributes` with
  `includeTypeAttributes`, `totalFilterCount`, `pageNumber` and the rest. Each object is an `ObjectEntry` with `id`,
  `objectKey`, `label`, `objectType`, `created`, `updated` and `attributes`, each an `ObjectAttributeEntry` whose
  `objectAttributeValues` hold a `value` and `displayValue`, or a `referencedObject`, `user`, `group`, `status`,
  `project`, `version` or `confluencePage` by the attribute's type. The tools name each attribute from the type
  attributes, and give a reference as the object's key and label, a user by display name only, a status, group or
  version by name, and a project by key. A user's `emailAddress` and other fields are never passed on. A page is 25
  objects unless asked, and at most 50.
- An object's issues come as `{ tickets, allTicketsQuery }`: each `TicketEntry` has `key`, `title`, `status`, `type`
  and `priority` names, `created`, `updated`, and `reporter`, which `TicketConverter` sets to the reporter's Jira
  user key, so the tool gives it as `reporterKey`. `allTicketsQuery` is URL-encoded JQL for the unresolved ones,
  `( Resolution IS EMPTY ) AND ( cf[…] IN ("<label> (<key>)") )`; the tool decodes it and gives it as `unresolvedJql`.
- History comes as a list of `ObjectHistoryEntry`: the `actor` (a `UserEntry`, given by display name only),
  `affectedAttribute`, `oldValue`, `newValue`, `created` and `type`, 0 when the object was created, which the tool
  gives as `event: "created"`, and 2 when an attribute changed.
- The system attributes, `Key`, `Created` and `Updated`, repeat an object's own key and dates in the instance's
  display format, so the tools leave them out of its attributes, and mark them `system` in a type's attributes rather
  than required. A value is given as its `value`, ISO 8601 for dates, rather than its `displayValue`, such as
  `30/Nov/26`.

**Reading only reads.** `GET /object/{id}`, the obvious way to read one object, calls
`ObjectHistoryService.storeObject(user, id)` before answering, which records the object in the user's recently viewed
objects. So the tools read one object through `GET /aql/objects` instead. `javap -c` on the handlers the tools call
found only reads: `IQLParser.parse` and `ObjectService.loadObjectResult` behind AQL search,
`ObjectSchemaService.findObjectSchemas` and the object and object type counts, `ObjectSchemaService.loadObjectSchema`
and the object types under it, `ObjectTypeAttributeService.findObjectTypeAttributes`,
`ObjectTicketService.findTicketsForObject`, and `ObjectService.findObjectHistory` after a private `loadObject` that
only loads.

**Creating and changing objects.** `assets_createObject` sends `POST /object/create` and `assets_updateObject`
`PUT /object/{id}`, each with `{ objectTypeId, attributes: [{ objectTypeAttributeId, objectAttributeValues: [{ value }] }] }`.
A `PUT` changes only the attributes it names, and an empty value list clears one. Values are strings, and Assets wants
ids and keys where people use names: a referenced object by key, a person by user key, and a status by its status type
id, one the attribute allows; Assets 21.3.13 answered 500 to a status name. So the tools take attribute values by name,
read the type's attributes from `GET /objecttype/{id}/attributes`, look people up by username or user key, and look
statuses up in `GET /config/statustype`, the global list and the schema's own. They refuse an attribute the type
doesn't have, naming those it does, and the system attributes. Assets keys its refusals by attribute id,
`rlabs-insight-attribute-83`, and the tools name the attribute instead. Assets answers a create without the object's
values, so the tool reads the new object back. The writes are ungated: Assets decides who may change a schema's
objects with its own roles, which Jira's permission list doesn't report.

**How they were checked.** Unit tests check each tool's request and query, and the schema, object type and attribute
answers, with attribute types and cardinality named. AQL search is checked a page at a time, with the total and the
next page, attribute values named from the type attributes, references, users and statuses, and no email address,
user key or avatar left in. A page over 50 is refused before calling Assets. One object is read by key and by id
through AQL and never through `GET /object/{id}`, with the objects that reference it, and still answers when that
second search fails. An object that isn't found, and a value that is neither a key nor an id, are both reported.
The checks also cover an object's issues with their decoded JQL and whether there are more, its history newest first
with who made each change and its creation, the system attributes left out and dates as ISO 8601, name matching for
object types, and the 403 and 404 messages. For the writes they check the attributes, people and statuses sent by id
and key, the global and schema statuses, clearing with `null`, the refusals before calling Assets, Assets' refusal
named by attribute, and the read back after a create. Detection is tested with every Jira app installed, with only some of them, and with
`JIRA_APPS`.

<a id="assets-live-run"></a>**Live run (2026-11-30).** The bundled server was started over stdio against Assets 21.3.13,
and every tool was called the way an MCP client calls it, on the ITSM sample schema. Objects were created through
Assets' REST API first: an employee, two servers owned by them, and two business services that reference the servers.
Three issues were linked to them through the schema's Assets fields, and a server was changed twice for its history.

- **Schemas and types.** The schema was listed with its counts, its 21 object types read, and searched by part of a
  name. A type's attributes were read with their kinds, references, options and system attributes. An unknown schema
  and type gave the 404 message.
- **Objects.** AQL found servers, a critical service, and names by `like`, a page at a time with the next page. One
  object was read by key in any case and by id, with what it references and what references it. Invalid AQL gave
  Assets' message, and an unknown key was reported as not found.
- **Issues and history.** An object's linked issues came back with the JQL for the unresolved ones and whether there
  are more; an object with none, empty. The history showed each change and the creation, newest first.
- **Writes.** Servers and a service were created with references, a person by username, a status by name and a date,
  and read back. A server's status, environment and service date were changed, then the date cleared, and the history
  showed each change. A missing required name, an unknown attribute, a system attribute, a status the attribute
  doesn't allow, an unknown status and an unknown select option were each refused with a clear message.
- **Ordinary user.** An ordinary user saw the schema, which the ITSM sample opens to Jira Service Management users.

Two issues came out of the run: [#119](https://github.com/tekthar/atlassian-data-center-mcp/issues/119), fixed, and
[#120](https://github.com/tekthar/atlassian-data-center-mcp/issues/120), the create and update tools.

**Not covered yet:** deleting objects, and linking objects to issues, which `jira_updateIssue` does through the
issue's Assets field; attachments and comments on objects; object type and schema configuration, imports and the Assets custom field settings, which are for
administrators; and the `/rest/assets_servicedesk/1.0` routes the customer portal uses.

## Refined for Jira Service Management

Refined for Jira Service Management by Refined, Marketplace key `com.refinedwiki.jira.servicedesk.refinedtheme`. Added
on 2026-11-29 for [#87](https://github.com/tekthar/atlassian-data-center-mcp/issues/87). Refined replaces the JSM
customer portal with sites and categories across many service desks, so customers find request types through Refined's
structure rather than JSM's portal groups.

| | |
|---|---|
| Built from | Refined for JSM **4.0.13** for Data Center (Marketplace build 1006240, released 2026-11-18) |
| Jira | 11.0 to 11.3, as this build's Marketplace listing gives |
| REST API used | `/rest/refinedtheme-jsd/1.0`, the API Refined's own portal and admin pages use; Refined doesn't publish it |
| Tools | 4, all read-only, in the toolset `refined_portal` |
| Detection | `GET /rest/refinedtheme-jsd/1.0/site` at startup, which lists the sites the user may view; only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Run against | Refined for JSM **4.0.13** on Jira Service Management **11.3.13**, on 2026-11-30, as a Jira administrator and as an ordinary user, each with a personal access token. See [Live run](#refined-live-run) |
| Status | Stable, read-only: all 4 tools run against a live instance |

**How the tools were built.** The plugin declares one REST module, `/rest/refinedtheme-jsd/1.0`. `javap` on its Jakarta
resources gave 155 routes, most of them for themes, layouts, images and settings. None carries a resource filter, so
`javap -c` was read for each route the tools use, to see what it checks:

| Tool | Request | What Refined checks |
|---|---|---|
| `refined_getSites` | `GET /site` | Lists the sites the user may view (`RefinedPermissionManager.getPermittedEntities`) |
| `refined_getCategories` | `GET /category` | Refined administrators get every category; others get the ones they may view |
| `refined_getSiteStructure` | `GET /structure/full` | `StructureManager.getFullStructure` builds the sites the user may view, leaving out the categories, service desks, projects and links they may not see |
| `refined_findInPortal` | `GET /search/request-types?query` or `?requestTypeIds`, with `maxPlainSearch` and `maxSmartSearch`, then `GET /structure/full` | The request types the user may raise, as Refined's portal search finds them by name, plus Jira Service Management's own search |

The answers:
- Sites, categories and their contents are `Structure` beans in one tree: `SITE`, then `SECTION` for categories, which
  may nest, then `ITEM`s by `itemType`. These are `JSD` for a service desk (`dataId` is the service desk id and `key`
  its portal id), `JIRA` for a project (`key` is the project key) and `LINK` for a link. A link is a `Link`, whose `url`
  is its target. Refined gives sites, categories, service desks and projects a portal path such as
  `/plugins/servlet/desk/site/{key}`. Each bean also carries its theme, layout, and view and admin permissions (group and
  user names). The tools leave those out.
- Sites have `globalJsdSite`, Refined's default site; the tools mark it `default`.
- The request type search answers `{ result: [{ searchScore, requestType }] }`. Each request type has its `id`,
  `requestTypeName`, `description`, `portalId`, `portalName` and `groups`. It adds up to `maxSmartSearch` matches from
  Jira Service Management's search to the first `maxPlainSearch` name matches. The tool asks for up to 10 of each by
  default, removes repeats, and matches each request type to the tree's service desks by portal id. So a request type
  is placed wherever its service desk is.

**Reading only reads, with one exception Refined builds in.** The handlers read `SiteManager.getSites`,
`CategoryManager.getCategories`, `StructureManager.getFullStructure` and `RequestTypeSearchHelper`. When it builds the
tree, Refined gives the default site an item for each service desk that has none yet. It does the same when its own
portal is opened. The tools don't call `GET /structure/reset`, a GET route that resets the structure for Refined
administrators, or any other route that changes anything.

**How they were checked.** Unit tests check:
- each tool's request;
- that sites and categories come without themes or permissions;
- the default site and empty categories;
- the tree with a category holding a service desk and a link, and a project at the top of a site;
- choosing a site by key or name in any case, and the message naming the sites you may view;
- a request type search with repeated results removed and its service desk found on two sites;
- a request type without a place;
- one request type by id with the limit;
- finding by service desk id, project key and name;
- the check for exactly one criterion;
- the 404 and 401 messages.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

<a id="refined-live-run"></a>**Live run (2026-11-30).** The bundled server was started over stdio against Refined 4.0.13,
and every tool was called the way an MCP client calls it, on the Help Center site with a service desk and two
categories made through Refined's API.

- The site was listed and read with its service desk, by key and by name; an unknown site was reported with the sites
  there are. Refined lists a category only once it holds something, so the two empty categories were not listed.
- Request types were found by words ("laptop", "new account") and by id, each with its service desk, groups and where
  the portal shows it; words that match nothing gave none. Places were found by service desk id and by name.
- An ordinary user saw the site, and Refined refused the request type search for a portal they may not view.

[#128](https://github.com/tekthar/atlassian-data-center-mcp/issues/128) came out of the run and was fixed: Refined 4
answers the request type search with a bare list, which the tool read as no results, and refuses a portal the user may
not view with a 500, which the tool now explains as a refusal.

**Not covered yet:** what customers see on a site's pages (layouts, announcements, recommended links), Refined's
request lists, and changing sites, categories, themes or layouts, which is an administrator's design work.

## Time to SLA

Time to SLA by Appfire, formerly by Snapbytes, Marketplace key `plugin.tts`. Added in 0.49.0, for
[#84](https://github.com/tekthar/atlassian-data-center-mcp/issues/84); see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Time to SLA **12.1.1** for Data Center (Marketplace build 100911006001002320, released 2026-11-24) |
| Jira | 11.0 to 11.3, as this build's Marketplace listing gives (11.0.0 to 11.3.14) |
| Run against | Time to SLA **12.1.1** on Jira Software Data Center **11.3.13** with Jira Service Management, on 2026-11-30, as a Jira administrator and as an ordinary user, each with a personal access token. See [Live run](#time-to-sla-live-run) |
| REST API used | `/rest/tts-api/1.0`, which Appfire documents on its [REST APIs](https://support.appfire.com/space/TTS/46662426/REST+APIs) page and in its Postman collections |
| Tools | 5, all read-only, in the toolsets `tts_issue_slas` and `tts_configuration` |
| Detection | `GET /rest/tts-api/1.0/sla/timeToSla/TTS-0` at startup, the Time to SLA field of an issue that can't exist, which the app answers with 200 and `success: false` before checking any permission, so it works for every user; only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Stable, read-only: all 5 tools run against a live instance |

**How the tools were built.** The plugin declares one REST module, `/rest/tts-api` version 1.0, with no package list.
`javap` on its Jakarta resources, subpackages included, gave 52 resource classes and 267 routes. The 66 in the
`service.rest.external` package are the ones Appfire documents; the tools use those and the SLA history route, which
Appfire documents too:

| Tool | Request |
|---|---|
| `tts_getIssueSlas` | `GET /sla/issue/{issueKey}?slaId` |
| `tts_findIssueSlas` | `GET /sla/issue?jql&slaId&index&max` |
| `tts_getIssueSlaHistory` | Jira's `GET /rest/api/2/issue/{issueKey}?fields=summary` for the issue id, then `GET /sla-history-new?issueId&slaId` |
| `tts_getSlaDefinitions` | `GET /sla-configurations` or `GET /sla-configurations/{slaId}`, then Jira's status, project and priority lists and Time to SLA's `GET /calendars` for names. Where `/sla-configurations` isn't served (404), `GET /sla/allSlas` or `GET /sla/{slaId}` |
| `tts_getCalendars` | `GET /calendars`, or `GET /calendars/{calendarId}?shared=true` |

The answers:
- An issue's SLAs are the app's `IssueSlaDetailsDto`: `slaStatus`, one of `STILL` (which Appfire's page also calls
  RUNNING), `SUCCESS`, `EXCEED`, `INACTIVE` and `INVALID`; the `started`, `paused`, `finished` and `inCriticalZone`
  flags; ISO dates (`startDate`, `targetDate`, `endDate`); and durations in seconds of working time (`slaValue`,
  `workingDuration`, `remainingDuration`, `overdueDuration`, `pausedDuration`). The tools give one state (running,
  paused, not started, met, breached or invalid), mark a running or paused SLA in the critical zone as at risk, and
  give durations in hours and minutes, since a day in the goal (`slaValueAsDurationString`) is a business day of
  `businessDayHours`. Without `slaId` the route answers a list; with it, one SLA, or 204 when that SLA has no data on
  the issue, which the tool reports as none. An issue or SLA it can't find is a 400 with `{ message }`, passed on.
- A JQL search answers `totalIssues`, `start`, `end`, `nextStart` and `slas`, a page of up to 100 issues (`max` counts
  issues, and each can have several SLAs). `pagesCount` is wrong, as Appfire's page says, so the tool pages with
  `end`. It counts the page's SLAs by state, and can keep only some states; the counts still cover the whole page.
  The search runs as the user, so it finds only issues they may see.
- An SLA's history is the app's `SlaHistoryDto`: `slaState` with the start, end and goal conditions as Time to SLA
  words them ("Entered in 'In Progress' status"), its progress and its durations (`java.time.Duration`, in seconds), and
  `slaEventDtos`, each an event (START, PAUSE, RESUME, CRITICAL_ZONE, BREACHED, STOP, RESET, INVALIDATE,
  ISSUE_CREATED) with who, when, the timer's state after it and the elapsed, paused and overdue time so far. The route
  takes the issue id only, so the tool looks it up first. It needs the app's permission to see the SLA history tab.
  It answers `null` for an SLA that doesn't apply to the issue, which the tool reports as no history.
- SLA definitions are the app's `SlaConfiguration`, from `/sla-configurations`: a `name`, `projectIds`, `jql`,
  `workflow`, `calculationMethod` and `criticalThresholdPercentage`; `eventRules`, each an `eventType` (START, STOP,
  PAUSE, RESUME, RESET, INVALIDATE) with a `context` typed by `type`: `DATE_FIELD` or `DATE_TIME_FIELD` with a
  `fieldId`, `FIRST_COMMENT` with `visibility` and `userFilterType`, or `CHANGE_HISTORY` with `fieldKey`,
  `fieldChangeType` and `values`; `intervalRules`, PAUSE_ON or COUNT_ON while a `FIELD_CONDITION` holds; and `goals`,
  each a `goalType` (`FIXED_DURATION` with `context.duration`, or a field) with its own `calendarId` (none for 7x24),
  `priorityIdList`, `jql` and `enabled`. The tool gives the start, stop, pause and reset rules and each goal with its
  calendar, statuses, projects and priorities by name. Time to SLA 12.1.1 still serves the older `/sla` routes, but
  they describe these SLAs as `goalType: "EMPTY"` on 7x24, without rules or goals, and by id even without a name
  ([#122](https://github.com/tekthar/atlassian-data-center-mcp/issues/122)); the tool reads them only where
  `/sla-configurations` answers 404. There, the older `SlaRepresentation` is read: the clock starts and stops on statuses
  (`originStatusId`, `targetStatusId`), date fields or comments, as `slaOriginType` and `slaTargetType` say;
  `pauseSlaArray` lists the statuses that pause it (`TtsSlaPause.getStatusId`), and `projectIds` the projects. The
  tool names the statuses and projects from Jira, keeping the ids when Jira won't list them. The calendar is
  `calendarId` (`workingTimeId` in Appfire's older examples), null for 7x24; `notMuchTime` is the percentage of the
  goal after which an SLA counts as at risk. Both routes need the app's View SLA permission.
- Calendars are the app's `CalendarRestDto`: `zoneId`, `businessDayType` (AUTOMATIC, or CUSTOM with
  `businessDayDuration`), `businessDays` by day of the week with `businessHours` intervals, and `holidays` and, with
  `shared=true`, `sharedHolidays`, each with `wholeDays` and `halfDays`. A holiday has a `name`, a `date` and whether
  it is `recurrent`; a half day's `workingInterval` is the part still worked. The routes need the app's View calendar
  permission; Appfire's Postman collection shows the 401 that refuses it.

**Reading only reads.** The tools use only GETs that Appfire documents as reads. `javap -c` on the SLA handlers shows
lookups (`IssueManager.getIssueObject`, `IssueSlaService.getIssueSlaForIssueAndSlaKey`, `SearchService`); the
calendar service's methods are obfuscated, so the bytecode can't name what they do, and Appfire's documentation is the
reference there. `GET /sla/regenerate/{issueKey}` is a GET that rebuilds an issue's SLA data, so it is left out with
the other writes.

**How they were checked.** Unit tests check each tool's request, issue SLAs as Appfire documents them (running and at
risk, met, breached with overdue time, paused outside working hours), one SLA answered alone and an SLA with no data,
the app's 400 for an unknown issue, issue keys refused before calling, a JQL page with counts by state and the next
index, the state filter and the last page, more than 100 issues and unknown states refused, an SLA's history with the
issue id looked up and its events, a paused clock read from the events, SLA definitions with status and project names
(statuses, a date field and a comment as conditions, a calendar id under either name, 7x24), ids kept when Jira won't
name them, one definition without a project lookup, the app's `success: false` answer, the 401 message, definitions
from `/sla-configurations` with their rules, pauses, resets and goals named, the fallback to `/sla` on a 404 and not on a
refusal, a reason sent as a bare list, an SLA without history, a calendar
with its working hours and sorted holidays, shared and half days included, the calendar list, and a calendar's 404.
Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

<a id="time-to-sla-live-run"></a>**Live run (2026-11-30).** The bundled server was started over stdio against Time to SLA
12.1.1, and every tool was called the way an MCP client calls it. A business calendar was created first, Sunday to
Thursday 08:00 to 17:00 in Asia/Riyadh with a yearly holiday, and two SLAs on a service desk project, through
`POST /sla-configurations` as Time to SLA's own editor saves them: a 4-hour response time on that calendar, from
Created to the first public comment, and a 1-minute goal on 7x24. Time to SLA's own import of the project's JSM SLAs
failed on Jira Service Management 11.3: its calendar step found no JSM calendars to map.

- **Issue SLAs.** Issues were read with a breached SLA with its overdue time, a running one whose deadline moved to
  the next working morning because the issue was created outside working hours, and a met one stopped by a public
  comment. One SLA by id, an issue without SLA data, and an unknown issue were each reported.
- **Across issues.** A JQL search counted the page's SLAs by state, kept only breached ones a page at a time with the
  next index, and kept one SLA's running and at-risk ones; a project with no issues gave none.
- **History.** One SLA's history gave its conditions as Time to SLA words them and its events, from creation through
  the critical zone to the breach; an SLA that doesn't apply was reported as no history.
- **Configuration.** The SLA definitions were listed, read by id and found by part of a name, each with its rules and
  goals; an unknown id gave Time to SLA's reason. The calendar was listed and read with its holiday; an unknown one gave
  the 404 message.
- **Ordinary user.** An ordinary user read issue SLAs; the definitions and calendars were refused with the permission
  each needs.

[#122](https://github.com/tekthar/atlassian-data-center-mcp/issues/122) came out of the run and was fixed.

**Not covered yet:** resetting an issue's SLAs (`POST /sla/reset/{issueKey}/{slaId}`) and regenerating their data;
creating, changing and deleting SLA definitions and calendars; the SLA Overview and Time to SLA fields
(`/sla/overview/{issueKey}`, `/sla/timeToSla/{issueKey}`), which repeat an issue's SLAs in other units; notifiers and
SLA reports.

## Advanced Roadmaps

Advanced Roadmaps for Jira, also called Plans, by Atlassian: plugin keys `com.atlassian.jpo` (plans) and
`com.atlassian.teams` (teams). It has shipped with Jira Software Data Center since 8.15, so every Jira Software Data
Center instance has it. It was added in 0.49.0 from [#86](https://github.com/tekthar/atlassian-data-center-mcp/issues/86); see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | The plugins bundled with Jira Software **11.3.13** (`atlassian-jira-software-11.3.13.tar.gz`): `portfolio-plugin-11.3.13.jar`, `team-management-plugin-11.3.13.jar` and `jira-portfolio-11.3.13.jar` |
| Jira | Jira Software 11.3. The public APIs are older, so earlier 10.x and 11.x releases are likely to work, but they weren't checked |
| REST API used | `/rest/teams-api/1.0` and `/rest/jpo-api/1.0`, the app's public APIs, which Atlassian's knowledge base points to for teams; and one read of `/rest/jpo/1.0`, the app's own API, for a plan's issue sources |
| Run against | Advanced Roadmaps bundled with Jira Software Data Center **11.3.13**, on 2026-11-30, as a Jira administrator and as an ordinary user, each with a personal access token. See [Live run](#advanced-roadmaps-live-run) |
| Tools | 6, all read-only, in the toolsets `roadmaps_teams` and `roadmaps_plans` |
| Detection | `GET /rest/teams-api/1.0/heartbeat` at startup. It answers any signed-in user, so only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Stable, read-only: all 6 tools run against a live instance |

**How the tools were built.** The plugin declares three REST modules: `teams-api` and `jpo-api` (both 1.0), and
`jpo` 1.0, which its pages use. Running `javap` on the Jakarta resources gave the public routes. Every public
resource extends `BaseAPIRESTEndpoint`, which serves these:
- `GET /` with `page` (from 1) and `size` (default 100), or with up to 100 `ids`. Mixing the two is refused.
- `GET /{id}`.
- `GET /count`.

The answers are JSON arrays of beans. Each bean field is a partial-update `Field<T>`, which Gson writes as the plain
value. The lists filter nothing else, so a search reads the whole list, up to 20 pages of 100. The tools use these
requests:

| Tool | Request |
|---|---|
| `roadmaps_getTeams` | `GET /rest/teams-api/1.0/team?page&size`; with a name, every page of 100 |
| `roadmaps_getTeam` | `GET /rest/teams-api/1.0/team/{id}`, every page of `GET /resource`, then `GET /person/simple?ids` |
| `roadmaps_getPerson` | `GET /rest/teams-api/1.0/person/{id}`, every page of `GET /resource`, then `GET /team?ids`. By user or for yourself, first every page of `GET /person/simple`, with `GET /rest/api/2/myself` for yourself |
| `roadmaps_getPlans` | `GET /rest/jpo-api/1.0/plan?page&size`; with a name, every page of 100 |
| `roadmaps_getPlan` | `GET /rest/jpo-api/1.0/plan/{id}` and `GET /rest/jpo/1.0/plans/{id}` |
| `roadmaps_getHierarchy` | `GET /rest/jpo-api/1.0/hierarchy` and Jira's `GET /rest/api/2/issuetype` |

The answers:
- **Teams.** A `TeamDTO` holds `id`, `title`, `shareable` and `avatarUrl`. It also has a `resources` field, but
  `DefaultTeamAPIService` never fills it, so a team answers without its members.
- **Team members.** Members are `ResourceDTO`s. Each holds one person's place in one team:
  - `teamId`;
  - `person`, with only its `id`;
  - `weeklyHours`;
  - `joinDate` and `leaveDate`;
  - `availability`, a list of periods, each with a `title`, `start`, `end` and `weeklyHours`.

  The resource list can't be filtered by team, so `roadmaps_getTeam` reads it whole. It also gives the summed weekly
  hours of the members who are in the team today.
- **People.** `/person/simple` gives each person's `id`, `title` and `jiraUser`. The Jira user has `jiraUserId`
  (the user key), `jiraUsername`, `title`, `email` and `avatarUrl`. `/person/{id}` adds:
  - `startDate` and `endDate`;
  - `abilities`, which are skills;
  - `absences`, each with `id`, `title`, `start` and `end`.

  The tools leave out emails, avatars and skills.
- **Plans.** A `PlanDTO` has these fields:
  - `title` and `timeZone`;
  - `planningUnit`, which is `PlanningUnit.numericId`: 0 story points, 1 days, 2 hours;
  - `hoursPerDay`, `defaultTeamWeeklyCapacity` and `globalDefaultVelocity`;
  - `weekdayConfiguration`, the working days numbered as `java.util.Calendar` numbers them (Sunday 1 to Saturday 7);
  - `excludedVersions`, which are release ids;
  - `nonWorkingDays`, each with `title`, `start` and `end`;
  - `planTeams`.

  `planTeams` holds the ids of the plan's `PlanTeam` links, not the team ids: `DeepPlan.getPlanTeams` goes through
  `CollectionUtils.getIdsOfList` (JSWSERVER-25274). So the tool gives only how many teams the plan has.
- **Plan sources.** A plan's issue sources are only in the app's own `GET /rest/jpo/1.0/plans/{id}` (`GsonPlan`),
  which checks access with `@PortfolioPlanPermissions`. Each `GsonIssueSource` has a `type` (Project, Board, Filter
  or Custom), a `value` (that source's id) and a `title`. If this read fails, the tool still gives the plan, and says
  why in `sourcesUnavailable`.
- **Hierarchy.** `HierarchyLevelDTO` has `id`, `title` and `issueTypeIds`. The `id` is the level's position in
  `HierarchyConfiguration.getLevels()`, which starts from the bottom: Sub-task, Story and Epic
  (`DefaultHierarchyConfigurationService.getInitialHierarchyConfiguration`). Levels above 2 are above epics. The
  tool lists the levels from the top and names the issue types from Jira's own list.
- **Dates.** All dates are epoch `long`s. The tools read a value below 10^12 as seconds and a larger one as
  milliseconds.

**Permissions.**
- Reading the public teams API needs `PluginPermission.TeamManagementAccess` (`team-mgmt`), which is the "Advanced
  Roadmaps shared team management" global permission (`DefaultTMSecurityChecker`).
- Reading plans and the hierarchy needs the Admin, FullEditor, NonPublishingEditor or Viewer permission
  (`DefaultPlanAwareSecurityChecker.canRead`).
- Reading one plan also needs the VIEW permission on that plan.

**Reading only reads.** The handlers call `BaseAPI.findById`, `findAll` and `PersonAPI.findAllSimple` (through each
`*APIService`'s getters), `HierarchyConfigurationService.getEnrichedHierarchy`, and `PlanService.getPlan` with
`GsonPlan.create`.

**How they were checked.** Unit tests check each tool's requests and answers:
- A page of teams with the next page, and a search by name across two pages.
- A team's members with their hours, availability and leave date, summed over current members, with a future joiner
  left out.
- The 403 message.
- Your own absences and teams, found by your user key, and an unknown username.
- A person by id with no search, and an id and a user given together, which is refused.
- Plans with their estimation unit.
- A plan with sources, team count, excluded releases, working days ordered from Monday, and non-working days.
- A plan whose sources can't be read.
- A missing plan.
- The hierarchy from the top with issue type names, and without names when Jira refuses.
- The plans list's 500 for a page past the last read as an empty page, for a page and a search; an error passed on with
  its message and not its stack trace; a person found by username when the people list gives user keys only; and a
  plan's board, project and filter named from Jira.

Detection is tested with the other apps.

<a id="advanced-roadmaps-live-run"></a>**Live run (2026-11-30).** The bundled server was started over stdio against the
Advanced Roadmaps bundled with Jira Software 11.3.13, and every tool was called the way an MCP client calls it. A shared
team was created through `/rest/teams-api/1.0` with three members, one a Jira user with an availability change and an
absence, one a person with no Jira user, and a plan from a scrum board through the plan pages.

- **Teams.** Teams were listed a page at a time and found by part of a name; a team gave its members' hours, the
  availability change and the current weekly hours. An unknown team gave the 404 message.
- **People.** You, a username, a user key and a person id each gave the person's absences and teams; a user in no team
  and an unknown person were reported.
- **Plans.** Plans were listed and searched, a page past the last gave an empty page, and the plan gave its board by
  name and its team count. The issue hierarchy was read with its issue types.
- **Ordinary user.** An ordinary user read the teams, people, plans and hierarchy; a board they can't see was left
  unnamed.

Four things came out of the run and were fixed in
[#124](https://github.com/tekthar/atlassian-data-center-mcp/issues/124). The plans list answers 500, "Error trying to
find Plans", for a page past the last, the first one too while there are no plans, so the tools read that 500 as an
empty page. Errors came with the whole Java exception, about 75 KB, and are now its type and message. The people list
gives a Jira user by user key only, so a username is looked up first. A plan's sources came as bare ids on 11.3, and are
now named from Jira.

**Not covered yet:**
- the teams in a plan and their plan-specific velocity, capacity and sprints, which only the app's own `POST`
  routes read;
- a plan's releases beyond those it leaves out;
- scenarios, scheduling results and issue data in a plan;
- skills;
- all writes.

## STAGIL Tables and Checklists

STAGIL's table custom field, formerly STAGIL Table Grid, keeps a grid of rows on each issue: acceptance criteria,
deployment checklists, bills of materials, cost breakdowns. A checklist is a table with a checklist column. The rows
live in STAGIL's own storage. Its tools are the `stagil_tables` toolset.

| | |
|---|---|
| App key | `de.stagil.jira.stagil-table-field` |
| Built from | STAGIL Tables and Checklists **4.0.13** for Data Center (2026-11-16), the version on the team's Jira 11.3.13 |
| REST API used | `/rest/stj/1.0/api/table`, STAGIL's public API, and Jira's `/rest/api/2/field` and `/rest/api/2/issue` for the fields and their rows |
| Tools | 8 |
| Detection | `GET /rest/stj/1.0/tableNavigator`, STAGIL's list of its fields, which answers any signed-in user while the app is licensed |
| Run against | STAGIL Tables and Checklists **4.0.13** on Jira Software Data Center **11.3.13**, on 2026-11-30, as a Jira administrator and as an ordinary user, each with a personal access token. See [Live run](#stagil-live-run) |
| Status | Stable: all 8 tools run against a live instance |

The tools find a field by its name or id, and read and write cells by column name.

- `stagil_getIssueTables` lists the STAGIL fields an issue has, each with its columns, their types and the select options still offered.
- `stagil_getTableRows` returns a field's rows with their ids, and the sums STAGIL works out.
- `stagil_getTableHistory` returns a field's change history on the issue.
- `stagil_addTableRow` adds a row.
- `stagil_updateTableRow` changes a row.
- `stagil_checkTableRow` ticks or unticks a checklist item.
- `stagil_copyTableRows` copies rows from one issue to another.
- `stagil_deleteTableRow` deletes a row. It is destructive, so it is listed only when `TOOLSETS` names `stagil_tables`.

All the writes need Edit Issues, and STAGIL also needs the field on the issue's edit screen.

**Two things STAGIL does that the tools allow for.**

- **Changing a row.** STAGIL empties any cell that a save leaves out. `stagil_updateTableRow` therefore reads the row first and sends its other cells back as they were.
- **Select cells.** STAGIL 4.0.13 takes a select's option names, `field-<column>-name`, only as a list, and refuses
  one name on its own as "Wrong type of data for select", as it does a name in another case or one that isn't an
  option. The tools send a list, match names to the column's options in any case, and refuse an unknown name with the
  column's options before calling STAGIL ([#126](https://github.com/tekthar/atlassian-data-center-mcp/issues/126)).
- **The checklist.** A field's checklist is a column its configuration switches on; while it is off, ticking answers
  404, "Can not find the checklist", which the tool explains. Once on, it is listed with the columns.
- **Columns per configuration.** A field's columns belong to its configuration, one per context. When a field has several configurations, the tools use the one whose columns the issue's rows use. When the issue has no rows yet, `stagil_getIssueTables` lists the configurations, and `fieldConfigId` picks one.

**How they were checked.** STAGIL 4.0.13 was downloaded from the Marketplace and read with `javap`:

- `ApiTable`, which serves `/api/table`;
- the custom field type's `getJsonFromIssue`, which writes the rows Jira's issue REST returns;
- the services behind the save, sum, history and copy routes.

The app's code was never run. Unit tests with mocked HTTP check:

- each tool's requests;
- picking the configuration;
- cells by column name, with select options and users by name;
- that an update sends back the cells it doesn't change;
- that an unknown column, a formula column and a missing row are refused before anything is sent;
- select options sent as a list, matched in any case, and an unknown option refused before anything is sent;
- STAGIL's 403 and 404 messages, and the switched-off checklist.

<a id="stagil-live-run"></a>**Live run (2026-11-30).** The bundled server was started over stdio against STAGIL 4.0.13,
and every tool was called the way an MCP client calls it, on a table field with a text, a number and a select column
and the checklist, on a Jira Software project's edit screens.

- **Reading.** An issue's STAGIL fields were listed with their columns and select options, on an issue with rows and
  one without; rows were read by field name and by id; a field that doesn't exist was reported with the fields there
  are.
- **Rows.** Rows were added with text, a number and a select option in any case, changed one cell at a time with the
  others kept, ticked and unticked, copied to another issue, and deleted. An unknown column, an unknown option and an
  unknown row were refused with what there is; copying onto an issue whose field already has rows gave STAGIL's own
  refusal.
- **History.** The field's history gave each add and change with the cells before and after.
- **Ordinary user.** An ordinary user with edit rights read the tables and added a row.

[#126](https://github.com/tekthar/atlassian-data-center-mcp/issues/126) came out of the run and was fixed.

**Not covered yet:**

- the CSV export;
- changing a select column's options, which STAGIL allows only to Jira administrators;
- moving rows;
- STAGIL's templates;
- the service desk portal's tables.

## Rich Filters for Jira Dashboards

Rich Filters for Jira Dashboards by Qotilabs, Marketplace key `com.qotilabs.jira.rich-filters-plugin`. Added for
[#89](https://github.com/tekthar/atlassian-data-center-mcp/issues/89), from the team's live testing.

| | |
|---|---|
| Built from | Rich Filters **4.1.0-jira11** for Data Center (Marketplace build 400010011, released 2026-11-17) |
| REST API used | `/rest/qoti-rich-filters/1.0`, the one the app's own pages and gadgets call; Qotilabs doesn't publish it |
| Tools | 4, all read-only, in the toolset `richfilters_dashboards` |
| Detection | `GET /rest/qoti-rich-filters/1.0/rich-filters/license-status` at startup, which answered `200 {"valid": true}` to a personal access token in #89 and changes nothing; only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Run against | Rich Filters **4.1.0-jira11** on Jira Software Data Center **11.3.13**, on 2026-11-30 and again on 2026-12-01 with every kind of filter configured, as a Jira administrator and as an ordinary user, each with a personal access token. See [Live run](#rich-filters-live-run) |
| Status | Stable, read-only: all 4 tools run against a live instance |

**How the tools were built.** The REST module isn't in `atlassian-plugin.xml` but in `dynamic/modules/rest-jira11.xml`,
over the packages `com.qoti.rf.web.rest.resource` and `com.qoti.rf.fieldindexer.reindex.web`. `javap` on their Jakarta
resources gave 156 routes. #89 had found no route that reads rich filters. `RichFiltersResource`, under
`/rich-filters`, has 77 of them, 24 of them reads. The tools use these:

| Tool | Request |
|---|---|
| `richfilters_searchRichFilters` | `GET /rich-filters/search?q&startAt&maxResults&showTotal=true` |
| `richfilters_getRichFilter` | `GET /rich-filters/{id}` |
| `richfilters_getRichFilterDashboards` | `GET /rich-filters/{id}/dashboards` |
| `richfilters_validateJqlClause` | `GET /rich-filters/validate-jql-clause?jql` |

The answers:
- **A search** is a `RichFilterListBean`, with `results`, `startAt`, `maxResults`, `total` (with `showTotal`) and
  `hasMoreElements`. Each result has an `id` and `name`, the `administrators`, and the base saved filter wrapped with
  whether you may see it.
- **One rich filter** is a `RichFilterOutputBean` with:
  - `jiraFilter`: the base saved filter, with its JQL and owner;
  - `staticFilters`, `dynamicFilters` and `smartFilters`, the smart filters with their `clauses`;
  - `richViews`, `richQueues`, `customValues`, `customRatios` and `timeSeries`.

  The filter beans are written through `@JsonAnyGetter` maps. Each label, name and JQL is a `ValidatedPropertyBean`:
  `input`, the resolved `value`, and an `error` when Rich Filters found it invalid. The tools give the JQL and its
  error, and the views by name. Rich Filters checks JQL when it is saved, refuses invalid JQL then, and keeps the
  result: a clause whose field was deleted later still comes with its `value` and no `error` ([#132](https://github.com/tekthar/atlassian-data-center-mcp/issues/132)).
  `richfilters_getRichFilter` tells the agent to check such a clause with `richfilters_validateJqlClause`. Custom values and time series are counted, not described. Users are given by display name.
- **Reading one changes nothing** unless `updateUsedDate=true` is sent. `getRichFilter` then calls
  `RichFiltersManager.updateRichFilterLastUsage`. The tools never send it.
- **Dashboards** come as `FindDashboardsResultBean`: `dashboards`, each with `id`, `name` and `owner`, and `timedOut`
  when the search was cut short. The tool reports that as `incomplete`.
- **A JQL check** is a `ValidationResultBean` with an `error` when the clause is invalid.

**Not covered:** creating, changing, copying and deleting rich filters and their parts (the other 53 routes), which
are for the people who maintain a dashboard. Also the gadget data routes (`/gadgets/*/load-*`), which compute what a
gadget shows from a gadget's preferences.

**How they were checked.** Unit tests cover:
- each tool's request;
- the search page with a hidden saved filter;
- a rich filter with its saved, static, dynamic and smart filters and a clause Rich Filters marks invalid;
- that reading one sends no `updateUsedDate`;
- dashboards with a cut-short search;
- a valid and an invalid JQL clause;
- the 404 message;
- the page-size limit.

<a id="rich-filters-live-run"></a>**Live run (2026-11-30 and 2026-12-01).** The bundled server was started over
stdio against Rich Filters 4.1.0-jira11, and every tool was called the way an MCP client calls it, on a rich filter
made from a saved filter through the app's own page.

- **Empty.** On 2026-11-30 the rich filter had no filters of its own yet:
  - it was found with and without a name, and read with its saved filter's JQL and owner;
  - its dashboards were listed, none yet, and an unknown id gave the 404 message;
  - a JQL clause was checked as valid, and a broken one answered with Jira's own error;
  - an ordinary user found no rich filters, as the saved filter was private, and the rich filter gave the 404 message.
- **Configured.** On 2026-12-01 the rich filter was filled in through the REST routes the app's own page calls:
  - two static filters, Open and Done;
  - a Priority and a Created dynamic filter;
  - an "Age" smart filter with three clauses;
  - two views, one with columns, and a queue;
  - two Smart Counters gadgets on a new dashboard.

  `richfilters_getRichFilter` gave each with its JQL, and `richfilters_getRichFilterDashboards` found the dashboard
  with its owner.
- **A deleted field.** One clause used a custom field that was then deleted. Rich Filters still lists that clause as
  valid, while `richfilters_validateJqlClause` reports the missing field ([#132](https://github.com/tekthar/atlassian-data-center-mcp/issues/132)).
- **Ordinary user.** Once the saved filter was shared with signed-in users, an ordinary user found the rich filter and
  read all of it. Rich Filters refused them its dashboards with a 403, which the tool explains.

No bug in the tools came out of either run. The docs had said Rich Filters flags JQL that no longer validates, which
[#132](https://github.com/tekthar/atlassian-data-center-mcp/issues/132) corrected.

## Gantt Charts for Structure

Gantt Charts for Structure by Tempo, formerly Structure.Gantt, Marketplace key `com.almworks.structure.gantt`. It adds
a Gantt chart to a structure and schedules its rows: dates, dependencies, the critical path, baselines and resource
leveling. Added in 0.49.0; see the [roadmap](#roadmap) for why it was chosen.

| | |
|---|---|
| Built from | Gantt Charts for Structure **5.1.0** for Data Center (Marketplace build 1003210, released 2026-10-28) |
| Jira | 9.12 to 11.3, as this build's Marketplace listing gives (9.12.0 to 11.3.14). It needs Structure |
| REST API used | `/rest/structure-gantt/public/1.0`, Gantt's public API, for charts, baselines and leveling runs; and Structure's `/rest/structure/2.0/forest/latest` and `/rest/structure/2.0/value` for the schedule, read as Gantt's `gantt.*` attributes |
| Tools | 5, all read-only, in the toolset `gantt_schedules` |
| Detection | `GET /rest/structure-gantt/public/1.0/gantt/?name=mcp-detection` at startup, which lists the charts with that name the user may see, normally none; only a 404 means the app isn't there, and Gantt answers 403 while its license isn't valid. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live Gantt instance |

**How the tools were built.** The plugin declares three REST modules: `/rest/structure-gantt/1.0`, which its own pages
use; `/rest/structure-gantt/public/1.0`, its public API; and `/rest/gantt-structure-checker/1.0`. `javap` on the public
module's Jakarta resources gave 14 routes: charts, baselines and resource leveling, with their changes. The public API
has no route for the schedule itself. The app's own chart data (`/rest/structure-gantt/1.0/export/data` and `/chart`)
sends bars and dependencies as positional arrays meant for its own pages. Gantt also publishes each row's schedule as
Structure attributes (`GanttAttributeProvider`, `GanttAttributeSpecs`), which Structure's documented value API loads.
The tools read the schedule that way. The tools use these:

| Tool | Request |
|---|---|
| `gantt_getCharts` | `GET /gantt/?structureId&name`, or `GET /gantt/{ganttId}` |
| `gantt_getSchedule` | The chart as above, then Structure's `GET /forest/latest` for the rows, and `POST /value` with Gantt's attributes for a page of them |
| `gantt_getBaselines` | The chart, then `GET /gantt/{ganttId}/baseline` |
| `gantt_compareToBaseline` | `GET /baseline/{baselineId}` and its chart, then Structure's `POST /value` with `gantt.start` and `gantt.finish`, now and with `params: { baselineRef: { id } }` |
| `gantt_getLevelingStatus` | The chart, then `GET /gantt/{ganttId}/leveling/` |

The answers:
- **Charts** are `RestGanttChart`s: `id`, `structureId`, `name`, `startDate`, `configId`, `configName`, `createdAt`
  and `creator`. Each structure has at most one chart, its main chart (`GanttChartManagerAdapter`). `GET /gantt/`
  gives a structure's chart with `structureId`, charts with that `name`, or every chart, keeping those whose structure
  the user may view.
- **The schedule** comes from these attributes, in Structure's value formats:
  - `gantt.type`: the bar type, as text;
  - `gantt.start`, `gantt.finish` and `gantt.milestoneDate`: times, in epoch milliseconds;
  - `gantt.duration` and `gantt.totalSlack`: durations, in milliseconds of working time;
  - `gantt.progress`: a number;
  - `gantt.criticalPath`: a boolean;
  - `gantt.schedulingMode`, `gantt.schedulingError` and `gantt.resource`: text.

  They are loaded for the structure's main chart (`GanttIdAwareLoaderProvider.getMainGanttId`). The tool gives ISO
  dates and working hours, and adds each row's key and summary. It can keep only critical rows, rows with a scheduling
  error, or milestones, looking through up to 2,000 rows to do so.
- **Baselines** are `RestBaseline`s: `id`, `ganttId`, `name`, `createdAt`, `creator`, `type` and `params`. With
  `params: { baselineRef: { id } }`, `gantt.start` and `gantt.finish` give a baseline's dates instead of the current
  ones (`ServerBaselineAttributeProvider`, `BaselineAttributeLoaderUtilsKt.extractBaselineId`). The tool subtracts them
  in calendar days, and marks rows that aren't in the baseline.
- **A leveling run** is a `RestLevelingInfo`: `user`, `progress`, `startDay`, `resources` (`key` and `type`) and
  `options`, plus the run's internal `nodeId` and `version`, which the tool leaves out. Gantt answers 404 "There is no
  leveling run for specified gantt" when there is none, which the tool reports as `leveling: null`.

**Reading only reads.** `javap -c` on the handlers the tools call found only reads:
- `GanttChartManagerAdapter.getGanttChartByStructureId`, `getGanttChartsByName`, `getAllGanttCharts` and
  `getGanttChart`, which check the structure's permissions or keep the accessible charts;
- `BaselineManager.getBaselines` and the baseline response;
- `ResourceLevelingManager.getLevelingInfo`;
- `AOGanttManager.getMainGanttId`, which looks the chart up without creating one.

The tools don't call the routes that create, change or delete charts and baselines, or the routes that start, stop or
clear leveling.

**How they were checked.** Unit tests check:
- each tool's requests, including the attributes asked of Structure and the `baselineRef` parameter;
- charts by structure, by id and all, and the 403 message for an invalid license;
- a schedule with ISO dates, working hours, the critical path, a milestone and a scheduling error;
- paging, and finding the structure from a chart id;
- the critical, error and milestone filters;
- a row the user may not read;
- a structure without a chart, and asking for both or neither of `structureId` and `ganttId`;
- a chart's baselines;
- days moved against a baseline, a row not in it, and only the rows that moved;
- an answer from Structure without the params, told apart by order;
- a leveling run, no leveling run, and a chart that isn't there.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:**
- dependencies between rows, with their type and lag, which only the chart data the app's own pages load carries;
- sandboxes;
- charts other than a structure's main chart, which need a feature Tempo turns on;
- resources' capacity;
- changing anything: creating baselines, changing charts, and running resource leveling.

## Email This Issue

Email This Issue by Meta-Inf, Marketplace key `com.metainf.jira.plugin.emailissue`. Teams use it to email customers
and partners from Jira issues and to turn the replies into comments or issues, so the conversation with someone
outside Jira lives in its email log. Added on 2026-11-30; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Email This Issue **10.8.1-GA** for Jira 11.3 (Marketplace build 1006391, released 2026-09-03) and **10.0.7-GA** for Jira 9.4 to 10.7 (build 1006431, released 2026-09-16), the two current lines |
| REST API used | `/rest/jeti/1.0`, whose email routes Meta-Inf documents with OpenAPI annotations in the app, for personal access tokens |
| Tools | 4, all read-only, in the toolset `jeti_emails` |
| Detection | `GET /rest/jeti/1.0/validate/jql` at startup without a query, which answers `true` to any signed-in user and does nothing else; only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live Email This Issue instance |

**How the tools were built.** The plugin declares one REST module, `/rest/jeti/1.0`, over
`com.metainf.jira.plugin.emailissue.rest`. `javap` on its resources gave 138 routes in 35 classes, most of them for the
administration pages: mail connections, mail handlers, templates, webhooks and OAuth. The OpenAPI annotations on
`EmailResource` document six routes for API clients; the tools use the four that read. In 10.8.1-GA the resources
move from `javax.ws.rs` to `jakarta.ws.rs`; the routes, parameters and beans the tools use are otherwise the same in both
lines, and only `processFile`, which the tools don't call, gained a parameter.

| Tool | Request |
|---|---|
| `jeti_getIssueEmails` | `GET /email/query?issueKey&type&source&from&to&limit` |
| `jeti_countIssueEmails` | `GET /email/stat?issueKey` |
| `jeti_getEmailTemplates` | `GET /email/template?issueIdOrKey` |
| `jeti_getFromAddresses` | `GET /email/from?issueIdOrKey` |

The answers:
- **An issue's emails** are Email This Issue's audit log, as `EmailLog` beans. Each has:
  - `subject`, `body`, `to`, `cc`, `bcc`, `from` and `attachments`;
  - `format`, which is `html` or text;
  - `actorUserKey`, the sender's Jira user key;
  - `type`: OUTGOING, INCOMING_ISSUE, INCOMING_COMMENT, INCOMING_AUDIT_LOG_USER or INCOMING_AUDIT_LOG_ADMIN;
  - `source`, how an outgoing email was sent: OPERATION, BULK, EVENT, WORKFLOW, AUTOREPLY, TEST, API or PREVIEW;
  - `date`, the send time's `java.util.Date.toString()`.

  The tool gives an HTML body as plain text, cut to 1,000 characters unless asked for more, and the date as the app
  writes it. `from` and `to` filter by day as `dd/MM/yyyy`, and the app counts the `to` day in full. It caps a query at
  1,000 emails and names no order, so the tool returns at most 100 and says when it reached its limit.
- **The count** is the number of audit log entries of any kind on the issue.
- **Templates** are `TemplateListItemDto`s: `id`, `name`, `description`, `subject`, `labels`, `theme` and the
  template bodies. The primary template for the issue's context comes first. The tool leaves out the bodies, which
  are Velocity templates.
- **Sender addresses** are a `FromAddressModel`: each address with whether it is preselected and where it is set
  (Jira's outgoing mail server, an Email This Issue outgoing connection, or the manual email defaults), and whether
  an outgoing connection is available.

**Permissions.** `javap -c` shows:
- Reading an issue's emails needs `isAllowedToSendIssueInEmail` in the REST resource and then
  `isAllowedToViewAuditLogInIssue` in `EmailServiceImpl`. The OpenAPI text mentions only the second.
- The count needs the audit log permission or the app's administration.
- Templates and sender addresses need the send permission.
- An issue that doesn't exist fails the same check, so it answers 403, not 404.
- Every email route answers 401 while the app's license isn't valid.

**Reading only reads.** The handlers call `EmailService.queryEmailLog`, `queryStatistics`, `getTemplates` and
`getFromAddresses`, which search and load. The tools don't call `POST /email`, which sends, `POST /email/preview`, or
`POST /email/process/{mailAccountId}`, which runs mail handlers.

**How they were checked.** Unit tests check each tool's request and query, an HTML email read as plain text, the issue
key in capitals, dates turned into the app's format, the kind and source filters, text cut short or left out, the
limit, a range whose start is after its end, malformed dates and kinds refused before calling, the 403 and 401
messages, templates with the primary one marked and without bodies, and sender addresses with where each is set.
Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** sending email from an issue and previewing it, which reach people outside Jira; the incoming
mail log and mail handlers, which are for administrators; and email bodies by audit log id
(`GET /auditlog/body/{emailId}`), since the email log doesn't give the ids.

## WBS Gantt-Chart for Jira

WBS Gantt-Chart for Jira by Ricksoft, Marketplace key `jp.ricksoft.plugins.wbsgantt-for-jira`. Teams plan projects
with it as a work breakdown structure on a Gantt chart: issues, epics and versions in a tree, with dates, progress,
baselines and dependencies, scheduled on a working calendar. Added on 2026-11-30; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | WBS Gantt-Chart for Jira **9.20.4.1220** for Data Center (Marketplace build 20261117000010, released 2026-11-17), for Jira 11.0 to 11.3 |
| REST API used | `/rest/wbsgantt/1.0`, the API its chart page uses; Ricksoft doesn't document it |
| Tools | 4, all read-only, in the toolset `wbsgantt_schedules` |
| Detection | `GET /rest/wbsgantt/1.0/status` at startup, which lists Jira's statuses to any signed-in user and changes nothing; only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live WBS Gantt-Chart instance |

**How the tools were built.** The download is an OBR bundle whose plugin, `wbsgantt-for-jira-9.20.4.1220.jar`,
declares one REST module, `/rest/wbsgantt/1.0`. `javap` on its 37 Jakarta resource classes gave 70 routes, 33 of them
reads. None carries a resource filter, and the plugin's two servlet filters only watch Jira's create-issue pages, so a
personal access token is accepted as a browser session is. No vendor documentation for these routes was found, so they
come from `javap` alone. The tools use these:

| Tool | Request |
|---|---|
| `wbsgantt_getSchedule` | `GET /task?filter&node=root&cp`, then `GET /task?filter&node={id}` for rows sent without their children |
| `wbsgantt_getDependencies` | the same, read for one issue |
| `wbsgantt_getCalendar` | `GET /calendar?calendarProject` |
| `wbsgantt_getLinkSettings` | `GET /relationConfig?ganttFilter`, then Jira's `GET /rest/api/2/issueLinkType` for the names |

A chart is named by WBS Gantt's filter parameter (`FilterFactory.createFilter`): `PROJ_<project key>`, a saved
filter's id, `BOARD_<id>` for a WBS Gantt board, or `-1` for your own issues.

The answers:
- **A chart** is a `GanttTaskList`, `{ tasks, message }`, read by `TaskService.getTaskList` from the request's
  `filter`, `node` and `cp`. Each `GanttTask` has its `id`, `key`, `name` and `type` (10 project, 20 version, 30 issue,
  31 ticket template, 32 epic, 40 sub-task); `startDate`, `endDate`, `baselineStartDate` and `baselineEndDate`;
  `percentDone`, `resolved` and `milestone`; `status`, `priority` and `responsible` with their names; `schedulingMode`;
  `alert`, WBS Gantt's warning for a task that is late or hasn't started on time; `amountOfTickets` and
  `amountOfResolvedTickets` on summary rows; `predecessors`; and its children in `tasks`, with `leaf` when it has none.
  The tools give the tree as rows with their level and parent, and fetch the children of a row sent without them
  (`node={id}`), as the chart page does when a row is expanded, up to 40 extra requests.
- **Dependencies** are `DependencyElement`s, `{ from, to, type, lag }`. `from` and `to` are row ids, which the tools
  turn into issue keys. `type` is `DependencyType`'s value: 0 start-to-start, 1 start-to-finish, 2 finish-to-start,
  3 finish-to-finish. A dependency is a Jira issue link of the type the chart maps to that kind, with its lag in WBS
  Gantt's own `DependencyEntity` table.
- **A calendar** is a `CalendarRootElement`: the weekend by day number (Sunday 0 to Saturday 6) unless weekends are
  worked, and `days`, each a weekday with its working hours or a date that is or isn't worked. Calendars are stored by
  project key, and `.` is the default one a project without its own falls back to.
- **Link settings** are a `RelationConfigSet` in a `ResponseElement`: the Jira link type, and whether it is read in
  reverse, for the hierarchy and each dependency kind. A board chart has its own; every other chart uses the system
  settings (`SYSTEM`).

**Reading only reads, apart from two set-ups WBS Gantt-Chart does itself.** `javap -c` on the handlers the tools call
finds lookups only, with two exceptions the app's own pages trigger the same way. If WBS Gantt-Chart has no settings
yet for a chart's configuration (`BOARD_<id>` or `SYSTEM`), `DefaultWBSGanttConfigManager.getGeneralConfig` saves its
defaults. The calendar service, the first time it is used after the app starts, creates the default calendar if there
is none. The tools don't call `GET /config` or the exports, which can save a board's default columns
(`BoardManagerImpl.getBoardsByFilter`), and nothing that changes tasks, dependencies, boards or settings.

**How they were checked.** Unit tests check:
- each tool's request, and the filter for a project, a saved filter, a board and your own issues;
- the refusal when no chart or more than one is named;
- the tree as rows with level and parent, with the children of an unexpanded row fetched and the request budget kept;
- kinds, dates, baselines, progress, status, assignee, alert and summary counts;
- predecessors named by key with their kind and lag, and one issue's predecessors and successors;
- the alert, milestone and unresolved filters, the row limit, and WBS Gantt's message;
- a project's calendar and the default one;
- link settings with the link type names, and WBS Gantt's reason when it can't read them;
- an issue that isn't in the chart, and the 404 message.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** changing dates, progress, dependencies or the task order; setting baselines; listing WBS Gantt
boards, which no REST route does (a board's id is in its address); ticket templates; resources; and the Microsoft
Project and Excel exports.

## BigTemplate

BigTemplate by Appfire, formerly SoftwarePlant, Marketplace key `softwareplant.bigtemplate`, BigPicture's template
companion. Added for [#88](https://github.com/tekthar/atlassian-data-center-mcp/issues/88), from the team's live testing.

| | |
|---|---|
| Built from | BigTemplate **8.70.11.6** for Data Center (Marketplace build 100104264, released 2026-10-28), for Jira 11.0 to 11.3, the same build as BigPicture 8.70.11.6 |
| REST API used | `/rest/softwareplant-bigtemplate/1.0/app/bigtemplate`, the one BigTemplate's own pages use; none of it is in a public package, and Appfire doesn't document it |
| Tools | 3, all read-only, in the toolset `bigtemplate_templates` |
| Detection | `GET /rest/softwareplant-bigtemplate/1.0/system/auth` at startup, the token every other call needs, which any signed-in user may ask for; only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live BigTemplate instance |

**What BigTemplate's templates are.** #88 took them for templates of a box structure with its issues, to set up a
program the same way each time. The bytecode says otherwise: a template is a Word, Excel, MS Project or CSV file
(`TemplateType`) that BigPicture fills when it exports one of its modules (`ContextType`: PROJECT, GANTT, BOARD,
RISK, RESOURCE, OBJECTIVES, CALENDAR, SCOPE, REPORT, OVERVIEW, CHANGELOG, CRITICAL_PATH, TASK_TYPE) or an issue
(`GET /app/bigtemplate/export/task/{taskKey}?fileFormat&templateId`). The import route #88 named,
`POST /importapi/import/structure/cloneTemplates?sourceBoxId&targetBoxId`, copies which templates are turned on from
one program box to another; it creates no boxes or issues.

**Getting in.** BigTemplate bundles its own copy of SoftwarePlant's authentication: the same JWT filter
(`JiraServerJwtAuthorizationResourceFilterV2`) in front of every route, and its own `GET /system/auth`, which the
filter skips and which answers `{ authentication, refresh }` to a personal access token. Its signing secrets are its
own (its storage namespace is `softwareplant-bigtemplate`), so the server fetches BigTemplate's token from BigTemplate
and keeps it apart from BigPicture's. One `SoftwarePlantApi` client, shared with BigPicture, sends it as
`bp-authorization: Bearer`, renews it a minute before it expires, and fetches a new one and tries once more when it is
refused.

**How the tools were built.** `javap` on the Jakarta resources under `/app/bigtemplate`. A scope's id is `0` for
global templates (`ContextScope` refuses any other), the Jira project's numeric id for a project's (BigTemplate looks it
up with `ProjectManager.getProjectObj`; the tools ask Jira for it from the key), and the BigPicture box id for a
program's. The tools use these:

| Tool | Request |
|---|---|
| `bigtemplate_getTemplates` | `GET /global/0/templates`, `GET /project/{projectId}/templates` or `GET /exportapi/program/{boxId}/templates` |
| `bigtemplate_getTemplate` | The same, with `/{templateId}` |
| `bigtemplate_getConfiguration` | `GET /configuration`, then `GET /global/config`, `/project/config` and `/program/config` |

The answers:
- A template is a `TemplateContextDTO`: `id`, `name`, `description`, `fileName`, `templateType`, `contextType`,
  `isEnabled`, `isGlobalDefault`, `valid`, `internal` (one BigTemplate ships), `lastModifyTs` and an `imageBase64`
  preview, which the tools leave out. A project's list comes as `{ status, templates }`, with `status` `BT_OK`,
  `BT_NOT_FOUND`, `BT_NOT_INITIALIZED` or `BT_INVALID_LICENSE`; the tools pass on any status but `BT_OK`.
- The configuration is a `TemplateConfigurationDTO`: the Jira project ids BigTemplate is turned on for (`catalogIds`)
  or `isEnabledForAllCatalogs`. Each scope's `ScopeConfigDTO` lists the modules it can hold templates for, with their
  file types, and the largest file it takes.

**Who may read what.** Global templates need a Jira administrator (`@Secured("access.host_admin")`). A project's go
through `CatalogTemplatesSecurityInvocationHandler`, which checks the project exists and BigTemplate's access to it. A
program's are `@Secured("none")`. The configuration needs a BigTemplate user (`access.user`), and the scope
configurations nothing.

**Reading only reads.** `javap -c` on the handlers finds lookups only: `TemplateQueryFacade.getTemplates`,
`TemplateService.getTemplateContext`, `TemplateConfigurationRepository.getGlobalConfiguration` and
`ScopeConfigurationProvider`. The routes that upload, change, delete, initialize and copy templates, and the exports,
aren't called.

**How they were checked.** Unit tests check each scope's request, the project's id looked up from its key, the
template shape without the preview image, a project status other than `BT_OK`, one template, a scope missing its
project or box refused before any call, the configuration with each scope's modules, BigTemplate's own token on each
call fetched once for calls made together, a new token and one more try after a 401, the refusal of global templates
explained, and BigTemplate's token kept apart from BigPicture's. Detection is tested with every Jira app installed,
with only some of them, and with `JIRA_APPS`.

**Not covered yet:** the template files themselves (`GET .../{templateId}/file` answers the Word or Excel file), the
templates a scope leaves out (`/excluded`), and everything that changes templates or exports a document.

## BigGantt

BigGantt by Appfire, formerly SoftwarePlant, Marketplace key `eu.softwareplant.biggantt`: BigPicture's Gantt module
sold on its own. Added on 2026-12-01; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | BigGantt **8.70.11.6** for Data Center (Marketplace build 10020005815, released 2026-10-28), for Jira 11.0 to 11.3.14, the same version as BigPicture 8.70.11.6 |
| REST API used | `/rest/softwareplant-biggantt/1.0/public`, BigPicture's public API, which BigGantt serves from BigPicture's own code; `GET /system/auth` for BigGantt's token and `GET /extplatform` for its id for Jira |
| Tools | 6, all read-only, in the toolset `biggantt_schedules` |
| Detection | `GET /rest/softwareplant-biggantt/1.0/system/auth` at startup, the token the other calls need, which any signed-in user may ask for; only a 404 means BigGantt isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live BigGantt instance |

**How the tools were built.** BigGantt's jar is BigPicture's: the same `com.softwareplant` packages behind two REST
modules, `/rest/softwareplant-biggantt/1.0` and its alias `/rest/biggantt/1.0`, and the same
`JiraServerJwtAuthorizationResourceFilterV2` on every resource. `javap` on its `publicapi` resources gives the same 68
routes as BigPicture 8.70.11.6's public API, route for route. So the tools are BigPicture's own reads (`PpmReads`,
`TaskKeys` and the box issue reads), made against BigGantt's base path with BigGantt's own token, which the shared
SoftwarePlant client keeps apart from BigPicture's.

| Tool | Request |
|---|---|
| `biggantt_getBoxHierarchy` | `GET /public/ppm/box/box-hierarchy` |
| `biggantt_getBox` | `GET /public/ppm/box/boxes/{boxId}` |
| `biggantt_getBoxSchedule` | `POST /public/ppm/boxarea/task/scope`, then `POST /public/ppm/task/core/task/field/bulk` for a page of its tasks, with Key, Summary, Start Date and End Date unless other fields are named |
| `biggantt_getIssuesScheduledBetween` | `GET /public/ppm/boxarea/tasks/date-range?startDate&endDate`, then the same bulk field read for a page of the task keys it answers |
| `biggantt_getIssueFields` | Jira's issue id and `GET /extplatform`, then `GET /public/ppm/task/core/task/{taskKey}/field?fieldNames` |
| `biggantt_getAvailableFields` | `GET /public/ppm/task/fields/available` |

The answers:
- **Scheduling fields.** `SchedulingTaskFieldDefinitions` names the fields a Gantt chart draws, among them Start Date,
  End Date, Scheduling Mode, Duration Working Days, Overdue (Start Date), Overdue (End Date), Baseline Start Date
  Discrepancy and Baseline End Date Discrepancy. The schedule tools read Key, Summary, Start Date and End Date by
  default; whether an issue is overdue, or how far it moved from the baseline, is a field to name.
- **Issues in a date range.** `TaskQueryServer.taskQuery` checks the dates, then asks the box scope reader for the Jira
  tasks under the root box whose Start Date and End Date fall in the range, and answers their ext platform task keys
  as `{ ids }`. The bulk field read takes those keys as they are.
- As with BigPicture, every answer comes wrapped in `cargo`, which the client unwraps, and an unknown box answers 410,
  told as not found.

**Reading only reads.** The tools call GET routes and the two POSTs BigPicture's tools already read with
(`task/scope` and `field/bulk`). `javap -c` on `TaskQueryServer` shows the date-range query validates its dates and
reads the scope with `BoxScopeTaskReadComponent.queryTasks`.

**How they were checked.** Unit tests check:
- BigGantt's own token, fetched once from its `/system/auth` and sent with each call, never BigPicture's;
- a new token and one retry after a 401;
- the box hierarchy and a box, unwrapped from `cargo`;
- a box's issues with their schedule by default, and with other fields named;
- the issues in a date range, a page at a time by task key; an empty range; and a range that ends before it starts,
  refused before calling;
- an issue's fields by the task key BigGantt takes, with BigGantt's own id for Jira, and an issue no box plans;
- the available fields and the 404 message.

BigPicture's tests pass unchanged on the shared code. Detection is tested with every Jira app installed, with only
some of them, and with `JIRA_APPS`.

**Not covered yet:** dependencies between tasks and the critical path, which BigGantt's own pages read through internal
Gantt routes outside the public API; changing dates; and the date-range query for BigPicture, which serves it too.

## Extension for Jira Service Management

Extension for Jira Service Management by Deviniti, formerly Intenso, Marketplace key
`com.intenso.jira.plugins.jsd-extender`. It changes what customers see on the Jira Service Management portal: which
groups see each portal and request type, which fields only some groups see, dynamic forms that show fields when an
option is chosen, and which SLAs customers see. Added on 2026-12-02; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Extension for Jira Service Management **9.4.2** for Data Center (Marketplace build 1009481, released 2026-12-01), for Jira 11.0 to 11.3.14 |
| REST API used | `/rest/sp4jsd/1.0`, the API the app's own settings pages use; Deviniti doesn't publish it |
| Tools | 5, all read-only, in the toolset `jsdext_portal` |
| Detection | `GET /rest/sp4jsd/1.0/jsdextender/jsdextenerlinks/sharepermission` at startup, which answers whether the user may share portal links and changes nothing; only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live Extension for JSM instance |

**How the tools were built.** The plugin declares three REST modules, `/rest/sp4jsd/1.0`, `/rest/activitylog/1.0` and
`/rest/jsdbundled/1.0`. `javap` on its Jakarta resources gave 167 routes in 34 classes. Its servlet filters cover
customer portal pages and Service Management's own routes, not `/rest/sp4jsd`, and the resources the tools use carry
no access annotation and check no permission, so any licensed Jira user may read them. The tools use these, each a
query of the app's own tables (`javap -c`):

| Tool | Request |
|---|---|
| `jsdext_getRequestTypeVisibility` | `GET /visibility/requesttype?projectId&withDetails=true` |
| `jsdext_getPortalVisibility` | `GET /visibility/servicedesk`, kept to one project when asked |
| `jsdext_getFieldVisibility` | `GET /jsdextender/FieldSecurityListForProject?projectId` |
| `jsdext_getDynamicForms` | `GET /dynamicform?projectId` |
| `jsdext_getSlaVisibility` | `GET /visibility/sla/{projectId}` |

The routes take the project's numeric id, which the tools look up from its key. The answers:
- Visibility rules are the app's `Visibility` rows, written out by Gson: `groups`, `projectId`, `serviceDeskId`, and
  for a request type rule `requestTypesIds`. With `withDetails` the request type rule also carries the request types
  those ids resolve to, which the tools give by name.
- Field rules are `FieldSecurity` rows: the custom field, the request type, `groups` and `hideForAll`.
  `FieldSecurityUtils` hides a field from a portal user when `hideForAll` is set or the user is in none of the groups,
  so the tools give the groups as the only ones that see the field.
- Dynamic forms are `FieldConfiguration`s: a trigger field with its project form and the global one, and
  `isGlobalInUse` saying which applies. A form lists the trigger field's options, each with the related fields that
  appear on the request form when the customer picks it, whether each is required, and for which request types.
- SLA rules are `SLAVisibility` beans: the SLA's name and field, `groups`, and `showOnMyRequestsList`.

**How they were checked.** Unit tests check each tool's request with the project id looked up, request types named
from the details and by id without them, a Gson text answer and a parsed one, one portal's rule kept from the list,
the SLA rules, a field shown only to a group and one hidden from everyone, the dynamic form that applies, global or the
project's, with the fields each option shows and the options that show nothing, the 404 and 401 messages, and a
project key checked before any call. Detection is tested with every Jira app installed, with only some of them, and
with `JIRA_APPS`.

**Not covered yet:** the activity log, bundled fields, portal links and the other portal settings, and changing any
of them. Whether request type and portal rules, like field rules, name the only groups that see them hasn't been
traced in the bytecode; the tools give the groups as the app stores them.

## Jira Workflow Toolbox

Jira Workflow Toolbox by Decadis, Marketplace key `com.fca.jira.plugins.workflowToolbox.workflow-toolbox`. It adds
post-functions, conditions and validators to workflows, calculated fields, and automation rules, and it can call
other services through web service connections. Added on 2026-12-02; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Jira Workflow Toolbox **3.5.13** for Data Center (Marketplace build 3005013011, released 2026-10-30), for Jira 11.0 to 11.3.15 |
| REST API used | `/rest/decadis-jwt/1.0` and `/rest/toolbox-automation/1.0`, the APIs the app's own admin pages use; Decadis doesn't publish them |
| Tools | 5, all read-only, in the toolset `jwt_automation`, offered only to people `PERMISSION_FILTER` finds to be Jira administrators (`ADMINISTER` or `SYSTEM_ADMIN`), as the app answers no one else |
| Detection | `GET /rest/decadis-jwt/1.0/timezone?timezoneValue=SERVER_LOCAL` at startup, which names the server time zone for calculated fields, answers any signed-in user and changes nothing; only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live Jira Workflow Toolbox instance |

**How the tools were built.** The app ships as an OBR with the plugin `jira-workflow-toolbox-3.5.13.jar` and the
`xapps-library` it uses. The plugin declares two REST modules and no servlet filter: `/rest/decadis-jwt/1.0` over
`com.fca.jira.plugins.workflowToolbox.rest` and `/rest/toolbox-automation/1.0` over
`com.fca.jira.plugins.automation.rest`. `javap` on their Jakarta resources gave 17 resource classes. The routes the
tools use check Jira's Administer global permission in the handler (`AuthHelper.checkUserIsAdmin`) and answer 403
otherwise, and `javap -c` shows each only reads the app's tables:

| Tool | Request |
|---|---|
| `jwt_searchAuditLog` | `GET /rest/decadis-jwt/1.0/auditlog/logs?from&to&onlyErrors&searchTerms&searchCategories&page&maxResults&sort=-date` |
| `jwt_getAutomationRules` | `GET /rest/toolbox-automation/1.0/rule/table?start&NAME&STATUS&TRIGGER_TYPE` |
| `jwt_getAutomationRule` | `GET /rest/toolbox-automation/1.0/rule/export/{id}` |
| `jwt_getConnections` | `GET /rest/decadis-jwt/1.0/connection/getAll?query` |
| `jwt_getRemoteActions` | `GET /rest/decadis-jwt/1.0/action/getAll?query` |

The answers:
- **The audit log** (`AuditLogRest.searchLogEntries`) answers `{ entries, totalItems, maxResults, page }`, written by
  Jackson, and also needs a valid JWT license. `page` counts from 0. `from` and `to` are parsed as
  `yyyy-MM-dd HH:mm:ss Z`, which the tools send in UTC. `onlyErrors` keeps the ERROR status, and `searchCategories`
  are `postFunction`, `condition` and `validator`. Search terms are matched against the user key, the issue key and
  the function's label and category, and a username is first turned into its key. Each entry has its id, time,
  status, the function's name and kind, the issue, the user, the error, the context it ran in, and its
  `configuration`: the expressions it ran and what they evaluated to. The tools give that only when asked, and cut
  long text at 2,000 characters.
- **The rule list** has no JSON form. `GET /rule/table` answers `{ html }`, the table the admin page shows, 20 rules
  a page, drawn from the app's own `row.vm` and `footer.vm`. The tools read each row's id, name, description, state
  (active, inactive, error, no actions, or manual), trigger, event, creator and dates from that markup, and the total
  and next page from the footer. `GET /rule/runRuleNow/{id}`, a GET that runs a rule, is never called.
- **One rule** is the `RuleExportBean` the app's export writes: name, description, creator, status, trigger type
  and data, the trigger's configuration, and its children in order, each a selector, condition or action with its
  configuration and its own children.
- **Connections and remote actions** are `ConnectionBean`s and `ActionBean`s. A connection also carries a `token`
  and custom headers, so the tools give only its name, type, base URL without credentials, authentication method,
  run-as user, application link and header names. A remote action is given with its connection, method, path and
  parameter names, not its JSON body.

**How they were checked.** Unit tests cover:
- the audit log's filters, times and page, with each entry read and its configuration only when asked;
- long text cut;
- the rule table read from rows built like the app's template, with active, inactive, error and manual rules, and
  a scheduled rule whose dropdown has a run-now link but reads as active;
- the total and next page, the filters by the app's names, and the empty table;
- one rule's selectors and actions, never calling run-now;
- connections without their token, header values or URL credentials, and remote actions without their body;
- the 403 and 404 messages.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** which workflow transitions use which Jira Workflow Toolbox functions. That configuration lives
in the workflow definitions, which these REST routes don't read; the audit log names the function and its
configuration id for each run. Also not covered: calculated field settings, and changing, running or deleting
anything.

## Smart Checklists for Jira

Smart Checklists for Jira by Railsware, Marketplace key `rw-smart-checklist-biz`. It adds checklists to issues: items
with statuses, assignees and mandatory flags, several checklists per issue in tabs, and templates that projects apply
automatically. Added on 2026-12-03; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Smart Checklists for Jira **7.9.5-11** for Data Center (Marketplace build 2007961, released 2026-09-03), for Jira 11.0 to 11.3.15 |
| REST API used | `/rest/railsware/1.0`, Railsware's public API, and `/rest/railsware/1.internal`, which the app's issue panel uses, for every checklist of an issue |
| Tools | 5, all read-only, in the toolset `smartchecklist_checklists` |
| Detection | `GET /rest/railsware/1.0/features` at startup, the app's feature flags, which any signed-in user may read and which change nothing; only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live Smart Checklists instance |

**How the tools were built.** The plugin declares two REST modules over the same resources, `/rest/railsware/1.0`
(`com.railsware.rest.v1`) and `/rest/railsware/1.internal` (`com.railsware.rest.internal`), and no servlet filter on
them. `javap` on their Jakarta resources gave the routes. Checklists live in the app's own Active Objects tables
(`ChecklistAO`, `ItemAO`, `AssigneeAO`, `StatusAO`, `HistoryAO`); the checklist custom field is a copy the app keeps
in step. The app checks Jira's permissions itself (`PermissionsValidator`), answers a refusal with 400 "You don't have
permissions to do this action.", which the tools explain, and an unknown issue with 404. The tools use:

| Tool | Request |
|---|---|
| `smartchecklist_getChecklists` | `GET /rest/railsware/1.internal/checklist?issueKey` |
| `smartchecklist_getHistory` | Jira's `GET /rest/api/2/issue/{issueKey}`, then `GET /rest/railsware/1.0/history?issueKey` |
| `smartchecklist_getAssignedItems` | `GET /rest/railsware/1.0/gadget?user&page&num&projects`, with project ids looked up from the keys |
| `smartchecklist_getStatuses` | `GET /rest/railsware/1.0/status?issueKey` or `?projectId` |
| `smartchecklist_getTemplates` | `GET /rest/railsware/1.0/template/project/{projectId}?page&global` |

The answers, written by Jackson:
- **An issue's checklists.** The public `GET /checklist` answers only the first checklist, so the tool uses the
  route the issue panel calls, which answers every checklist with its `tab`. Each item has a `label`, a `value` (the
  line as written), a `type` (`HEADING`, `ITEM`, `QUOTE` or `RAW`), an indent `level`, a `status` with its
  `statusState` (`CHECKED`, `UNCHECKED` or `DISABLED`, crossed out), `assignees`, `mandatory`, a `description` and
  `quotes`. The tool counts the items that aren't headings, how many are checked or crossed out, and how many
  mandatory ones are still open. Every checklist read goes through `ChecklistServiceImpl.getChecklistsForIssue`,
  which creates an empty checklist, or one from the custom field's text, for an issue that has none. The issue panel
  calls the same route, so opening the issue in Jira does the same.
- **History** (`HistoryService.getHistoryEventsForChecklist`) is a list of events, newest first: `category` (such as
  `STATUS_CHANGED`, `ITEM_CREATED` or `TEMPLATE_AUTO_APPLIED`), `createdAt`, `performerName`, and the items `from`
  and `to`. The route checks no permission of its own, so the tool first reads the issue from Jira as the user.
- **Assigned items** (`AssigneeGadgetService`) are the issues with items assigned to a user, `currentUser` for the
  signed-in user or a username, `num` issues a page from page 1, up to 50. It checks Browse Projects on each issue
  and gives each item's text as HTML, which the tool reads as plain text.
- **Statuses** are each status's name, state, colour, and whether it is the default or global.
- **Templates** are a project's own templates, or with `global=true` the templates shared with every project, a page
  at a time from page 1, each with its items, whether it is enabled and how often it has been used. They need the
  app's permission to view templates in the project.

`javap -c` shows the handlers only read, apart from the empty checklist described above.

**How they were checked.** Unit tests cover:
- an issue's checklists from the panel route, with headings, nested items, notes, assignees, crossed-out items,
  progress, and an empty tab left out;
- the app's 400 refusal and its 404;
- history newest first and cut to the limit, read only after Jira shows the issue;
- assigned items with their HTML read as text, the project filter and paging;
- statuses by project, and the check for exactly one of issue or project;
- project and global templates with their items.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** changing checklists (checking items, adding, editing and deleting them, applying a template),
tab and template administration, and the app's custom field settings.

## Issue Templates for Jira

Issue Templates for Jira by Intenso, Marketplace key `com.intenso.jira.issue-templates`. It turns Jira issues into
templates, with their sub-tasks and child issues, and offers them when people create issues, by project, issue type,
service desk request type, user and group. Added on 2026-12-03; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Issue Templates for Jira **8.9.2** for Data Center (Marketplace build 2002681, released 2026-12-03), for Jira 11.0 to 11.3.15 |
| REST API used | `/rest/it/1.0`, the API the app's own pages use, and `/rest/api/it/1.0`, its public API, for default templates |
| Tools | 4, all read-only, in the toolset `issuetemplates_templates` |
| Detection | `GET /rest/it/1.0/template/category/all` at startup, the template categories, which any signed-in user may read and which change nothing; only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live Issue Templates instance |

**How the tools were built.** The plugin declares 14 REST modules; the tools use two. `javap` on their Jakarta
resources gave the routes. The app keeps which issues are templates, their categories, where they are offered, the
defaults and their variables in its own Active Objects tables (`TemplateDetail`, `TemplateContext`,
`TemplateCategory`, `Default`, `Transition`, `UserVariable` and others). Its two servlet filters only wrap the clone
page and clear a thread-local, so a personal access token isn't refused, and the resources the tools use check no
permission of their own. The tools use:

| Tool | Request |
|---|---|
| `issuetemplates_getTemplates` | `GET /rest/it/1.0/navigator?grouping&jiraStatus&portalStatus&subTasks` |
| `issuetemplates_getAvailableTemplates` | `GET /rest/it/1.0/template/options?projectId&issueTypeId` or `?issueId`, with `term`, `page` and `pageSize`; an issue key is looked up to its id first |
| `issuetemplates_getDefaultTemplates` | `GET /rest/api/it/1.0/default-template/project/{projectIdOrKey}` |
| `issuetemplates_getCategories` | `GET /rest/it/1.0/template/category/all`, or `GET /rest/it/1.0/template/category/templates?name` |

The answers, written by Jackson:
- **The template list** (`TemplateGroupsGenerator.generate`) is `{ groups }` by `CATEGORY`, `PROJECT` or
  `ISSUE_TYPE`, each with an `id`, a `name` and `items`: the template issues with their `id`, `name`, whether each is
  `disabled`, and a `tooltipMsg` saying why. It can keep only templates `ENABLED`, `DISABLED` or with
  `EMPTY_REQUIRED_FIELDS`, for Jira or the customer portal, and include sub-task templates.
- **The templates offered** (`TemplateOptionsService.buildOptions`) are what the create dialog's picker shows:
  `{ results: [{ text, children }], pagination: { more } }`, by category, each option the app's own template `id`, its
  `text`, and whether it is an `epic` or `hasSubtask`. For a project and issue type the handler builds an unsaved issue
  with `IssueFactory` to ask which templates apply; for an existing issue it reads the issue. Pages are 50 templates
  from page 1 unless `pageSize` says otherwise.
- **Default templates** (`DefaultTemplateApi`) are, per issue type or service desk request type, the `templateId`,
  its `templateIssueId`, and the workflow `transitions` the app runs after creating the issue.
- **Categories** are names, and a category's templates are their issue `key` and `summary`.

`javap -c` shows every handler the tools use only reads the app's tables. `GET /rest/it/1.0/panel/details/{issueKey}`
creates a template record when it reads one that has none, so the tools don't use it.

**How they were checked.** Unit tests cover:
- the template list by category and by issue type, with the state and sub-task filters, and the not-grouped group;
- the templates offered for a project and issue type, with search and paging, and for an issue looked up by key;
- the checks for a project or an issue, not both, and an issue type only with a project;
- a project's default templates with the transitions they run;
- categories and one category's templates;
- the 404 message.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** creating issues from a template, applying a template to an issue, and managing templates,
categories, availability and variables, all of which change data; template variables and where each template is
offered, user by user and group by group.

## Configuration Manager for Jira

Configuration Manager for Jira (CMJ) by Appfire, formerly Botron, Marketplace key
`com.botronsoft.jira.configurationmanager`. Administrators use it to move configuration between Jira instances: they
take a snapshot of a project's or the whole system's configuration, and deploy it on another instance, which CMJ
records in its audit log. Added on 2026-12-04; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Configuration Manager for Jira **9.2.0-jira11** for Data Center (Marketplace build 900200003, released 2026-11-18), for Jira 11.0 to 11.3.15 |
| REST API used | `/rest/configuration-manager/api/1.7`, CMJ's documented public API, and `/rest/configuration-manager/1.0`, the API its admin pages use, for the audit log |
| Tools | 4, all read-only, in the toolset `cmj_configuration`, offered only to people `PERMISSION_FILTER` finds to be Jira administrators (`ADMINISTER` or `SYSTEM_ADMIN`), as the app answers no one else |
| Detection | `GET /rest/configuration-manager/api/1.7/snapshots` at startup, the snapshot list, which changes nothing. CMJ answers it to Jira administrators only; a 401 or 403 leaves CMJ out without a warning, as for an app that isn't installed, because every tool would be refused. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live CMJ instance |

**How the tools were built.** The plugin, an OBR bundle, declares nine REST modules: the public API in versions 1.0
to 1.7 and the admin pages' API. `javap` on their Jakarta resources gave the routes. Every resource sits behind
CMJ's `PermissionResourceFilterRest`, which answers 403 to anyone without Jira's Administer or System administer
global permission, and carries `@WebSudoRequired`. Appfire documents the public API for scripts that authenticate with
basic auth (`curl -u`), and the admin routes sit behind the same two checks. The tools use:

| Tool | Request |
|---|---|
| `cmj_getSnapshots` | `GET /rest/configuration-manager/api/1.7/snapshots` |
| `cmj_getAuditLog` | `GET /rest/configuration-manager/1.0/audit?sEcho&iDisplayStart&iDisplayLength&sortColumn&sSortDir_0` |
| `cmj_getAuditLogEntry` | `GET /rest/configuration-manager/1.0/audit/{id}?sSearch&sEcho&iDisplayStart&iDisplayLength&sortColumn&sSortDir_0` |
| `cmj_getDeploymentStatus` | `GET /rest/configuration-manager/api/1.7/deployments/{id}` |

The answers:
- **Snapshots** come as `{ snapshotsMetadata }` (`GetSnapshotsMetadataResponse`): each snapshot's `id`, `name`,
  `creationDate`, `type`, Jira version, object and issue counts, `snapshotStatus`, what it includes (all or project
  filters, boards and dashboards, automation rules, global app data, attachment files), its `snapshotProjects`, issue
  `filter` and app data. They also carry the instance's server id and license SEN, which the tool leaves out. The tool
  filters by project, type and name, and lists the newest first.
- **The audit log** is CMJ's EMF audit model, written with emfjson-jackson, in DataTables form: `iTotalRecords`,
  `iTotalDisplayRecords` and `auditEntries`, each with an `id`, `message`, `type` (a system, project or project with
  issues snapshot created or deployed), `severity` (`INFO`, `WARNING` or `ERROR`), `date` and `user` (display name and
  username). `AuditResource` sorts by `date`, `severity`, `type` or `user`; a missing or unknown `sortColumn` is an
  error and a missing `iDisplayLength` asks for no entries, so the tools always send both. The log ignores `sSearch`.
- **One entry** is the same entry with its `detailEntries`, each a `message`, `severity` and `date`, the steps of the
  snapshot or deployment. `sSearch` filters them by message. Messages are given as plain text.
- **A deployment's status** is `{ id, status, reason }`: running, succeeded or failed. CMJ keeps the operations started
  through its API while they run.

`javap -c` shows every handler the tools use only reads: `SnapshotService.getSnapshotsMetadata`, `AuditService`'s
queries and `PublicDeploymentService.getOperation`. The tools don't use `GET /snapshots/{id}/details`, which unpacks
and loads the whole snapshot file on each call, or the snapshot downloads.

**How they were checked.** Unit tests cover:
- the snapshot list newest first, with what each includes, and without the server id or license;
- the project, type and name filters and the limit;
- the audit log's paging and sort sent as CMJ needs them, with messages as plain text and the next page;
- one entry's details searched and paged;
- a deployment's status with its failure reason;
- the 403 and 404 messages;
- detection: found, left out quietly on a 401 or 403, and a warning for any other failure.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** creating snapshots and running deployments, which change Jira's configuration; a snapshot's
contents and a deployment's analysis and conflicts; Integrity Check, which ships with CMJ, and its results, which
need a check to be run first.

## Exalate

Exalate, by the vendor of the same name, Marketplace key `com.exalate.jiranode`. It syncs issues between this Jira
and other trackers, such as another Jira, ServiceNow, Azure DevOps, Zendesk or Salesforce: each side keeps a twin of the
issue, and Exalate sends changes both ways through connections and the triggers that pick the issues to sync. Added
on 2026-12-04; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Exalate **5.38.0** for Data Center (Marketplace version 5.38.0-java21-java21-j11, build 9400603632, released 2026-12-01), for Jira 11.0 to 11.3.15 |
| REST API used | `/rest/issuehub/4.0`, the API Exalate's own console and issue panel call |
| Tools | 6, all read-only, in the toolset `exalate_sync`. All but `exalate_getIssueSyncStatus` are offered only to people `PERMISSION_FILTER` finds to be Jira administrators (`ADMINISTER` or `SYSTEM_ADMIN`), as the app answers no one else |
| Detection | `GET /rest/issuehub/4.0/isauthenticated` at startup, which answers any signed-in user with 204 and changes nothing. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live Exalate instance |

**How the tools were built.** The plugin declares thirteen REST modules at `/rest/issuehub`, versions 1.0 to 5.1.
`javap` on their Jakarta resources gave 170 routes; the console's scripts call 4.0. The only resource filter is a CORS
filter. The connections, errors, sync queue and triggers handlers check `ICompatibilityService.isAdminLoggedIn` and
answer 403 to anyone who isn't a Jira administrator. The sync status route the issue panel calls checks no
permission, so `exalate_getIssueSyncStatus` reads the issue from Jira first and asks Exalate only if Jira lets the
caller see it. The tools use:

| Tool | Request |
|---|---|
| `exalate_getConnections` | `GET /rest/issuehub/4.0/connections?offset&limit` |
| `exalate_getErrors` | `GET /rest/issuehub/4.0/errors?offset&limit&connectionId&localIssueKey&remoteIssueKey` |
| `exalate_getError` | `GET /rest/issuehub/4.0/errors/{id}` |
| `exalate_getSyncQueue` | `GET /rest/issuehub/4.0/syncevents` (outgoing) and `GET /rest/issuehub/4.0/syncrequests` (incoming), with the errors' query |
| `exalate_getIssueSyncStatus` | `GET /rest/api/2/issue/{key}?fields=summary`, then `GET /rest/issuehub/4.0/syncstatuses/issue/id/{issueId}` |
| `exalate_getTriggers` | `GET /rest/issuehub/4.0/triggers` |

The answers:
- **Connections, errors and the queue** come a page at a time, as `{ offset, limit, total, results }`.
- **A connection** has its `name`, `description`, `status`, invitation status, `mode`, the remote side's node type
  and address, and `stats`: whether it has errors, the issues, comments and attachments under sync, and the last
  issue synced. Its `communication` settings hold the proxy username and password, which the tool never returns.
- **An error** has the root cause's type and details, what it was raised on, the action, when, the local and remote
  issue keys, the connection, the remote instance, the trigger and the sync request. `exalate_getError` adds the stack
  trace, cut at 4,000 characters, only when asked. The connection and the remote instance carry the proxy password,
  and the connection its sync scripts; the tools keep only their id, name, status and the remote side's name.
- **A queue item** (`SyncEventValue` going out, `SyncRequestValue` coming in) has its event number, status, local
  issue, connection and any error. Each also holds whole copies of the issue on both sides, which the tool leaves out.
- **An issue's sync status** is `{ statuses }`, one for each connection the issue is synced on: the status
  (synchronized, in progress, waiting for the remote side, an error and so on), the connection's name, the twin's
  trace id, and the remote issue's key, summary and link. An issue that isn't synced has no statuses.
- **A trigger** has its JQL, the entity type, notes, its status (`ACTIVE` or `DEACTIVATED`) and its connection. The
  tool filters by connection and status itself, since `GET /triggers` takes no query.

`javap -c` shows every handler the tools use only reads: `IConnectionService.findAllSimplified`,
`IErrorRepository.findAllPaginated` and `getError`, `ISyncEventRepository.findSyncEvents`,
`ISyncRequestRepository.findSyncRequests`, `ISyncStatusService.getSyncStatusesForIssue` and
`ITriggerRepository.findTriggers`. The tools don't use the routes that show an error's issue replicas, a connection's
scripts, or the remote side's options.

**How they were checked.** Unit tests cover:
- connections with their health, without their communication settings;
- errors filtered by connection and issue, without stack traces or replicas;
- one error with its stack trace cut when asked, without the connection's secrets;
- the outgoing and incoming queue, or one direction, without replicas;
- an issue's sync status after Jira lets the caller see the issue, an issue that isn't synced, and Jira's refusal
  stopping the call;
- triggers filtered by connection and status;
- the message for Exalate's 403.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** syncing, unsyncing and bulk-syncing issues, retrying or skipping errors, and changing
connections and triggers, which change what Exalate sends; a connection's sync scripts and settings; the issues a
trigger selects.

## Planning Poker

Planning Poker ®, listed by Appfire, Marketplace key `agile.estimation.3.0_private`. Teams estimate issues in games:
a game takes its issues from a JQL query, the players vote with cards in a round for each issue, the votes stay hidden
until the cards are shown, and the team accepts an estimate. Added on 2026-12-05; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Planning Poker **4.0.5** for Data Center (Marketplace build 104000510, released 2026-09-29), for Jira 11.0.0 to 11.3.15 |
| REST API used | `/rest/agile.estimation.3.0_private/1.0`, the API Planning Poker's own game pages call |
| Tools | 4, all read-only, in the toolset `planningpoker_estimation` |
| Detection | `GET /rest/agile.estimation.3.0_private/1.0/game/last` at startup, the signed-in user's latest game or nothing, which changes nothing. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live Planning Poker instance |

**How the tools were built.** `javap` on the Jakarta resources in `lizardbrain.planning_poker.rest` gave the routes.
The REST module has no resource filter; its only servlet filter covers the game chat. `GET /game` lists the games the
signed-in user may see: Planning Poker leaves out private games and games restricted to groups the user isn't in.
`GET /game/{id}` checks nothing, so the tools only open a game that list shows. The tools use:

| Tool | Request |
|---|---|
| `planningpoker_getGames` | `GET /rest/agile.estimation.3.0_private/1.0/game`, with `fromDate` and `toDate` (yyyy-mm-dd) when both update days are given |
| `planningpoker_getGame` | `GET /rest/agile.estimation.3.0_private/1.0/game`, then `GET /rest/agile.estimation.3.0_private/1.0/game/{id}` |
| `planningpoker_getRounds` | the same two requests |
| `planningpoker_findIssueEstimates` | `GET /rest/agile.estimation.3.0_private/1.0/game`, then `GET /game/{id}` for each of the most recently updated games, 10 by default and up to 25 |

The answers:
- **The game list** is `{ games, gamesCount }`: the games the user may see and how many games are active on the
  instance. A game has its `name`, `state` (`active` or `finished`), the `jql` its issues come from, its admin and
  creator (Jira user keys), whether it is private, when it was created and updated (epoch milliseconds) and its link.
- **A game** is Planning Poker's `GameBean`, written by Jackson. Its players, current round, finished rounds
  (`archiveRounds`), issues to estimate, cards, other admins and group restrictions are JSON held in strings, which
  the tools parse. It also carries the game's `adminPassword`, which the tools never return: every answer names the
  fields it keeps.
- **A round** has its `issue` (`key`, `issue_name`, `issue_link`), its `players` with each one's `estimate`, the
  `estimate` the team accepted, and `startedAt` and `finishedAt`. Its state is `new`, `partial` once someone has
  voted, `discussion` once the cards are shown, and `finished`. `planningpoker_getGame` shows who has voted in the
  current round, and their votes only from `discussion` on, as Planning Poker's own page does.

Several GETs on the same resource change data (`/game/fix-encoding`, `/game/fix-issues-indexing` and
`/game/{id}/ping-session-changes`), and the tools never call them. `GET /game/{id}/export`, which Planning Poker allows
the game's admins only, isn't used either: the finished rounds in `GET /game/{id}` hold the same votes.

**How they were checked.** Unit tests cover:
- the game list filtered by state and name, and the update days sent together, one alone refused;
- a game without its admin password, with the current round's votes hidden until the cards are shown, and shown after;
- a game the list doesn't show refused without reading it;
- finished rounds with every vote, who didn't vote, the accepted estimate and the round's duration;
- an issue found across the most recently updated games, with the number of games searched;
- the message for a 404.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** creating, changing and deleting games, starting rounds, voting and accepting estimates, which
change the game and can write the estimate to the issue; the game chat; the export file.

## AIO Tests

AIO Tests: QA Testing and Test Management for Jira, by Navarambh Software, Marketplace key `com.kaanha.jira.tcms`.
Teams write test cases with steps in their Jira projects, group them into test cycles, record a run of each case in
a cycle with its result, and link cases to the Jira issues they cover. Added on 2026-12-05; see the
[roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | AIO Tests **4.9.9.6.11** for Data Center (Marketplace build 1004740, released 2026-11-06), for Jira 11.0.0 to 11.3.15 |
| REST API used | `/rest/aio-tcms-api/1.0`, AIO Tests' documented public API |
| Tools | 6, all read-only, in the toolset `aiotests_testing` |
| Detection | `GET /rest/aio-tcms/1.0/user/keep-alive` at startup, which AIO Tests' own pages call to keep a session going; it answers 200 with no body to any signed-in user and does nothing else. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live AIO Tests instance |

**How the tools were built.** `javap` on the Jakarta resources in `aio.jira.tcms.api` gave the routes, and the
OpenAPI description bundled in the app (`api-docs/openapi.json`, written for the Cloud API at `/api/v1`) the fields;
the Data Center beans carry the same JSON names. Every route sits under `/project/{jiraProjectIdOrKey}`. Two servlet
filters guard the module. `HostedPublicApiAuthenticationFilter` takes the signed-in Jira user from a Basic or Bearer
Authorization header, so a personal access token works, as AIO Tests' own documentation says; it also checks AIO's
license and the groups AIO lets in, and records the AIO tenant and user the first time a user calls.
`HostedPublicApiPermissionFilter` checks the user may browse the project and that AIO Tests is turned on for it. Both
answer 401 when they refuse. No public route works without a project, so detection calls the API AIO's own pages use,
which takes the same signed-in user. The tools use:

| Tool | Request |
|---|---|
| `aiotests_getTestCases` | `GET /rest/aio-tcms-api/1.0/project/{project}/testcase`, with `startAt` and `maxResults` |
| `aiotests_getTestCase` | `GET /rest/aio-tcms-api/1.0/project/{project}/testcase/{keyOrId}/detail`, with `version` when given, and `.../comment` when comments are asked for |
| `aiotests_getTestCycles` | `GET /rest/aio-tcms-api/1.0/project/{project}/testcycle`, with `startAt` and `maxResults` |
| `aiotests_getTestCycle` | `GET .../testcycle/{keyOrId}/detail` and `.../summary`, and `GET .../project/{project}/config/testrun/status` to name the run statuses |
| `aiotests_getCycleRuns` | `GET .../testcycle/{keyOrId}/testrun`, with `startAt` and `maxResults` |
| `aiotests_getRequirementCoverage` | `GET .../project/{project}/traceability/requirement/{issueKeyOrId}`, with `maxRunCount`, `runCreatedSinceDays` and `includeAllVersions` |

The answers:
- **Pages** are `{ items, startAt, maxResults, isLast }`. AIO Tests turns a page size under 10 or over 100 into 100,
  so the tools take 10 to 100.
- **A case** has its `ID`, `key`, `version`, `title`, status, priority, type, automation status, folder, owner, tags,
  steps (text, a referenced case, or a BDD step), custom fields, data set parameters, and `jiraRequirementIDs`, the
  Jira issues it covers. People are Jira user keys and issues are Jira issue ids. The tools ask for rich text without
  its HTML (`needDataInRTF` off), and count attachments without reading them.
- **A cycle's summary** counts the cycle's cases by run status id in `testRunDistribution`, which the tools name from
  the project's run statuses, and gives the estimated and actual effort in seconds.
- **A run** has its status, who ran it, the effort, the Jira defects raised, comments, and each step's status, which
  the tools count.
- **Coverage** looks the issue up in Jira as the signed-in user, and answers 400 for an issue they may not browse.
  AIO Tests gives each case's runs newest first.

AIO Tests documents its dates as epoch seconds, while the Data Center beans hold Java dates, which are written as
milliseconds, so the tools read both.

**How they were checked.** Unit tests cover:
- the probe, and a page of cases with where the next page starts;
- a page size AIO Tests would turn into 100, and a project that isn't a key or an id, refused before any request;
- a case with its steps, custom fields, data sets and comments, its attachments counted, and its comments read only
  when asked;
- the cycle list, and a cycle with its totals and its run statuses named, an unknown status id kept;
- a cycle's runs newest first, with step results, defects and comments;
- the cases covering an issue with their latest results added up, and a case AIO Tests holds back from the user;
- the messages for a 404 and a 401.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** test sets, folders, the project's configuration lists and a single run's step-by-step detail;
creating and changing cases, cycles and runs, and importing automation results, which write.

## Easy Agile TeamRhythm

Easy Agile TeamRhythm: Story Map, Insights & Retrospectives, by Easy Agile, Marketplace key
`com.kretar.jira.plugin.user-story-map`. Teams plan on a story map built from a Jira Software board's epics, stories
and versions, and hold retrospectives on the board: cards in columns, grouped and voted on, with comments, reactions,
a mood survey, and action items that can link to Jira issues. Added on 2026-12-06; see the [roadmap](#roadmap) for
why.

| | |
|---|---|
| Built from | TeamRhythm **16.8.1** for Data Center (Marketplace build 160000080440, released 2026-11-23), for Jira 11.0.0 to 11.3.15. TeamRhythm 15.8.1, released the same day for Jira 9.4.0 to 10.7.4, was not checked |
| REST API used | `/rest/eausm/1.0`, the API TeamRhythm's own pages call |
| Tools | 5, all read-only, in the toolset `teamrhythm_retros` |
| Detection | `GET /rest/eausm/1.0/user/properties` at startup, which answers the signed-in user's own TeamRhythm settings, a list that may be empty, and changes nothing. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live TeamRhythm instance |

**How the tools were built.** `javap` on the Jakarta resources in
`com.arijea.plugins.easyagile.userstorymaps.resource` gave the routes and the beans' fields. No servlet filter guards
the REST module: each resource takes the signed-in Jira user, so a personal access token works, and answers 403
without one. The board routes check through Jira Software that the user may view the board, and a retro is read only
once its board is checked. TeamRhythm keeps a retro's cards and groups back from someone it doesn't count as taking
part, who then sees only its action items. Two GET routes are left alone because they write: the sprint retro route
(`/retro/board/{boardId}/sprint/{sprintId}`) creates a retro when the sprint has none, and the action list
(`/actionItems`) saves each linked action item's status to match its Jira issue before answering. The tools use:

| Tool | Request |
|---|---|
| `teamrhythm_getRetros` | `GET /rest/eausm/1.0/retro`, with `boardId` and `maxResults` |
| `teamrhythm_getRetro` | `GET /rest/eausm/1.0/retro/{retroId}`, and `.../moods` when the retro runs a mood survey |
| `teamrhythm_getActionItems` | `GET /rest/eausm/1.0/retro`, with `boardId` and `maxResults`, then `GET .../retro/{retroId}` for each retro, four at a time |
| `teamrhythm_getRetroTemplates` | `GET /rest/eausm/1.0/retro/board/{boardId}/templates`, with `page` and `pageSize` |
| `teamrhythm_getStoryMap` | `GET /rest/eausm/1.0/views/board/{boardId}` and `GET .../settings/board/{boardId}` |

The answers:
- **A retro** lists its `columns`, `items`, `groups` and `participants`; retros come newest first. Each card has its
  column and group, its text, its author as a Jira user key, its `votes` ({ createdBy, value }), `comments` and
  `reactions`. The tools add up the votes and count the reactions by emoji, leaving out who voted or reacted, and
  never pass on who wrote an anonymous card or comment.
- **Action items** are the cards in the column flagged `isActionColumn`, with an `assignee`, a `status` (Open or
  Complete) and a `relatedIssueKey`. As the tools don't call TeamRhythm's action list, a linked item's status can lag
  its Jira issue until someone opens that list in TeamRhythm.
- **The mood survey** answers each participant's mood value. The tools give the number of answers, the average and
  how many chose each value, not who chose what. TeamRhythm refuses it to someone who doesn't take part, and the
  tools then leave it out.
- **Templates** are those saved for the board and those shared across the site, newest first, as `{ results, meta:
  { total, totalPages, size, page, hasNext } }`. TeamRhythm takes pages 1 to 100 and up to 200 templates a page. Its
  built-in templates aren't stored, so they aren't listed.
- **The story map** has its saved views, each with its owner and filters (`field`, `level`, `value`), and its
  settings: the issue type and link that form its third level, and the extra fields on its cards. The settings route
  answers 404 when none are saved, and the tools then say the story map uses TeamRhythm's defaults. The story map's
  epics, stories and versions are the board's Jira issues, read with `jira_getBoardIssues`.

Dates are Java dates, written as epoch milliseconds, except a comment's date and a retro's start and end, which are
strings; the tools read both.

**How they were checked.** Unit tests cover:
- the probe, and a board's retros with the default count;
- a retro with its columns, cards, groups, participants, action items and mood added up, HTML turned into text, and
  no anonymous author, voter or reactor in the answer;
- the mood left out when TeamRhythm refuses it, and not asked for when the retro has no survey;
- action items read from the board's retros and filtered by status, with whether older retros may hold more, and no
  request to the action list or the sprint retro route;
- a page of templates;
- a story map's views and settings, and a board with no settings saved;
- the messages for a 404 and a 403.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** the planning poker TeamRhythm adds to issues, and creating, changing and closing retros, cards,
votes, comments, action items, story map views, templates and settings, which write.

## The Scheduler

The Scheduler, by Transition Technologies PSC, Marketplace key `pl.com.tt.jira.plugin.theschedulerpro`. Teams set
up issues that Jira creates on a schedule: on a cron expression, an interval, a single date or a workflow transition,
each with the fields the new issue gets, a working calendar whose days off skip a run, and options to raise the last
issue's priority instead of creating a new one or to link each new issue to the last. The Scheduler keeps a history of
every run. Added on 2026-12-07; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | The Scheduler **6.18.0.11** for Data Center (Marketplace build 600180000011, released 2026-11-05), for Jira 11.0.0 to 11.3.15. The Scheduler 6.18.0, released the same day for Jira 8.20.0 to 10.7.4, was not checked |
| REST API used | `/rest/thescheduler/1.0`, the API The Scheduler's own pages call. TTPSC doesn't publish it |
| Tools | 5, all read-only, in the toolset `thescheduler_schedules` |
| Detection | `GET /rest/thescheduler/1.0/users/user-timezone` at startup, which answers the signed-in user's time zone and changes nothing. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live The Scheduler instance |

**How the tools were built.** `javap` on the Jakarta resources in `pl.com.tt.thescheduler.rest` gave the routes, and
on `pl.com.tt.thescheduler.beans` the beans' fields. No servlet filter guards the REST module: each resource takes
the signed-in Jira user, so a personal access token works. A project's routes check that The Scheduler is switched on
for the project, that the user has access to The Scheduler there and that they may browse the project, answering 400
for an unknown project or one The Scheduler is switched off for, and 403 otherwise; the routes that cover every
project at once answer Jira administrators only. `javap -c` on the routes the tools call found one write: reading a project's scheduled issues or runs moves one
project setting, whether workflow-triggered scheduled issues run on calendar days off, from the key older versions of
The Scheduler saved it under to its current key, when the reader may change the project's properties. The Scheduler's
own pages do the same whenever they open, and it happens once per project. Field values are applied to an issue built
in memory to render them and to work out the next issue's priority and due date; nothing is saved. The tools use:

| Tool | Request |
|---|---|
| `thescheduler_getProjects` | `GET /rest/thescheduler/1.0/project/permissions/browse` |
| `thescheduler_getScheduledIssues` | `GET /rest/api/2/project/{projectKey}`, then `GET /rest/thescheduler/1.0/scheduled-issue/project/{projectId}` with `offset`, `limit` and `min=true`; without a project, `GET .../scheduled-issue` |
| `thescheduler_getScheduledIssue` | `GET /rest/thescheduler/1.0/scheduled-issue/{scheduledIssueId}` |
| `thescheduler_getUpcomingRuns` | `GET /rest/thescheduler/1.0/execution/upcoming/amount-limit` with `projectId` and `limit`, or `.../date-limit` with `date` and `projectId`; for one scheduled issue, `POST .../amount-limit/selected` or `.../date-limit/selected` with its id in the body |
| `thescheduler_getRunHistory` | `GET /rest/thescheduler/1.0/execution/history/amount-limit` with `projectId` and `limit`, or `.../date-limit` with `projectId` and `date`; failed runs from `.../history/failed/amount-limit` with `limit` or `.../failed/date-limit` with `dateSince`, each with `/project/{projectId}` for a project; for one scheduled issue, `POST .../history/selected/amount-limit` or `.../selected/date-limit` with its id in the body |

The answers:
- **A scheduled issue** (`ScheduledIssueMinBean`, or `ScheduledIssueFullBean` for one) has its name, its state
  (ACTIVE, INACTIVE, INVALID, EXPIRED, PENDING, CALENDAR_DAY_OFF or SKIPPING), the issue it creates (project, type,
  summary, priority, assignee and reporter), its owner, triggers and calendar, the previous and next fire time, the
  fire count, the last result, and a validation result whose errors say what stops it. The full one adds the issue's
  description, labels and initial status, the due date rule, `params` (the value it sets for each field), the
  increase-priority and link-to-previous options, and who it is shared with. Pages come by name as `{ data, total }`.
  A project can hide the scheduled issues a reader can't manage; The Scheduler drops them from the page after counting,
  so a page can be short. The single route answers any scheduled issue in a project the reader may use The Scheduler
  in, as The Scheduler's own pages do.
- **A trigger** is CRON, INTERVAL (DAILY, WEEKLY, MONTHLY or YEARLY, every so many), RUN_ONCE or WORKFLOW (on a
  transition from one status to another), with The Scheduler's own summary of it, its time zone, start and end, and
  next fire time.
- **A calendar** names its weekdays off and its dated days off; the tools give up to 100 dates.
- **Upcoming runs** (`FutureFireBean`) come as `{ entries, limitReached }`, soonest first, each with its time, the
  scheduled issue, the issue it would create, the trigger and the expected result (CREATE_ISSUE, INCREASE_PRIORITY,
  CALENDAR_DAY_OFF or SKIPPED). Without a project they cover every project the reader may browse scheduled issues
  in. The date route reads the day in the reader's Jira time zone and caps the count with The Scheduler's own setting.
- **Past runs** (`FireHistoryEntryBean`) come the same way, newest first, each with its time, how it was triggered
  (SCHEDULED, MANUAL, WORKFLOW or POST_FUNCTION) and by whom, the issue whose transition triggered a workflow run,
  its result, the issue it created with its status, the other issues it created such as subtasks, and an error
  message when it failed. Failed runs are FAILED or INCOMPLETE, where the issue was created but a subtask, transition
  or link wasn't. Each run also carries a Java stack trace, which the tools leave out. Without a project, the history
  answers Jira administrators only. The failed-run date route takes epoch milliseconds, which the tools send as the
  day's start in UTC.

Dates are Java timestamps, written as epoch milliseconds, each with a twin in the reader's own date format, which the
tools leave out. Avatars, icons and the reader's permission flags are left out too.

**How they were checked.** Unit tests cover:
- the probe, and the projects whose scheduled issues you may browse;
- a project's scheduled issues, looked up by its key, with their triggers, calendar, runs and validation problems, and
  no avatar, icon, permission flag or user key in the answer; and every project's without a key;
- one scheduled issue in full, with its description as text, field values, priority and link options, calendar dates
  and sharing;
- upcoming runs for a project, up to a day, and for one scheduled issue through its POST route, without looking the
  project up;
- a project's run history with subtasks and a failure's message, and no stack trace in the answer;
- failed runs since a day for a project and for every project, and one scheduled issue's failures among its latest
  runs;
- the messages for a 404 and a 403.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** calendars on their own, whose routes answer project and Jira administrators only (a scheduled
issue's calendar comes with it), The Scheduler's project and global settings, and creating, changing, running,
cloning, pausing and deleting scheduled issues, which write.

## DevSamurai Resource Planning

Project Management, Resource Planning & Gantt Chart for Jira, by DevSamurai, Marketplace key
`com.devsamurai.plugin.jira.team-board`. Teams plan who works on which issue, from which day to which and for how many
hours, on a resource planner and Gantt chart, and record time off, holiday calendars and how many hours a day each
person or team can work. The app keeps these plans in its own tables, with a history of every change to an issue's
plan. Added on 2026-12-10; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **10.3.3-j11** for Data Center (Marketplace build 1005861, released 2026-10-14), for Jira 11.0.0 to 11.3.15. Builds for older Jira versions were not checked |
| REST API used | `/rest/tbps/1.0`, the API the app's own pages call. DevSamurai doesn't publish it |
| Tools | 7, all read-only, in the toolset `resourceplanning_planning` |
| Detection | `GET /rest/tbps/1.0/site/dateformat` at startup, which answers Jira's date picker format and changes nothing. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** `javap` on the Jakarta resources under `com.devsamurai.plugin.jira.teamboard` gave the
routes, and on its `model` classes the beans' fields; DevSamurai doesn't document this API. The plugin declares no
servlet filter: each resource takes the signed-in Jira user and answers 401 without one, so a personal access token
works. An issue's tasks and plan history check that the reader may browse the issue's project, and a task's notes that
they may schedule, assign or edit its issue, answering 403 otherwise; teams, time off, holiday calendars, capacity
profiles and the task search answer any signed-in user. `javap -c` on the routes the tools call found these writes:
the leave type, holiday calendar and capacity routes create the app's defaults the first time anyone reads them, and
the time off route rewrites leave types that older versions saved by name to their keys. The app's own pages do the
same when they open. The tools use:

| Tool | Request |
|---|---|
| `resourceplanning_getTeams` | `GET /rest/tbps/1.0/teams` with `offset`, `limit`, `search` and `filter=my`; one team, `GET .../teams/{id}` |
| `resourceplanning_getPlannedWork` | `GET /rest/api/2/project/{projectKey}` and `GET /rest/api/2/issue/{issueKey}` for the ids, then `POST /rest/tbps/1.0/tasks/search` with `projectIds`, `memberIds`, `issueIds`, `startDate`, `endDate` and `restrict` in the body; for people alone, `GET /rest/api/2/project` too |
| `resourceplanning_getIssuePlan` | `GET /rest/api/2/issue/{issueKey}`, then `GET /rest/tbps/1.0/tasks/issues` with `issueKey` and `GET .../plan-history` with `issueId`, `limit` and `offset` |
| `resourceplanning_getTaskNotes` | `GET /rest/tbps/1.0/tasks/{taskId}/notes` |
| `resourceplanning_getTimeOff` | `GET /rest/tbps/1.0/timeoffs` with `startDate`, `endDate` and `accountId`, and `GET .../leaveTypes` |
| `resourceplanning_getHolidayCalendars` | `GET /rest/tbps/1.0/calendars` |
| `resourceplanning_getCapacityProfiles` | `GET /rest/tbps/1.0/capacities` |

The answers:
- **A team** (`TeamInfo`) has a UUID, its name, owner, members by username, capacity, and the ids of its holiday
  calendar and capacity profile. Pages come as `{ values, total, limit, offset, hasMore }`.
- **A planned task** (`Task`) names its issue and project by key and id, who it is planned for (`assignee`, a
  username, with `resourceType` telling people from generic resources), its start and end days as YYYY-MM-DD, `hour`,
  the hours planned, and any recurrence. The search answers `{ tasks }`, every match at once; empty lists don't
  filter, and with both days it keeps tasks that overlap them, or with `restrict` those that lie within them. The
  search doesn't check project permissions, so the tool looks projects and issues up in Jira first, which answers 404
  for one the reader may not browse, and, for people alone, keeps the tasks in projects Jira lists for the reader. It
  needs a project, a person or an issue, and gives up to 1000 tasks, soonest first. Colours and the planner's row
  positions are left out.
- **An issue's plan history** (`PlanHistory`) comes newest first as `{ total, limit, offset, values, hasMore }`, each
  change with its action, who made it, when, and the task or day it changed.
- **A task's notes** (`TaskNote`) have their text, author, and when they were written and edited.
- **Time off** (`Timeoff`) comes as a list for each day and person, with the hours and a leave type key, which the
  tool names from the leave types (`VacationType`). Without a username the route answers everyone's. The tool asks
  for at most 366 days at a time and gives up to 1000 entries. It leaves out the notes people add to their time off,
  which any Jira user could otherwise read and which may say why someone is away.
- **A holiday calendar** (`HolidayCalendar`) has its holidays, each a day with a name, whether it repeats every year
  and whether only the morning or afternoon is off, whether it is the default, and the people and teams it applies
  to. The tool gives up to 200 holidays a calendar.
- **A capacity profile** (`DailyCapacity`) has the hours for each day of the week, in the app's order, whether it is
  the default, and the people and teams it applies to.

Dates in the app's own records are strings as it wrote them. Days are YYYY-MM-DD; when a team or a plan change was made
comes in the app's own format.

**How they were checked.** Unit tests cover:
- the probe;
- teams, your own with a search, and one by its id;
- a project's planned work in a range of days, looked up by its key, with a recurring task, and no colour or row
  position in the answer;
- a person's planned work kept to the projects Jira lists for you, and cut at `maxResults`;
- planned work for an issue, looked up in Jira, and the messages for a query with no project, person or issue, and
  with one day only;
- an issue's tasks and its latest plan change;
- a task's notes as text;
- a person's time off by day with leave type names, and a range that is too long;
- holiday calendars with half days, and capacity profiles, with the people and teams they apply to;
- the messages for a 404 and a 403.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** programs, whose read routes save the program they answer; baselines, generic resources, Gantt
views, the app's work logs and its project and board settings; and planning, changing or removing tasks, time off,
teams, calendars and capacity profiles, which write.

## Backbone Work Sync

Backbone Work Sync for Jira (Two Way Issue Sync), formerly Backbone Issue Sync, by K15t, Marketplace key
`com.k15t.backbone.backbone-issue-sync`. A synchronization pairs two Jira projects, on one Jira or on two, and keeps
their issues in step: a JQL chooses the issues each side sends, mappings say how issue types, fields and workflows
carry over, and each synced issue is paired with its twin on the other side. Backbone keeps the synchronizations and
the pairs in its own tables, with each side's status and error count. Added on 2026-12-10; see the
[roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **5.23.3** for Data Center (Marketplace build 201816091, released 2026-10-26), for Jira 9.13.0 to 11.3.15. The 5.24.1 build for Jira 8.13 to 9.12 was not checked |
| REST API used | `/plugins/servlet/backbone-issue-sync/api/1`, a plugin servlet outside `/rest`. K15t documents it in its [REST API pages](https://help.k15t.com/backbone-work-sync/latest/server/rest-api) without promising to keep it stable |
| Tools | 5, all read-only, in the toolset `backbone_sync` |
| Detection | `GET /plugins/servlet/backbone-issue-sync/api/1/backboneInfo` at startup, which answers any signed-in user with Backbone's name and version and changes nothing. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** `javap` on the Jakarta resources in the plugin's `backbone-commons` library and its
`com.k15t.backbone.rest` package gave the routes, and on their beans the fields; K15t's REST API pages confirmed the
base path, the routes the tools use and the sync information's fields. `atlassian-plugin.xml` declares the API as a
Jersey servlet at `/backbone-issue-sync/api/1/*`; the plugin's servlet filters only redirect the old
`/rest/k15t-b4j/1.0` path there and mark the requests its own pages make. Each resource takes the signed-in Jira user
and answers 401 without one, and Jira signs a personal access token in before a request reaches a plugin's servlet, so
a token works. A synchronization, its conflicts and its issue pairs answer a Jira administrator, or someone who
administers the project on either side and belongs to a group Backbone's settings allow; anyone else gets 403.
Listing every synchronization needs a Jira administrator, so project administrators name their project. The routes
the tools call change nothing; `GET .../syncInfo`, which writes a file to download, isn't used. The tools use, under
the base path above:

| Tool | Request |
|---|---|
| `backbone_getSynchronizations` | `GET .../integrations`, with `projectKey` for one project |
| `backbone_getSynchronization` | `GET .../integrations/{integrationKey}`, which carries the status |
| `backbone_getConflicts` | `GET .../integrations/{integrationKey}/conflicts` |
| `backbone_getIssueSync` | `GET /rest/api/2/issue/{issueKey}`, then `GET .../integrations` with the issue's `projectKey` and, for each side in that project, `GET .../connectors/{connectorKey}/syncInformation` with `localIssueKey` |
| `backbone_getSyncedIssues` | `GET .../integrations/{integrationKey}`, `GET .../connectors/connectorOfInstance/{integrationKey}` unless a project names the side, `GET .../connectors/{connectorKey}/syncInformation` with `remoteIssueKey`, then `POST /rest/api/2/search` with `key in (...)` for the page's issues |

The answers:
- **A synchronization** (`JaxbIntegration`) has its key, such as `INT-16`, its name (`summary`), description,
  whether it runs across two Jiras (`distributed`), who created and last changed it and when, and its two connectors.
  A connector (`JaxbConnector`) has its key, project key and last sync, the connection (the Jira's base URL, the sync
  user, a proxy and the message queues) and notification settings. Backbone leaves the connection's password out; the
  tools keep the base URL and leave out the rest of the connection and the notifications, which name the people to
  tell. One synchronization also has each side's settings (`JaxbConnectorCoreConfig`): the JQL choosing the issues it
  sends, how often it sends and receives, its issue type mappings, and its field mappings with their direction (`OUT`,
  `IN`, `OUTIN` or `IGNORE`). Workflow mappings, field defaults and advanced settings are left out.
- **The status** (`IntegrationStatus`) has the state (`RUNNING`, `STOPPED`, `RESTART_REQUIRED`, `HANDSHAKE`,
  `WAITING_FOR_SECONDARY` and others) and, for each side (`ConnectorInstanceStatus`), whether it is online, its
  incoming and outgoing route status and processing, with their details, its count of issue and message errors, and
  any license error.
- **A conflict** (`MessageCollection.PathMessage`) has its level, its path in the configuration and its message. The
  route checks the configuration against both Jiras each time it is called.
- **A pair** (`SyncInfo`) names the connector, the local and remote issue keys, when they were first synced, and the
  last outgoing and incoming change as epoch milliseconds, which the tools turn into ISO times, and whether incoming
  changes are ignored. The route gives every pair of a connector at once, so the tool pages through them itself. The
  ids that map comments, attachments and worklogs between the two issues are left out. A project administrator may
  still not see every issue of the project under its issue security, so the tools ask Jira first:
  `backbone_getIssueSync` reads the issue, and `backbone_getSyncedIssues` searches for the page's issues and leaves
  out, counting them as `hidden`, those Jira doesn't find.

**How they were checked.** Unit tests cover:
- the probe, on the site rather than under `/rest`;
- a project's synchronizations, without the connection's user, proxy and queues or the notifications;
- a synchronization with its status and each side's settings;
- its configuration conflicts;
- an issue's twin, read once Jira shows the issue, and no request to Backbone for an issue Jira doesn't show;
- a page of this Jira's side's pairs, leaving out those Jira doesn't find, and a named project's side with a remote
  issue key;
- the messages for a project the synchronization doesn't sync, a 404 and a 403.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** the errors behind each side's error count, which Backbone lists through its troubleshooting
scan, a task started with a POST; workflow mappings, field defaults and advanced settings; drafts and their review;
Backbone's health and global settings; and creating, changing, starting, stopping, resyncing and deleting
synchronizations, which write.

## Calendar for Jira

Calendar for Jira, by Doitbetter, Marketplace key `doitbetter.calendar`. A calendar gathers Jira issues by their date
fields, from a project, board, saved filter or JQL, with the team's own events added on the calendar, events from an
external calendar it subscribes to by link, and sprints and versions. It is shared with people or groups, as a user
who sees it or an admin who also manages its events. The app keeps the calendars, who they are shared with and the
team's own events, with their participants, linked issues and recurrence, in its own tables. Added on 2026-12-11; see
the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **4.8.5-jira11** for Data Center (Marketplace build 1006121, released 2026-09-03), for Jira 11.0.0 to 11.3.15. Builds for earlier Jira versions were not checked |
| REST API used | `/rest/doitbetter-calendar/1.0`, the API the app's own pages call. Doitbetter doesn't publish it: its [documentation](https://docs.doitb.com/calendar-for-jira-dc/) covers the screens |
| Tools | 4, all read-only, in the toolset `calendarforjira_calendars` |
| Detection | `GET /rest/doitbetter-calendar/1.0/timeZone/regions` at startup, which lists the time zone regions the app offers and changes nothing. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** `javap` on the Jakarta resources in `doitbetter.calendar.rest` gave the routes, on the
beans in `doitbetter.calendar.dto` the fields, and on the services behind them the permission checks.
`atlassian-plugin.xml` declares the REST module and no servlet filter, and every resource takes the signed-in Jira
user, so a personal access token works. Each route first checks the app's Calendar Users global permission and
answers 401 without it. A calendar answers the people it is shared with, as `USER` or `ADMIN`, and Jira
administrators; anyone else gets 404, as for a calendar that doesn't exist. The issues on a calendar come from Jira's
search as the caller, its sprints from Jira Software and its versions from Jira, both as the caller, and an issue
linked to an event is read as the caller too: one they may not browse comes back with its id and a placeholder
summary. The routes the tools call change nothing. `GET .../calendar/forUser`, the caller's own list, isn't used:
when that list is empty it adds the calendars set as defaults for the caller's groups. Nor are a calendar's
configuration, which answers only its admins, or `GET .../export/{calendarId}`, which gives the secret link of its
calendar feed. The tools use, under the base path above:

| Tool | Request |
|---|---|
| `calendarforjira_getCalendars` | `GET .../calendar/picker` with `query`, `page`, `onlyAdded` and `withPopularity` |
| `calendarforjira_getCalendar` | `GET .../calendar/view/{calendarId}` |
| `calendarforjira_getEvents` | `GET .../calendar/events/{calendarId}` with `start`, `end` and `filterJoinType=AND` |
| `calendarforjira_getIssueEvents` | `GET /rest/api/2/issue/{issueKey}`, then `GET .../calendar/events/byIssue` with the issue's `issueId` |

The answers:
- **A calendar** (`CalendarDto`) has its id, name, colour and type (`BASIC`, `FILTER`, `JQL`, `PROJECT`, `BOARD`,
  `RELEASE` or `EXTERNAL`), whether it shows versions, whether it has events of its own and who may manage them,
  whether its source works, with the reason when it doesn't, and flags for exporting and Google sync. The picker
  (`CalendarUsageDto`) adds how many people have it in their list, 50 calendars to a page with `total` and `hasNext`;
  the view (`CalendarViewDto`) adds the caller's role, whether it is in their list and that count. The tools leave out
  the colour and the export and sync flags.
- **An event** (`BaseCalendarEventDto`) has its id, kind (`ISSUE`, `EVENT`, `IMPORTED`, `SPRINT` or `VERSION`),
  calendar, title, start and end, in the caller's time zone and in UTC, and whether it lasts all day. An issue adds its
  key and project; the team's own event its type, location, description, recurrence, participants as Jira users and
  linked issues; an imported event its description, location, link and attendees with their email addresses; a sprint
  its name, state, goal and dates; a version its name, description, project and whether it is released or archived.
  The tools keep participants' display names, leave out attendees, the fields an issue event displays, colours and
  editing flags, drop the linked issues the caller may not browse and count them as `hiddenIssues`, and sort by start,
  giving up to 500. The range runs from the start of the first day to the end of the last in the caller's time zone,
  up to 366 days.
- **An issue's events** (`IssueGlanceDto`) are the upcoming and past ones, each with its calendar's name: the issue on
  each calendar the caller may see, and the events linked to it. The issue is read in Jira first, so the app isn't
  asked about one the caller may not browse.

**How they were checked.** Unit tests cover:
- the probe, under `/rest`;
- the calendar list through the picker, never the caller's own list;
- a calendar with the caller's role;
- every kind of event, earliest first, without attendees, colours or the linked issues the caller may not browse;
- the earliest events up to `maxResults`;
- a range refused before the app is asked: backwards, too long, or with a day that doesn't exist;
- the app's own reason when it can't load the events;
- an issue's events, read once Jira shows the issue, and no request to the app for an issue Jira doesn't show;
- the messages for a 404 and a 401.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** quick filters, colour conditions and event types; a calendar's change log and statistics; the
issues waiting to be scheduled; the calendars on the Jira Service Management portal; and creating, changing, moving
and deleting events and calendars, adding calendars to a list, and subscribing to reminders, which write.

## OKR in Jira

OKR in Jira, by Oboard, Marketplace key `okrplugin_prod`; its pages still call it OKR Board for Jira, its former name.
A workspace holds objectives and key results, which the app calls elements, planned in intervals such as quarters and
arranged by levels such as company and team objectives. Each has owners, stakeholders and watchers, groups, labels, a
start, current and target value, progress and a status, and may be private to the people on it. Check-ins record how
the value, progress and status changed, with comments, and Jira issues can be linked under a key result. The app keeps
all of this in its own tables. Added on 2026-12-11; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **10.0.13** for Data Center (Marketplace build 801001630, released 2026-11-30), for Jira 11.0.0 to 11.3.15. Version 9.0.29, for Jira 9.4 to 10.7, was not checked |
| REST API used | `/rest/oboard/1.0`, the API the app's own pages call. Oboard documents only its [public API](https://documenter.getpostman.com/view/28910536/2sA2xiVrnC), under `.../api/v1` to `.../api/v4`, which takes a token made in the app's settings, in an `API-Token` header, rather than a personal access token |
| Tools | 6, all read-only, in the toolset `oboard_okrs` |
| Detection | `GET /rest/oboard/1.0/getPluginInfo` at startup, which gives the app's version and changes nothing. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** `javap` on the Jakarta resource `com.oboard.okrplugin.rest.RestApiResource` gave the
routes, on the dispatcher behind it in the bundled `model` library the query parameters and request beans, and on the
beans in the bundled `core` library the fields. Oboard's public API documentation lists the same kinds of data under
other routes. `atlassian-plugin.xml` declares the REST module and no servlet filter. The resource takes the signed-in Jira
user, refusing anyone else, and passes on their user key, so a personal access token works. The app's menu item and
issue panel appear only to people with its own Jira global permission, OBoard access
(`com.oboard.okrplugin.access-to-oboard-plugin`), which their condition checks with Jira's global permission manager.
Each tool first asks Jira, as the caller, whether they have it, and asks the app nothing without it. The app then signs
the user in to its own accounts, which for someone it hasn't seen before adds them to its public workspaces, as opening its
pages does; every route the tools call runs this, and otherwise only reads. The probe skips it. Each element comes back
with what the caller may do to it (`READ`, `UPDATE`, `REMOVE` and `COPY`), worked out from their workspace role, their
role on the element and whether it is private, and the tools show only the elements marked `READ`. An element that
stands for a Jira issue keeps the issue's key, and the tools show it only when Jira's search, run as the caller, finds
that issue. Check-ins and comments are read by the element's id, so the tools read the element first and ask for them
only when it may be shown. Each tool starts with `GET /rest/api/2/mypermissions`, then uses, under the base path
above:

| Tool | Request |
|---|---|
| `oboard_getWorkspaces` | `POST .../getAllUserWorkspaces` with `searchString` |
| `oboard_getIntervals` | `POST .../getAllIntervals` with `workspaceId` |
| `oboard_searchElements` | `GET /rest/api/2/user` for each owner named, then `GET .../elements` with `workspaceId`, `intervalIds`, `searchString`, `ownerIds`, `groupIds`, `levelIds`, `labelIds`, `expandAll`, `limit` and `offset`, then `POST /rest/api/2/search` for the Jira issues among the elements |
| `oboard_getElement` | `GET .../elements/{elementId}` with `workspaceId`, then `POST /rest/api/2/search` when it stands for a Jira issue |
| `oboard_getCheckins` | The element, as `oboard_getElement` reads it, then `POST .../checkin/search` with `elementIds`, `startAt`, `limit`, `includeElementData=false` and `includeCommentsData=true` |
| `oboard_getComments` | The element, as `oboard_getElement` reads it, then `GET .../comments` with `objectiveId`, `limit` and `offset` |

The answers:
- **A workspace** (`Workspace`) has its id, key, name, description, colour and time zone, whether it is the default,
  and whether the caller is in it and its admin. The tools leave out the colour and time zone.
- **An interval** (`Interval`) has its id, name, start and end dates, whether it is open, and whether it is the
  backlog.
- **An element** (`OKRElement`) has its id, display id, name, description, workspace, level, interval, start and due
  dates, progress (`grade`), status, start, current and target values with their unit, its people with their role
  (owner, stakeholder or watcher), groups, labels, the Jira issue it stands for with its type and status, when it was
  last updated, its progress last changed and it was last checked in on, whether it is private, its children when asked
  for, and what the caller may do to it. The status is the confidence level set on it, or the one the app works out
  when nobody has: `ON_TRACK`, `BEHIND`, `AT_RISK`, `NOT_STARTED`, `CLOSED` or `ABANDONED`, or the id of one an admin
  added. The tools keep people's display names and user keys, leave out their email addresses and avatars, colours,
  custom field values, which come as bare field ids, and the app's sorting and layout fields, and count the children
  they hide.
- **A check-in** (`GetCheckinResponse`) has its id, author, date, how the value, progress and status changed, its
  comments, and what the caller may do to it. The tools keep the author's name and drop a check-in the app marks
  without `READ`.
- **A comment** (`GetCommentResponse`) has its id, author, text, dates, the check-in it belongs to, reactions and
  replies. The tools keep the author's name, the text as plain text, the dates and the replies.

**How they were checked.** Unit tests cover:
- the probe, under `/rest`;
- the OBoard access permission, asked of Jira once a call, with every tool refusing before asking the app anything
  when the caller lacks it or Jira doesn't list it;
- the workspace list and intervals, read with POSTs that only read;
- an element search with its filters and owners named by username, showing only the elements the app marks `READ` and
  whose Jira issue Jira finds, and counting the children it hides;
- no Jira search when no element stands for an issue;
- an element shown, and refused when the app doesn't mark it `READ` or Jira doesn't find its issue;
- an element's check-ins, without those the app doesn't mark `READ`;
- an element's comments with their replies, and no request for those of an element the caller may not see;
- the messages for a 404 and a 401.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** an element's progress history and custom fields; dashboards, reports and charts; the homepage's
view of a person's or group's OKRs; a workspace's people, groups and levels; check-in templates and notifications; the
public API with its own token; and creating, changing, checking in on and deleting objectives and key results, which
write.

## Elements Connect

Elements Connect, by Elements (formerly nFeed, by Valiantys), Marketplace key `com.valiantys.jira.plugins.SQLFeed`. It
adds custom fields whose values come from an external data source: a database, a REST API, an LDAP directory,
Salesforce, Zendesk or a file. A live field runs its query each time it is shown; a snapshot field stores what was
picked. Jira keeps each field's stored keys. The app keeps, in its own tables, the data sources and each field's
configuration: the query its edit screen runs and its key column, the template each view renders values with, the
fields it depends on, and its cache and search settings. Added on 2026-12-12; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **8.0.12** for Data Center (Marketplace build 6011003521, released 2026-11-27), for Jira 11.0.0 to 11.3.15. Version 7.4.9 (build 6011003531, released 2026-11-26), for Jira 10.0.0 to 10.7.4, was checked too: it has the same routes and beans, apart from the switch that turns a data source on or off, which 8.0.12 adds |
| REST API used | `/rest/elements-connect/1.0`, the [REST API](https://app.swaggerhub.com/apis-docs/ElementsConnect/elements-connect/1.0) Elements documents for rendering a field's values on an issue, and `/rest/elements-connect/3.0`, the field runtime the app's edit and search screens call and the API its admin pages call. The app serves the same resources under `/rest/nfeed` too. Version [2.0](https://app.swaggerhub.com/apis-docs/ElementsConnect/elements-connect/2.0) of the documented API renders the same values as one HTML string, so the tools use 1.0, which gives one entry per value |
| Tools | 6, all read-only, in the toolset `elementsconnect_fields`. `elementsconnect_getFieldConfigurations`, `elementsconnect_getFieldConfiguration` and `elementsconnect_getDataSources`, which call the admin routes, are offered only to people `PERMISSION_FILTER` finds to be Jira administrators (`ADMINISTER` or `SYSTEM_ADMIN`), as the app answers no one else |
| Detection | `GET /rest/elements-connect/3.0/nFeed/field/input/configuration` with no field ids at startup, which answers an empty list to any signed-in user and changes nothing. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** `atlassian-plugin.xml` names six REST modules, versions 1.0 to 3.0 under both bases, and
the packages behind them; `javap` on their resources gave the routes, and on their beans the fields. Elements'
OpenAPI descriptions for versions 1.0 and 2.0 list the rendering routes with the same parameters, and its page on
Jira's REST API says how Jira's issue routes give a connected field's stored keys and, with `expand=renderedFields`,
its rendered value. The app's five servlet filters detect bulk edits, keep the request in context, redirect Zendesk's
old OAuth callbacks and add fields to service portal requests; none of them signs anyone in, and each resource takes
the signed-in Jira user, so a personal access token works. The routes the tools call check:
- **Rendering a value**: Browse Projects on the issue, answering 404 when it doesn't exist and 403 when the caller may
  not browse it. Other errors, such as a field that isn't a connected one, come back as a 200 with an `error`, which
  the tools pass on.
- **Listing options**: a valid license, then Edit Issues or Transition Issues on the issue being edited, Browse
  Projects on the project an issue is being created in, or, with neither, Browse Projects in at least one project.
  Options for searching also need the field's context to match. The request is a POST that runs the field's query,
  keeps the values of the fields it depends on in the HTTP session, as the edit screen does, and writes nothing.
- **The admin routes**: Jira's Administer global permission and a valid license.

A data source's password, headers, certificate and OAuth tokens are only in the route its edit page reads
(`/rest/nfeed/2.0/nfeed/admin/models/datasources/{id}`), which the tools never call. The summaries they read give a
data source's URL, and a field's query; the tools mask a password written into a URL and the value of any
query parameter named like a secret, such as `password`, `token` or `api_key`. The connected fields are found in Jira's
own field list, by the Elements Connect type in each field's schema. The tools use:

| Tool | Request |
|---|---|
| `elementsconnect_getConnectedFields` | `GET /rest/api/2/field`, keeping the fields whose `schema.custom` starts with `com.valiantys.jira.plugins.SQLFeed:` |
| `elementsconnect_getFieldValue` | `GET /rest/elements-connect/1.0/customfield/{issueKey}/{fieldId}/{view}`, with `VIEW`, `NAVIGATOR`, `EXPORT` or `REST` |
| `elementsconnect_searchFieldOptions` | `POST /rest/elements-connect/3.0/nFeed/field/input/options` with `customFieldId`, `userInput`, `view` (`EDIT` or `SEARCH`), `startIndex`, `length`, `formData` (the values of the fields it depends on, and the issue type when creating) and `fieldContext` (`issueKeyOrId` or `projectKey`) |
| `elementsconnect_getFieldConfigurations` | `GET /rest/elements-connect/3.0/nfeed/admin/fields` |
| `elementsconnect_getFieldConfiguration` | `GET /rest/elements-connect/3.0/nfeed/admin/fields/{customFieldId}` |
| `elementsconnect_getDataSources` | `GET /rest/elements-connect/3.0/nfeed/admin/datasources` |

The answers:
- **A field's values** (`CustomFieldValuesResponse`) are `displays`, one string per value the query found, rendered
  with the view's template, or an `error`. The tools give each as plain text.
- **A field's options** (`InputOptionsRestModel`) have the query's column names, each option's key (the value Jira
  stores and its issue routes set), index, column values and whether it is selected, the selected options, where the
  page starts, whether there are more, the messages the query raised, and a read-only display. The tools keep the
  key, the values as plain text, the selection, the paging and the messages.
- **A field's summary** (`FieldSummaryRestModel`) has its id, name, description, data type, state (`CONFIGURED`,
  `NOT_CONFIGURED`, `MISSING_FIELD` or `MISSING_DATASOURCE`), whether its Jira field is missing, its data source, the
  fields it depends on with any error, and its cache duration.
- **A field's configuration** (`FieldRestModel`) adds its edit view (the widget, its query, key column, JSON or XML
  columns and date format, its template and settings such as multiple values and the minimum characters to type), its
  display views (issue, navigator column, search summary, export, REST, comment and statistics), each with its own
  query and template, its search view, and whether caching, debugging, bypassing JQL security and `createmeta`
  compatibility are on. The tools leave out column sizes, line counts and the labels of empty selects.
- **A data source's summary** (`DatasourceSummaryRestModel`) has its id, name, category, response type, root URL and
  path, Zendesk subdomain and, from 8.0, whether it is on.

**How they were checked.** Unit tests cover:
- the probe, under `/rest`;
- the connected fields found in Jira's field list by type, and by name;
- a field's values rendered as plain text, the view sent, the `error` passed on, and a 403 explained;
- the options for an issue being edited, with the values of the fields it depends on, the columns, the selection, the
  paging and a warning; for an issue being created in a project, with its type; and for searching;
- the field summaries with their state, data source and dependencies, and a field whose data source is missing;
- one field's configuration with its queries, templates and settings;
- the data sources, whether each is on, and a 403 from the admin routes explained;
- a password in a URL and secret query parameters masked in data source URLs and queries.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** setting a field's value, which Jira's issue tools do with the key the options give; testing a
query, exploring a database data source's tables, and checking a field's query or template; the audits, migrations and
corrupted value repairs on the system page; the inline edit routes and service portal options; and creating, changing,
switching off and deleting fields and data sources.

## Default Values for 'Create Issue' screen

Default Values for 'Create Issue' screen, by Big Fig Tree, Marketplace key `com.gebsun.plugins.jira.defaultvalues`.
It fills in the create screen when someone picks a project and issue type: the summary, description, environment, due
date, labels, versions, components, assignee, security level, estimates and custom fields. It keeps, in its own tables,
the templates that hold those values and the schemes that give a template to each issue type and a scheme to each
project, so why a new issue's field was pre-filled can't be read from Jira's own data. Added on 2026-12-13; see the
[roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **7.4.0** for Data Center (Marketplace build 2210, released 2026-11-10), for Jira 11.0.0 to 11.3.15 |
| REST API used | `/rest/default/1.0/values/list`, the one REST resource, which the create screen calls for the values to fill in, and `/plugins/servlet/dv-export`, the configuration export on the app's admin page. Big Fig Tree publishes no REST documentation; the routes were checked against the create screen's own script |
| Tools | 3, all read-only, in the toolset `defaultvalues_templates`. `defaultvalues_getSchemes` and `defaultvalues_getTemplates`, which read the configuration export, are offered only to people `PERMISSION_FILTER` finds to be Jira system administrators (`SYSTEM_ADMIN`), as the export answers no one else |
| Detection | `GET /rest/default/1.0/values/list` at startup. The route takes only `POST`, so Jira answers 405 without running it while the app is installed, and 404 when it isn't. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** `atlassian-plugin.xml` names one REST module, `/rest/default/1.0`, two servlets, the
configuration export and a field preview for the admin page, and five Active Objects tables: templates, schemes, the
pairs of issue type and template in each scheme, the scheme given to each project, and an older per-project table.
`javap` on the resource, its beans and the servlets gave the routes, the parameters and the fields, and the create
screen's script showed how it reads the answer. No servlet filter stands in front of either, so a personal access
token works. What they check:
- **The create screen's values** (`POST /rest/default/1.0/values/list?project=&issuetype=&admin=`): only that the app
  is licensed, which a Jira administrator skips with `admin=true`. It doesn't check the project, so any signed-in user
  could read any project's defaults. The tool first asks Jira for the project and the caller's Create Issues permission
  there, and reads nothing from the app without it. It sends `admin=false`, so dates come worked out as the create
  screen shows them; `admin` missing makes the app fail. When the project's scheme has no template for the issue type
  and none for all other issue types, the app fails with a 500, which the tool explains.
- **The configuration export** (`GET /plugins/servlet/dv-export`): Jira system administrators only, and a valid
  license; it answers JSON with every template, scheme, pairing and project scheme, and the names of the projects,
  issue types, custom fields, components and versions they use. It only reads.

The create screen's values come as text, much of it JSON: the versions, components and labels as arrays of ids or
names, the assignee as an object naming the option to pick, with the person's display name, email address and avatar,
and the custom fields as an array of ids and an array of `{t, v}` objects, each a field's type and value. A template
too long for one column continues in a second (`fieldid2`, `fieldvalue2`), which the app reads first, as the tools do.
The tools give the values with the names of versions, components and custom fields where Jira or the export has them,
and the assignee as "Display Name (username)", Automatic or Unassigned; the email address and avatar are left out.
"All Unmapped Projects" is the scheme for projects given none, and a template paired with "all other issue types",
`__ALL_UNMAPPED__`, fills in for the types not paired. The tools use:

| Tool | Request |
|---|---|
| `defaultvalues_getCreateDefaults` | `GET /rest/api/2/project/{projectKey}`, `GET /rest/api/2/mypermissions?projectId=`, then `POST /rest/default/1.0/values/list?project={id}&issuetype={id}&admin=false`; the project's versions and components, and Jira's fields, only to name them |
| `defaultvalues_getSchemes` | `GET /plugins/servlet/dv-export` |
| `defaultvalues_getTemplates` | `GET /plugins/servlet/dv-export` |

**How they were checked.** Unit tests cover:
- the probe, answered 405 when the app is installed and 404 when it isn't;
- the create screen's values, sent with the project's id and `admin=false` after the Create Issues check, with
  versions, components and custom fields named and the assignee without an email address;
- nothing read from the app without Create Issues, an empty answer, and the 500 when no template applies;
- the schemes with their projects and the template for each issue type, from the export at the site root;
- the scheme a project is given, and the one for a project given none;
- the templates as stored, from the overflow columns, without email addresses, a missing template, and a 403 from the
  export explained.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** the older per-project defaults table, which the create screen's route doesn't read; and creating,
changing and deleting templates and schemes, which the app does only in its admin pages, and importing a
configuration.

## Dynamic Forms for Jira

Dynamic Forms for Jira, by Deviniti (formerly Intenso), Marketplace key `com.intenso.jira.plugin.dynamic-forms`. It
adds select lists, checkboxes and radio buttons whose options show, hide and require other fields on the create, edit
and transition screens, a field that shows and hides the screen's tabs, an options mapper, secured select lists, and
bundled fields. It keeps those rules in its own tables: for each context of a field, which fields each option shows,
which of them it makes required, with a tooltip and the message shown when one is left empty, and which tabs each
option of a linked field shows. Jira's own data can't say why a field appeared, disappeared or became required. Added
on 2026-12-13; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **8.2.9** for Data Center (Marketplace build 6132, released 2026-11-09), for Jira 11.0.0 to 11.3.15. Version 8.2.9-j10 (build 6122), for Jira 10.0.0 to 10.7.4, was checked too: it has the same routes and beans |
| REST API used | `/rest/dfcfg/1.0`, the API the app's administration pages call, served with Atlassian's REST v2. Deviniti publishes no REST documentation for it; the routes were checked against the administration pages' own scripts |
| Tools | 5, all read-only, in the toolset `dynamicforms_rules`. All but `dynamicforms_getFields` are offered only to people `PERMISSION_FILTER` finds to be Jira administrators (`ADMINISTER` or `SYSTEM_ADMIN`), as the tools read nothing for anyone else |
| Detection | `GET /rest/dfcfg/1.0/global-configuration` at startup, the three switches every issue form reads, which answers any signed-in user and changes nothing; only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** `atlassian-plugin.xml` names two REST modules, `/rest/dfcfg/1.0` over fourteen packages
and a support module, and nineteen Active Objects tables, among them the visibility rules (`DynamicSelect`), the
fields chosen for each kind of rule, the global switches, and the bundled fields with their data sources. `javap` on
the Jakarta REST resources gave the routes and their parameters, and on the beans, the fields of each answer. The app's
own name binding, which lets in Jira administrators only (`GlobalPermissionKey.ADMINISTER`), guards the field lists of
the administration pages (`/fieldsvisibility`, `/tabsvisibility`, `/mapper`), the field type conversion and the
migration audit. The routes that read a field's contexts and rules (`/configuration`), the rule graph (`/graph`) and
the consistency check (`/relatedfields/integrity`) have no access annotation and check no permission, so any licensed
Jira user may read them, though only the administration pages show them. The tools that read rules therefore first ask
Jira, as the caller, for their global permissions, and read nothing from the app unless they are a Jira administrator
or system administrator. The services behind these `GET` routes only read. No servlet filter stands in front of the
API, so a personal access token works.

The fields are found in Jira's own field list, which anyone may read, by the Dynamic Forms type in each field's schema
(`com.intenso.jira.plugin.dynamic-forms:`). The tools use:

| Tool | Request |
|---|---|
| `dynamicforms_getFields` | `GET /rest/api/2/field`, keeping the fields whose `schema.custom` starts with the app's key |
| `dynamicforms_getVisibilityRules` | `GET /rest/api/2/mypermissions`, then `GET /rest/dfcfg/1.0/configuration/contexts?customFieldId=` when no context is given, and `GET /rest/dfcfg/1.0/configuration/select?id=&contextId=` for each context, up to 10 |
| `dynamicforms_getTabRules` | `GET /rest/api/2/mypermissions`, then the contexts as above, and `GET /rest/dfcfg/1.0/configuration/tab?id=&contextId=` for each |
| `dynamicforms_getRuleGraph` | `GET /rest/api/2/mypermissions`, then `GET /rest/dfcfg/1.0/graph?contextId=` |
| `dynamicforms_getRuleProblems` | `GET /rest/api/2/mypermissions`, then `GET /rest/dfcfg/1.0/relatedfields/integrity` |

The answers:
- **Visibility rules** (`SelectRest`) give the field and context, the field's settings (`emptyValue`,
  `preserveValue`, `preserveOnEditAndTransition`, `autocomplete`), and its options, each with the fields it shows
  (`fields`: the field's id and name, `required`, `tooltipMessage`, `validationMessage` and whether the field still
  exists), whether it is picked by default or disabled, and, for a cascading list, its child options. The tools keep
  the options that have a rule, are picked by default or are disabled, and count the others.
- **Tab rules** (`TabsRest`) give the linked field whose options pick the tabs, and for each option the tab names it
  shows, stored as one string, which the tools split at commas, or read as a JSON list.
- **The rule graph** (`GraphDTO`) has a node for each field the rules link and an edge for each rule, from the field
  whose option is picked to the field it shows, with the option's name, whether the shown field is required, and the
  context. The app builds it for the field the context belongs to and every field linked to it.
- **The consistency check** (`RelatedFieldIntegrityIssue`) lists the visibility rules whose option is gone or no longer
  belongs to the field configuration the rule is kept under, with the ids of the rule, option, shown field and the
  option's field configuration and context.

**How they were checked.** Unit tests cover:
- the probe;
- the fields from Jira's field list, with the tool that reads each one's rules, and a name filter, without a
  permission check;
- one context's visibility rules, with the options without rules counted and not listed;
- every context read when none is given, and at most ten, with the others named;
- tab rules with their linked field, from comma-separated and JSON tab names;
- the rule graph with field names on each rule, and a field gone from Jira;
- the consistency check;
- nothing read from the app by someone who is neither a Jira administrator nor a system administrator, for each rules
  tool, and a 404 explained.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** the options mapper's rules, which take a linked field, its context and a mapping value; the secured
select lists, the "Hide Field And Set Default Value" field and the bundled fields, whose settings are kept on Jira's
field configuration pages rather than served by this API; the preview rules an administrator has not yet published;
and changing any rule.

## Elements Copy & Sync

Elements Copy & Sync, by Elements (formerly Exocet, by Valiantys), Marketplace key
`com.valiantys.jira.plugins.exocet.jira-plugin-exocet-pro`. It adds operations to issues that copy the issue into a new
issue, in the same project, another project or another Jira reached through an application link, or into a Confluence
page, with a field mapping that says which fields are copied and Velocity templates that fill others; synchronisations
that keep linked issues alike, copying field changes, comments and attachments; and data panels that list related
issues or pages on an issue, a board or the customer portal. It keeps all of this in its own tables. Jira's own data
shows only the copied issue and its link, not which operation or synchronisation made it or why a field changed.
Added on 2026-12-14; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **5.2.0** for Data Center (Marketplace build 2001802101, released 2026-10-05), for Jira 11.0.0 to 11.3.15. Version 4.2.1 (build 2001801881, released 2026-04-15), for Jira 10.0.0 to 10.7.4, was checked too: it has the same routes and beans |
| REST API used | `/rest/exocet/1.0/exocet/admin/models`, the API the app's administration pages call, which the app also serves under `/rest/elements-copy-sync/1.0` and forwards to from `/elements-copy-and-sync/admin/models`. Elements publishes no REST documentation for it; the routes were checked against the administration pages' own scripts |
| Tools | 5, all read-only, in the toolset `elementscopysync_configuration`, offered only to people `PERMISSION_FILTER` finds to be Jira administrators (`ADMINISTER` or `SYSTEM_ADMIN`), as the tools read nothing for anyone else |
| Detection | `GET /rest/exocet/1.0/exocet/admin/models/labels` at startup, the labels the app's configuration is filtered by, which changes nothing; only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** `atlassian-plugin.xml` names two REST modules over the same package, at `/rest/exocet`
and `/rest/elements-copy-sync`, routing modules that forward the pretty URLs of its administration and runtime pages,
and Active Objects tables for operations with their labels, permissions and targets, synchronisations, field mappings
and data panels. `javap` on the Jakarta REST resources gave the routes, and on the beans the fields of each answer,
named by their `@XmlElement` annotations. The `GET` routes the tools call go to the configuration services'
`getAll…` and `get…ById` methods and only read. No servlet filter stands in front of the API, and each resource takes
the signed-in Jira user, so a personal access token works. The configuration is shown only on the app's administration
pages, which are for Jira administrators, so each tool first asks Jira, as the caller, for their global permissions,
and reads nothing from the app unless they are a Jira administrator or system administrator. The routes that change
the configuration, back it up and restore it, and run an operation are not used.

| Tool | Request |
|---|---|
| `elementscopysync_getOperations` | `GET /rest/api/2/mypermissions`, then `GET /rest/exocet/1.0/exocet/admin/models/operations`, with Jira's projects, issue types, link types and fields to name ids |
| `elementscopysync_getOperation` | `GET /rest/api/2/mypermissions`, then `GET /rest/exocet/1.0/exocet/admin/models/operations/{id}`, `GET …/mappings/jira` and `GET …/mappings/confluence` for its mapping, and Jira's lists as above |
| `elementscopysync_getSynchronisations` | `GET /rest/api/2/mypermissions`, then `GET …/synchronisations` and `GET …/mappings/jira` for the mappings' names, and Jira's link types |
| `elementscopysync_getFieldMappings` | `GET /rest/api/2/mypermissions`, then `GET …/mappings/jira`, `GET …/mappings/confluence`, or both, and Jira's fields |
| `elementscopysync_getDataPanels` | `GET /rest/api/2/mypermissions`, then `GET …/datapanels`, `GET …/confluencedatapanels` and `GET …/operations` for the operations' names, and Jira's projects, link types and fields |

The answers:
- **Operations** (`OperationRestModel`) give the name, the labels shown on the issue in each language, whether it shows
  as a menu item or a button, whether the new issue is the parent or a child of the issue, the target, and the
  activation: whether it is on, the projects (ids; none means every project), a JQL filter, and who may run it
  (reporter, assignee, project lead, a role, a group, a user, or a group or user picked in a field), all or at least
  one of them. A Jira target gives the application link of another Jira, or none for this one, the project (`-1` means
  the issue's own project; or one from a field, or one picked when run), the issue type, the link to the source issue
  with its direction, the field mapping, what is copied (attachments, comments, issue links of which types, Confluence
  links), whether one issue is made per value of a field, the fields watchers come from, and the fields of the source
  issue it sets. A Confluence target gives the space, the parent page, or a field that picks it, the page mapping, and
  whether an existing page is updated. The tools name this Jira's ids from Jira's lists, read as the caller, and the
  app's own link kinds: `999` for sub-tasks, `-5` for epics and `-6` for Advanced Roadmaps' parent.
- **Synchronisations** (`SynchronisationRestModel`) give the link types they follow with their direction, the source
  and target JQL, the field mapping, whether they copy edits, deletions, the issue type, attachments and comments, for
  comments which ones, with what visibility and author and whether their origin is shown, whether changes follow links
  in cascade, the user they act as, and the users and groups they exclude.
- **Field mappings** (`MappingRestModel`) give the pairs of fields copied field to field and the Velocity templates
  that fill a field; **page mappings** (`PageMappingRestModel`) how a page's title, body and labels are written from an
  issue, and whether attachments are copied.
- **Data panels** (`DataPanelRestModel`, `ConfluenceDataPanelRestModel`) give where a panel shows, in which projects
  and when, the JQL or CQL it lists with, its link types, columns and totals, the operations it offers, what it hides,
  and whether it lists issues the viewer may not link.

An operation the app doesn't have is answered with a 400, which the tools explain. Ids that belong to another Jira or
Confluence, reached through an application link, are given as they are; the application link's credentials are Jira's
and are never in the app's answers.

**How they were checked.** Unit tests cover:
- the probe;
- operations with Jira's names, their activation and who may run them, a target in another Jira and a Confluence
  target, and a name filter;
- one operation in full with its field mapping, the app's own link kinds and the copied link types with their
  direction, and a Confluence operation with its page mapping;
- an operation the app doesn't have;
- synchronisations with their link types, field mapping and comment settings;
- only the page mappings when asked;
- data panels with the operations they offer, and Confluence data panels;
- Jira's ids kept when Jira's lists can't be read;
- nothing read from the app by someone who isn't a Jira administrator, for each tool, and a 404 explained.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** the global operations settings and the labels themselves; the dialog an operation opens, with
the projects, issue types and link types it offers; the issues and pages a data panel lists on an issue; the remote
Jira and Confluence lookups; running an operation, linking issues from a data panel, and changing the configuration.

## Risk Register

Risk Register for Jira, by ProjectBalm, Marketplace key `com.projectbalm.riskregister.riskregister-jira`. It turns
issues into risks: it adds Impact and Probability select fields, their residual counterparts, treatment, treatment plan,
contingency plan and realization fields, and two calculated fields that show the inherent and residual level of risk. It
keeps risk models in its own tables: a probability scale, an impact scale and levels of risk, a matrix that maps each
pair of a probability and an impact to a level, and the projects each model scores, with one default model for the
rest. Jira's own data holds only the options picked on each issue, not the level of risk they make. Added on
2026-12-15; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **9.0.1** for Data Center (Marketplace build 900000100, released 2026-11-25), for Jira 11.0.0 to 11.3.15 |
| REST API used | `/rest/projectbalm/riskregister/1.0`, the API the app's pages call, read from the app's bytecode |
| Tools | 4, all read-only, in the toolset `riskregister_risks` |
| Detection | `GET /rest/projectbalm/riskregister/1.0/models` at startup, the risk models read from the app's tables, which answers any signed-in user and changes nothing; only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** `atlassian-plugin.xml` names one REST module, at `/rest/projectbalm/riskregister/1.0`,
no servlet filter, the two custom field types, and Active Objects tables for risk models with their scales, levels,
mappings, project contexts and field configurations. `javap` on the Jakarta REST resources gave the routes, and on the
beans the fields of each answer, which the app writes with Jackson. Each resource takes the signed-in Jira user, so a
personal access token works. The model routes (`/models`, `/models/{id}`, `/models/relevant`) and the field route
(`/fields`) only read the app's tables and Jira's field configuration. The calculated risk
fields' level is worked out from the picked options' positions: `javap` on the app's risk and assessment services
showed that it takes each option's sequence in its select field as the index of a step of the model's scale, highest
rank first, and looks the pair up in the model's mappings. The tools do the same. The routes that change models and
fields, set or remove an issue's assessment, refresh a model's health, preview a deletion, and set up projects' schemes
are not used.

| Tool | Request |
|---|---|
| `riskregister_getRiskModels` | `GET /rest/projectbalm/riskregister/1.0/models`, and `GET /rest/api/2/project` for the projects the caller may browse; `GET /rest/api/2/mypermissions` when a model would be hidden |
| `riskregister_getRiskModel` | With a model id, `GET …/models/{id}?expand=context` and the projects as above; with a project key, `GET /rest/api/2/project/{key}`, then `GET …/models/relevant?project={id}` |
| `riskregister_getRisk` | `GET …/fields`, then `GET /rest/api/2/issue/{key}` with the risk fields, then `GET …/models/relevant?project={id}` for the issue's project |
| `riskregister_findRisks` | `GET …/fields` and `GET /rest/api/2/project/{key}`, then `POST /rest/api/2/search` for the issues whose Impact or Probability is set, and `GET …/models/relevant?project={id}` |

The answers:
- **Models** (`RiskModel`) give the name, the context (`singleton` for the default model, or the projects it scores,
  as ids or, with `expand=context`, ids, keys and names), the matrix's orientation, the impacts and probabilities
  (`name`, `description`, `rank`, `magnitude`), the levels of risk with their colours, and the mappings (`i`, `p`, `l`:
  an impact, a probability and the level they map to). The list (`RiskModelPrecis`) gives each model's name, context
  with project names, and stored health. The tools leave out the colours and ids, and lay the matrix out as the app
  draws it.
- **Fields** (`CustomFields`) give each of the app's fields by role, with its id, name, type and searcher, and its
  options with their id, value and sequence. The tools use the ids and sequences only.
- A risk's estimates come from Jira's issue, read as the caller: the picked option of each Impact and Probability
  field, whose sequence picks the step of the project's model. The treatment, plans and realization are given as a
  select option's value or a text field's text; any other kind of value is left out.

A model's context names the projects it applies to. So that a model is read only by someone who could meet it in Jira,
the tools show a model only when it is the default, which scores every project without a model of its own, when it
applies to a project Jira lists for the caller, or when the caller is a Jira administrator, and they name only the
projects the caller may browse. A project's model is read only after Jira has found the project or issue for the
caller.

**How they were checked.** Unit tests cover:
- the probe;
- the models listed with only the projects the caller may browse named, the others counted, and a model that applies
  only to hidden projects left out, or listed for a Jira administrator, and no permission check when none would be;
- one model's scales, levels and matrix in both orientations, without colours, and a hidden model refused unless the
  caller is a Jira administrator;
- a project's model read only after Jira finds the project, and the default model for a project without its own;
- a risk's inherent and residual level worked out from its options' positions, its plans, a user value left out, an
  issue without an assessment, and no model read for an issue Jira doesn't show;
- a project's risks found with JQL on the app's fields, a page at a time;
- every request to the app a `GET`.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** risk registers (the app's per-project settings), the matrix gadget, a model's health report, and
setting or changing an assessment or a model.

## Timetracker

Timetracker for Jira, by STAGIL by catworkx (formerly Everit), Marketplace key `org.everit.jira.timetracker.plugin`. It
gives people a calendar to log work in, and reports of the work logged by person, group, project or issue. Worklogs are
Jira's own, but the app keeps its own data beside them: the worklog attributes (categories such as Billable) people
pick for each worklog, saved report filters, cost rates and its permission settings. Added on 2026-12-15; see the
[roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **7.0.2** for Data Center (Marketplace build 201903193961, released 2026-10-27), for Jira 11.0.0 to 11.3.15 |
| REST API used | `/rest/jttp-rest/latest`, the API the app's pages call, part of which STAGIL documents as its public REST API, read from the app's bytecode |
| Tools | 3, all read-only, in the toolset `timetracker_worklogs` |
| Detection | `GET /rest/jttp-rest/latest/worklog-category/getEnabledCategories` at startup, the worklog attributes read from the app's tables, which answers the Timetracker groups the app's settings name (everyone when none is named) and changes nothing; only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** `atlassian-plugin.xml` names one REST module, at `/rest/jttp-rest` (version 4, also
served as `latest`), no servlet filter, and Active Objects tables for worklog attributes and the attributes picked for
each worklog, report filters, cost rates, permissions and settings. `javap` on the Jakarta REST resources gave the
routes, and on the beans the fields of each answer, which the app writes with Gson. Each resource takes the signed-in
Jira user, so a personal access token works. STAGIL's REST API pages (worklog query, worklog query with usernames,
worklog CRUD) agree with the bytecode. The routes that save, copy, move and delete worklogs, reset a report's
criteria, and send reminders about missing days are not used.

| Tool | Request |
|---|---|
| `timetracker_findWorklogs` | `GET /rest/jttp-rest/latest/worklog-query/withUserName?filterConditionJson=…&customFieldsFilter=[]`, then `GET /rest/api/2/issue/{key}/worklog` for each issue on the page |
| `timetracker_getWorklog` | `GET …/public/worklog/{id}`, then `GET /rest/api/2/issue/{key}/worklog/{id}` |
| `timetracker_getWorklogAttributes` | `GET …/worklog-category/getEnabledCategories`, with `queryString` when given |

The answers:
- The **worklog search** answers in a `text/html` body, so the tool asks for that type: JSON
  (`WorklogQueryResponseContainer`) when it ran, a list of rows with each worklog's details, or a sentence saying what
  was wrong, still with status 200. It is open to the reporting groups the app's settings name, and returns only the
  caller's own work unless the app's settings let the caller see other people's. An empty custom field filter keeps it
  from reading every custom field of every issue; a missing group list makes it fail, so both name lists are always
  sent. The tools keep each row's issue key and summary, project name and attributes, and leave out the costs, cost
  rate type and currency, the project's description and the issue's assignee, reporter and other fields.
- A **worklog by id** (`Worklog`) gives the issue key, start, time spent, author's user key, comment and attribute
  names.
- The **attributes** (`WorklogCategoryNameDTO`) give each enabled attribute's id and name.

So that a worklog is read only by someone who could see it in Jira, the tools return a worklog only once Jira returns
it to the caller, and take its author, start, time spent and comment from Jira. A search result counts the worklogs
left out. A worklog Jira doesn't show reads as not found, as one that isn't there does.

**How they were checked.** Unit tests cover:
- the probe;
- the search's request: the `text/html` type, the empty custom field filter, and both name lists;
- worklogs Jira hides, on an issue the caller can't browse or limited to others, left out and counted, and no costs,
  email or issue people returned;
- the sentence the search answers with instead of worklogs;
- a worklog by id read only once Jira shows it, and the same not-found answer whether Jira hides it or it isn't there;
- the attributes, and a refusal explained.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** saved report filters, the summary reports by project, issue and person, the worklog totals, the
cost reports, and logging or changing work.

## Reports and Timesheets for Jira

Reports and Timesheets for Jira, by Appfire (formerly Kaanha), Marketplace key `com.kaanha.reports`. It builds reports
over Jira's issues and worklogs, which people save, share with others and with teams, publish and email on a schedule,
and adds timesheets people submit for their manager's approval. It keeps its own data: saved reports and their pages,
teams, timesheets with their approval status, timers, non-project time, custom attributes and calculated fields. Added
on 2026-12-16; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **8.1.4** for Data Center (Marketplace build 1007530, released 2026-11-30), for Jira 11.0.0 to 11.3.15 |
| REST API used | `/rest/aio-jr/1.0`, the API the app's pages call, read from the app's bytecode; Appfire's support articles name its `/user/reports` route |
| Tools | 3, all read-only, in the toolset `reportstimesheets_reports` |
| Detection | `GET /rest/aio-jr/1.0/public/ping` at startup, which answers `UP` to anyone; the app's filter lets its public routes through without making its profile of the caller, so it changes nothing in the app's tables. Only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** `atlassian-plugin.xml` names one REST module, at `/rest/aio-jr/1.0`, behind the app's
authentication filter; a servlet for its pages; a public REST API servlet that takes the app's own per-person API token
rather than Jira's; and Active Objects tables for reports, report pages, shares, schedules, teams, timesheets, timers,
non-project hours and tasks, custom attributes and calculated fields. `javap` on the Jakarta REST resources gave the
routes, and on the beans the fields of each answer. The filter takes the signed-in Jira user, so a personal access
token works. It keeps the app's context in the HTTP session, and as the tools keep no session, each call opens a new
one and looks up the app's profile of the caller, which the app makes the first time someone uses it. So the tools call
the app one route at a time, never two at once. Appfire's support article on missing reports names
`/rest/aio-jr/1.0/user/reports` as the route My Reports loads. The public REST API, the routes that save, share, run,
publish and export reports, submit, approve and reject timesheets, and start and stop timers, and the one that hands
out the caller's own app token, are not used.

| Tool | Request |
|---|---|
| `reportstimesheets_listReports` | `GET /rest/aio-jr/1.0/user/reports` and `GET …/user/reports/shared` |
| `reportstimesheets_listTeams` | `GET …/user/teams` and `GET …/user/teams/shared` |
| `reportstimesheets_listTimesheetApprovals` | `GET …/timesheet/approvalQueue` and `GET …/timesheet/backUpApprovalQueue`, or `GET …/timesheet/pastApprovals` |

Each tool first reads `GET …/admin-read/addOnPermissions`; see below.

The answers:
- A **report** (`ReportTo`) gives its id, name, description, category, owner, pages, whether the caller owns it or may
  only read it, when it changed, its published link and access code, the people and teams it is shared with, whether
  the caller gets its scheduled email, and how its last run went. The tools keep whether it is published, not the link
  or the code, which open it to anyone, and the number of shares, not who they are; a page gives only its name, not its
  query or results.
- A **team** (`TeamTo`) gives its id, name, owner, members, member teams and who it is shared with; the tools leave out
  the last.
- A **timesheet** (`TimesheetTo`) gives its id, submitter, period, status, total, approver, raw time data and approval
  history. The tools leave out the time data and the history.
- People (`UserTo`) carry their email address, time zone and account id; the tools give only the username and display
  name.

The app shows itself, its menu item and issue panel, only to Jira administrators and the groups its settings name, or
to everyone when none is named, but its REST API doesn't check this. So each tool first asks the app which groups those
are, and Jira whether the caller is an administrator (`GET /rest/api/2/mypermissions`) or in one of them
(`GET /rest/api/2/myself?expand=groups`), and reads nothing otherwise. The other routes answer only with the caller's
own reports and teams, those shared with them, and the timesheets of the people whose timesheets they approve.

**How they were checked.** Unit tests cover:
- the probe;
- reports saved and shared, without the published link, access code, emails, people shared with or page queries;
- only the reports asked for;
- teams with their members by name only;
- timesheets waiting for approval, as approver and as a backup, without their time data or history, and past
  approvals;
- the app's group access: refused outside the groups before anything is read, and let in for members and Jira
  administrators;
- a page answered instead of data, in words, and a missing app and a refusal explained.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** running a report and reading its results, the caller's own timesheets, timers and non-project
time, calculated fields, custom attributes, scheduled emails, and saving, sharing or publishing a report or submitting,
approving or rejecting a timesheet.

## Capture for Jira

Capture for Jira, by Atlassian, Marketplace key `com.atlassian.bonfire.plugin`. Testers run exploratory test sessions
in it: each session has a project, an assignee, a status, the issues it tests, the people who join it, the notes they
take as they go, and the issues they raise from it with the app's browser extension. It keeps its own data: sessions,
notes, templates and variables, in Jira's property sets. Added on 2026-12-16; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **11.0.0** for Data Center (Marketplace version 11.0.0.1100245, build 3000584, released 2026-10-01), for Jira 11.0.0 to 11.3.15 |
| REST API used | `/rest/bonfire/1.0`, the API the app's pages and browser extension call, read from the app's bytecode; Atlassian doesn't publish it |
| Tools | 2, all read-only, in the toolset `capture_sessions` |
| Detection | `GET /rest/bonfire/1.0/plugin/details` at startup, the app's version and build, which changes nothing. Only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** `atlassian-plugin.xml` names one REST module, at `/rest/bonfire/1.0`; custom fields for
the sessions an issue was raised in and its testing status; a JQL function; project and profile tab panels; and two
servlet filters, one adding a P3P header and one serving old resource paths, neither of which signs anyone in. The app
keeps its sessions, notes, templates and variables in Jira's property sets rather than Active Objects. `javap` on the
Jakarta REST resources gave the routes and their query parameters, and on the beans the fields of each answer. Each
resource takes the signed-in Jira user, so a personal access token works, and refuses with 403 when the app's licence
isn't valid. The routes that create, start, pause, complete, share, join and delete sessions, add, change and resolve
notes, raise and unraise issues, upload attachments, send invitations and run upgrade tasks are not used.

| Tool | Request |
|---|---|
| `capture_findSessions` | `GET /rest/bonfire/1.0/sessions/filtered`, after `GET /rest/api/2/project/{key}` for each project named |
| `capture_getSession` | `GET …/sessions/{id}`, then `GET /rest/api/2/mypermissions?projectKey=` for the session's project |

The answers:
- A **session** (`SessionBean`) gives its id, name, status, assignee, link, whether it is shared, its project's id, key
  and name, the assignee's avatar links and the caller's permissions on it. The tools leave out the avatars and the
  permissions.
- One session (`FullSessionBean`) adds its additional information, as rendered HTML and as typed, the time spent, the
  issues it tests and those raised in it, its participants with when they joined and left, and its notes. The tools
  turn the HTML into text and leave out each issue's icon and REST link.
- A **note** (`NoteBean`) gives its author, when it was taken, its text as rendered HTML and as typed, its resolution,
  its tags, the author's avatar link and whether the caller may edit it. The tools keep the text, as text, and leave
  out the avatar and the edit flag.
- People are given by username and display name only.

The app's search of sessions keeps to the projects the caller may browse. A session read by id is shown only once Jira
says the caller has Browse projects in its project, the same rule, and otherwise the tool answers as for a session that
doesn't exist. Finding the project isn't enough, since Jira also shows a project to its administrators without Browse
projects.
The issues a session tests and those raised in it come from Jira's search, run as the caller, so they are only those
the caller may browse. Projects named in a search are looked up in Jira first, which also gives the ids the app takes.

**How they were checked.** Unit tests cover:
- the probe;
- sessions found with each filter and sort, and the next page, without avatars or permissions;
- a project Jira doesn't find for the caller, which isn't searched;
- one session with its notes as text, a page at a time, and its participants and issues by name and key only;
- a session in a project the caller may not browse, including one they administer without Browse projects, or without a
  project, answered as not found;
- a session the app doesn't have, a missing app and a refusal explained;
- GET requests only.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** session templates and variables, a session's activity, the test sessions gadget, and creating,
starting, pausing, completing or sharing a session, or adding a note.

## Event Calendar for Jira

Event Calendar for Jira, by Aldeva Digital, Marketplace key `aldeva.app.jira.team.calendar`. Each person has a
personal calendar, and teams keep calendars of their own, open to everyone or restricted to their owner. Their events
have a type (a regular event, out of office, holidays, vacations and others), a day or days and times, an owner, a
description, a link, and participants who answer whether they will attend. It keeps its own data: calendars, events,
participants and reminders, in its own Active Objects tables. Added on 2026-12-17; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **1.0.6** for Data Center (Marketplace version 1.0.6-SNAPSHOT, build 6003131, released 2026-09-03), for Jira 9.6.0 to 11.3.15 |
| API used | The Jira web actions the app's page calls under `/secure`, which answer JSON, read from the app's bytecode; Aldeva doesn't publish an API, and the app has no REST module |
| Tools | 3, all read-only, in the toolset `eventcalendar_events` |
| Detection | `GET /secure/EventTypesGetAction.jspa?decorator=none` at startup, the app's fixed list of event types, which reads no table and changes nothing. Only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** `atlassian-plugin.xml` names no REST module and no servlet filter: one Active Objects
module with five entities, a top navigation link, and twenty `webwork1` actions, each answering JSON through one
template. `javap` on the actions gave their parameters, the HTTP methods each allows (`@SupportedMethods`) and the
queries they run, and on the formatters the fields of each answer; the app's own scripts gave the paths. Each action
takes the signed-in Jira user, so a personal access token should work, though that's not yet checked on a live
instance. `decorator=none` keeps Jira from wrapping the answer in its page, and the app answers `{status: true, …}`,
or `{status: false, error}` with HTTP 200 when it can't. Only actions the app limits to GET are used, and none of
them writes. The actions that create, change, subscribe to and delete calendars, create, move and delete events,
answer invitations, and create a personal calendar take POST only, and are not used.

| Tool | Request |
|---|---|
| `eventcalendar_listCalendars` | `GET /secure/CalendarGetAllAction.jspa` |
| `eventcalendar_findEvents` | `GET …/CalendarGetAllAction.jspa`, then `GET …/CalendarGetEventsAction.jspa` with `calendarUuids` as a JSON list |
| `eventcalendar_getEvent` | `GET …/EventGetAction.jspa` with `uuid` and `GET …/CalendarGetAllAction.jspa`, then `GET /rest/api/2/myself` when the event's calendar isn't one of those |

The answers:
- A **calendar** gives its uuid, name, time zone, kind (personal or team), who may see it (open, open with anyone
  adding events, or restricted to its owner), colour and owner by user key and display name, and empty lists of
  projects, users and groups. The tools keep the owner's display name and leave out the colour and the empty lists.
- An **event** gives its uuid, iCalendar uid, title, type, description, link, colour, whether it lasts all day, its
  first and last day and times, its owner, its calendar, its participants by user key and display name with their
  answer, whether they organise it and their avatar link, the email addresses of participants from outside Jira with
  their answers, and the organiser's reminders. Version 1.0.6 gives its recurrence, meeting room and external link as
  null. The tools name people by display name only, count the participants from outside Jira without their addresses,
  and leave out avatars, reminders, user keys and colours. A description is the plain text people typed.

The app's list of calendars keeps to the ones it shows the caller: their personal calendar, team calendars they own
and restricted to themselves, and the open ones. Its actions that read a calendar's events, or one event or calendar by
uuid, check nothing. So events are only asked for in calendars from that list, and a calendar named that isn't in it
is refused without asking the app. An event read by uuid is shown only when its calendar is in that list or the caller
is among its participants, as the app's calendar view does for invitations, and otherwise the tool answers as for an
event that doesn't exist. An event the caller was invited to from someone else's personal calendar shows that
calendar's name but not its uuid. The app doesn't filter events by date, so the tools do: an event is found when any
of its days falls between `from` and `to`.

**How they were checked.** Unit tests cover:
- the probe, on the site rather than `/rest`, and a page in place of the app's answer;
- the calendars listed, and searched by name, without user keys;
- events found in every calendar the caller sees, in order of start, with invitations, without email addresses,
  avatars, reminders or user keys, and with the default days;
- events filtered by calendar, type and title, a page at a time;
- a calendar the caller can't see refused without asking for its events, and no calendars at all;
- an event read in a calendar the caller sees, one they were invited to, and one they may not see answered as not
  found;
- an event the app doesn't have, a missing app, a page instead of data and the app's other refusals;
- the app's answer typed as JSON or as a page;
- GET requests only.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** calendars the caller subscribed to, the event types, and creating, changing or deleting calendars
and events, or answering an invitation.

## QMetry Test Management for Jira

QMetry - Test Management for Jira (QTM4J), by QMetry, Marketplace key `com.infostretch.QmetryTestManager`. It keeps
test cases, versioned, with their steps, test cycles with an execution of each linked test case, test plans and
folders in its own tables, inside Jira projects an administrator switches it on for. Added on 2026-12-17; see the
[roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **4.14.7.4** for Data Center (build 200000353, released 2026-11-24), for Jira 11.0.0 to 11.3.15 |
| API used | The REST resources under `/rest/qtm4j/ui/latest`, the path the app's own pages call, read from the app's bytecode. They are the same resources QMetry documents as its Open API under `/rest/qtm4j/qapi/latest`, whose paths, parameters and fields the bytecode's own API annotations describe |
| Tools | 5, all read-only, in the toolset `qmetry_tests` |
| Detection | `GET /rest/qtm4j/ui/latest/projects?startAt=0&maxResults=1` at startup, one of the projects QMetry is on for, which changes nothing. Only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** `atlassian-plugin.xml` names a REST module for each of QMetry's APIs. The same Java
packages serve both `/rest/qtm4j/qapi`, the Open API QMetry documents, and `/rest/qtm4j/ui`, the one its pages call;
the resources the Open API leaves out carry the app's `@NotForOpenAPI` annotation, and none of the tools uses one. A
servlet filter in front of both refuses with 401 when no one is signed in to Jira, and with 403 when the app's licence
isn't valid. For the Open API it also asks for an `apiKey` header with a key QMetry issues from its own settings, which
a Jira personal access token can't stand in for; for the UI path it asks nothing more. So the tools call the UI path
with the Jira sign-in, and a personal access token works there. It's undocumented, so a QMetry release could change
it. When the app runs in its older 3.x mode, it answers 404 on both paths, and detection leaves it out.

| Tool | Request |
|---|---|
| `qmetry_listProjects` | `GET /rest/qtm4j/ui/latest/projects` with `startAt`, `maxResults` and `searchText`, then `GET /rest/api/2/mypermissions?projectId=…` for each project |
| `qmetry_findTestCases` | `GET /rest/api/2/mypermissions?projectKey=…` and `GET /rest/api/2/project/{key}`, then `POST …/testcases/search` with `fields`, `startAt` and `maxResults`, and `{filter: {projectId, searchText, archived}}` |
| `qmetry_getTestCase` | `GET …/testcases/{idOrKey}` for its versions (unless one is named), `GET …/testcases/{idOrKey}/versions/{no}` with `fields`, `GET /rest/api/2/mypermissions?projectId=…`, then `POST …/testcases/{id}/versions/{no}/teststeps/search`, and `mypermissions` again for each other project a shared test case's steps come from |
| `qmetry_findTestCycles` | As `qmetry_findTestCases`, with `POST …/testcycles/search` |
| `qmetry_getTestCycle` | `GET …/testcycles/{idOrKey}` with `fields`, `GET /rest/api/2/mypermissions?projectId=…`, then `POST …/testcycles/{id}/testcases/search` with `fields` and `{filter: {}}`, and `mypermissions` again for each other project its test cases come from |

People are named through `GET /rest/api/2/user?key=…`, once for each user key the app's answer names, unless the app
gave the display name itself.

The searches are POSTs that read. One side effect: the first search of test cases in a project whose order numbers
the app hasn't yet brought up to date starts its one-time background renumbering of them, as opening the app's test
case list does. The tools name the fields they want with `fields`, from the app's own lists of fields.

The answers:
- A **project** gives its Jira id, key and name, whether QMetry and its own permissions are switched on there, and
  its settings. The tools keep the id, key, name and whether QMetry's permissions are on.
- A **test case** gives its id, key, version, summary, description, precondition, status, priority, assignee,
  reporter, whether it is automated, parameterised or archived, its estimated time, labels, components, fix versions,
  sprint, folders, who created and last changed it and when, and its custom fields. People are user keys. The tools
  keep the rest and name people by display name, and leave out custom fields, colours, icons and internal ids.
- A **step** gives its order, step, test data and expected result, the number of attachments, an attachment's file name
  and path, and internal ids. The tools keep the first four and the attachment count. A step can instead link a shared
  test case: the app then gives that test case's key, version, summary and Jira project with its steps, and the tools
  keep the key, version, summary and steps.
- A **test cycle** gives the same as a test case, without versions, steps and precondition, and with its planned dates,
  test case count, defect count, estimated and actual time and how many test cases have each result.
- A **test case in a cycle** gives the test case's id, key, version, summary and Jira project with its latest execution:
  its result, assignee, who ran it, planned date, environment, build, actual time, defect count and comment, and the
  execution's internal ids. The tools keep those but the project and the internal ids.

Descriptions, preconditions, steps and comments can be HTML from the app's editor, and are turned into text.

QMetry checks its own project permissions (`PermissionManager.checkPermission`) only where an administrator switched
them on for the project; elsewhere it lets anyone signed in read any test asset, and its list of projects names every
project it is on for, whoever asks. So the tools check Jira's Browse projects permission themselves, with
`mypermissions`, not merely that Jira finds the project, since Jira also shows a project to its administrators who may
lack Browse projects. A search is asked only for a project the caller may browse, and otherwise answers as for a project
that doesn't exist; the app keeps its test case and test cycle searches to the project they name. A test case or cycle
read by id or key is shown only once Jira says the caller may browse its project, and otherwise answers as for one that
doesn't exist. The list of projects keeps only those the caller may browse.

Two answers can reach into other projects. Where QMetry's setting lets a cycle link test cases from other projects, the
search of a cycle's test cases returns all of them, each with its project's Jira id. And a step can link a shared test
case from any project, whose steps the app puts in the step's place, with that project's Jira id. The tools keep those
rows only from projects the caller may browse, asking Jira once a call for each project, and leave the others out
entirely, counting them as `testCasesHidden` or `stepsHidden`. A row without its project's id is judged by the project
key its own key starts with, and left out when it has neither.

**How they were checked.** Unit tests cover:
- the probe, on the UI path, and a 404 for a missing app;
- the projects listed, keeping only those the caller may browse, including one they administer without Browse
  projects;
- test cases and test cycles found by the project's Jira id, with people by display name only and no user keys,
  colours, icons or custom fields;
- no search asked of the app for a project the caller may not browse or that Jira doesn't show them;
- a test case read at its latest version and at a named one, with its steps as text, a page at a time, without
  attachment file names or paths;
- a shared test case's steps shown from a project the caller may browse, and left out and counted from one they may
  not, with Jira asked once for each project;
- a test case and a test cycle in a project the caller may not browse answered as not found, without asking for their
  steps or test cases;
- a test cycle read with its test cases' latest results, a page at a time;
- a cycle's test cases from a project the caller may not browse left out and counted, with Jira asked once for each
  project, judged by the key's project when the app leaves out the project id, and left out when it gives neither;
- an id the app doesn't have, and the app's refusals;
- GET requests and the app's searches only.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** test plans, folders, test case executions in detail with their step results, linked requirements
and defects, custom fields, the Open API with QMetry's API key, and creating, changing, executing, linking, archiving or
deleting anything.

## Easy Templates for Jira

Easy Templates - Work (Issue) Templates for Jira, by AppLiger, Marketplace key `com.appliger.jira.templates`. A
template creates a tree of issues, such as an epic with its stories and their sub-tasks, filling in each one's fields,
and can ask for values, its variables, when it is used. A template is offered in all projects or kept to some, and can
be a project's default for an issue type. The app keeps everything in its own table. Added on 2026-12-18; see the
[roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **3.0.2** for Data Center, in its two builds: 3.0.2.j10 (build 3003467) for Jira 8.0.0 to 10.7.4, and 3.0.2.j11 (build 3003457) for Jira 11.0.0 to 11.3.15, both released 2026-11-24 |
| API used | The REST resources under `/rest/et/api/1.0` that the app's own pages call, read from the app's bytecode and scripts; AppLiger doesn't publish an API for Data Center |
| Tools | 2, both read-only, in the toolset `easytemplates_templates` |
| Detection | `GET /rest/et/api/1.0/platform/context` at startup, which answers whether Jira Software is installed, reads no template and changes nothing. Only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** `atlassian-plugin.xml` names one REST module, `/rest/et/api/1.0`, and one Active Objects
table of keyed entries. The app's pages are scripts that keep their data in that table as JSON, through the module's
storage resource. `javap` on the two resources gave their routes and checks, and the scripts gave the keys and the
shape of each entry: `template-meta-<id>` describes a template, `template-<id>-issue-<issue id>` holds each issue it
creates, and `template-usage-<id>` when it was last used. The two builds differ only in their Java REST package
(`javax` against `jakarta`). Every route asks only that someone is signed in to Jira, so a personal access token works.
The reads are GETs and change nothing. The routes that create, change and delete entries, record that a template was
used, and empty the table are not used.

| Tool | Request |
|---|---|
| `easytemplates_listTemplates` | `GET /rest/et/api/1.0/storage/entries/template-meta-` and `…/entries/template-usage-`, `GET /rest/api/2/mypermissions?projectId=…` and `GET /rest/api/2/project/{id}` once for each project the templates name, `GET /rest/api/2/user` for who created them, and `GET /rest/api/2/issuetype` when one is a project's default; with a project, `mypermissions?projectKey=…` and `GET /rest/api/2/project/{key}` first |
| `easytemplates_getTemplate` | `GET …/storage/entry/template-meta-{id}`, `mypermissions` and `project/{id}` for its projects, then `GET …/storage/entries/template-{id}-issue-` and `…/entry/template-usage-{id}`, `mypermissions` again for each other project its issues are created in, `GET /rest/api/2/field`, `GET /rest/api/2/user` for the people it names, and `GET /rest/api/2/issuetype` when it is a project's default |

The app matches `entries/{prefix}` with SQL `LIKE`, so the tools keep only the keys they expect from its answer, and a
template id may hold only letters, digits and `_ . : -`.

The answers:
- A **template** gives its id, name, issue type, whether it creates child issues, its issues by id with their names,
  levels and icons, the tree they form, its variables, whether it is open to all projects or kept to some by Jira
  project id, the project and issue type pairs it is the default for, and its creator's user key or username. The
  tools keep those, name projects by key and name and the creator by display name, and leave out icons.
- An **issue** gives its field values as Jira's create issue API takes them, by field id, the fields the template
  switches off, those it works out with a function when used, and the Jira issue it was made from. The tools name each
  field as Jira's field list does, and give options, versions and components by name, cascading options as "parent >
  child", people by display name, and HTML as text, cut at 4,000 characters. They name the fields worked out when used
  without their functions. They leave out the switched-off fields, the issue it was made from, attachments, and fields
  that point at other issues or projects (parent, epic link, parent link, issue links, project pickers), which they
  count.
- A **variable** gives its label, description, type, whether it is required, its options, its default and the issues
  that use it. The tools keep those, counting the issues, and leave out a person's default.
- A template's **last use** is a time, which the tools give as a date.

The app shows any template, and every issue in it, to anyone signed in: its storage routes check nothing more. Its
pages offer a template in a project when it is open to all projects or kept to that one. So the tools show a template
only when it is open to all projects or kept to one Jira says the caller may browse. They ask with `mypermissions`,
not merely whether Jira finds the project, since Jira also shows a project to its administrators who may lack Browse
projects. A template's projects the caller may not browse are counted as `projectsHidden`, not named, and its defaults
are given only in projects they may browse. Asked for one project, the tool first checks that project the same way. An
issue of a template can name the project it is created in: one in a project the caller may not browse is left out
entirely and counted as `issuesHidden`. A template that isn't there, or that the caller may not see, answers the same.

**How they were checked.** Unit tests cover:
- the probe, and a 404 for a missing app;
- the templates listed, keeping only those open to all projects or kept to a project the caller may browse, leaving
  out one kept to a project they administer without Browse projects and one kept to no project, with hidden projects
  counted, defaults only in browsable projects, people by display name only and a last use as a date;
- the list kept to one project and to a name, a page at a time, and nothing read from the app for a project the caller
  may not browse;
- a template read with its variables, without a person's default, and its issues in the tree's order: fields named as
  Jira names them; options, cascading options, people and HTML turned into names and text; switched-off fields and
  functions left out; fields that point at other issues or projects left out and counted; an issue in a project the
  caller may not browse left out and counted; and entries the template doesn't list ignored;
- a template's issues a page at a time;
- a template kept to projects the caller may not browse, and one that isn't there, answered as not found without
  reading its issues;
- template ids that would widen the app's match, refused before any request.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** creating issues from a template, and creating, changing, copying or deleting templates.

## SIL Engine

SIL Engine for Power Suite, by Appfire, formerly cPrime, Marketplace key `com.keplerrominfo.jira.plugins.commons`. It
is the SIL scripting language that Power Scripts and the other Power apps are built on: the SIL Manager, where the
scripts are kept as files on the Jira server, and the language's documentation of each routine. SIL scripts can name a
custom field by an alias the app keeps, and the app indexes where its scripts use each field. Added on 2026-12-18; see
the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **8.2.1** for Data Center (build 2828), released 2026-11-26, for Jira 11.0.0 to 11.3.15 |
| API used | The REST resources under `/rest/keplerrominfo/refapp/latest` and `/rest/keplerrominfo/commons/latest` that the SIL Manager and the app's administration pages call, read from the app's bytecode and scripts |
| Tools | 6, all read-only, in the toolset `silengine_scripts`, offered only to people `PERMISSION_FILTER` finds to be Jira administrators (`ADMINISTER` or `SYSTEM_ADMIN`), as the app answers no one else |
| Detection | `GET /rest/keplerrominfo/commons/latest/common/issuetype/expand` at startup, without issue type ids, which answers an empty list to anyone signed in, reads nothing and changes nothing. Only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app comes as an OBR holding the SIL Engine jar. Its `atlassian-plugin.xml` names two
REST modules, `/rest/keplerrominfo/commons` and `/rest/anova`, and its manifest loads a third,
`/rest/keplerrominfo/refapp`, from a second descriptor in the jar. `javap` on their resources gave the routes and the
checks, and the scripts of the SIL Manager and the administration pages gave the shape of the answers. Every route the
tools call answers only Jira administrators, with Administer Jira or System administrator, which the app checks itself
for the signed-in user, so a personal access token works. The reads are GETs and change nothing. The routes that save,
copy, move and delete files, run, check and debug scripts, and change the SIL configuration, the aliases and the SIL
security settings are not used.

| Tool | Request |
|---|---|
| `silengine_listScriptFiles` | `GET /rest/keplerrominfo/refapp/latest/explorer/tree` for the trees; with a tree, `GET …/explorer/tree/{tree}/children` for its top directories, then again with `key` naming the directory |
| `silengine_getScriptFile` | `GET …/explorer/tree/{tree}/children` for the tree's top directories, then `GET …/explorer/content/{tree}?key=…` |
| `silengine_searchHelp` | `GET …/help/search?q=…` |
| `silengine_getHelpArticle` | `GET …/help/article?id=…` |
| `silengine_getFieldAliases` | `GET /rest/keplerrominfo/commons/latest/admin/aliases/entries` and `GET /rest/api/2/field` |
| `silengine_findFieldUsage` | `GET …/commons/latest/admin/cf/{field id}/usage` and `GET /rest/api/2/field` |

The answers:
- A **tree** is a set of files the SIL Manager shows, such as `kepler.home`, the folder its scripts are kept in. The
  tools give its name, and its label when the app has text for one.
- A **file or directory** gives its path on the Jira server, which is also its key, its name, its type, and properties
  for the editor. The tools keep the path, name and type, list directories first and then files, each by name, and
  give a page at a time.
- A **file's content** gives its text and when it last changed. The tools give the text as stored, as they do
  ScriptRunner's script files, with its line count and the time as a date.
- A **documentation article** is a routine, with its syntax, parameters, return type and an example, or a topic. It
  gives its id, title, the version it is available since, a link to Appfire's documentation, keywords, related
  articles, and sections of paragraphs, code, warnings, lists and links. The tools keep those, turn HTML in a
  paragraph into text, and keep code as written. The search matches one word against the articles' keywords, or
  failing that, words that sound like it, as the SIL Manager's help does.
- **Aliases** are given by custom field id. The tools add the field's name from Jira's field list and leave out fields
  without an alias.
- A **usage** names the script file by its path, with the line, whether the file is one of the app's own, and the
  integration point, such as a listener, a script is kept in. The tools keep those and leave out the key the SIL
  Manager opens the file with.

The app answers every route the tools call only for Jira administrators and checks it itself, so the tools add no check
of their own: anyone else gets the app's refusal, which the tools explain. Reading a file, the app also applies its own
SIL security settings, which can keep a file even from an administrator. Files, documentation and aliases aren't kept
by project, and none of the answers names a person.

**Paths.** The SIL Manager names each file by its path on the Jira server, and the tools take that path from the
caller, so they keep every path they send to the SIL Manager's trees. Before listing a directory or reading a file,
they list the tree's top directories, and send the path only when it is one of them or lies under one. Paths are split
on both `/` and `\` and compared a whole segment at a time, so `/silprograms-old` isn't under `/silprograms`, and a
relative path isn't under an absolute one. A path with a `.` or `..` segment, NUL, or a drive letter past its start is
refused before the app is asked anything, and so is every path in a tree the app lists no top directory for. The list
of trees, `GET …/explorer/tree`, gives only each tree's name and label, so the top directories come from the tree
itself.

The app keeps to its trees as well, as the bytecode of 8.2.1 shows. It finds a key by walking down from the tree's top
directories and comparing whole keys (`BaseContentTree.getNodeData` and `getChildrenOf`), so a key that isn't one of
the tree's files or directories finds nothing: the directory listing comes back empty, and the file read with no
content, which the tools answer as not found. Before it reads a file, `ExplorerRestService.treeKeyInvalid` resolves the
key to its canonical path, following `..` and links, and Jira's SIL security checker answers a 403 unless that path
lies in a directory SIL may use: its SIL home and Kepler home directories, the Java temporary directory, the `data`,
`export`, `import`, `tmp` and `log` directories of Jira's home, and those named by the `sil.allowed.dirs` system
property. The tools can't tell a link from a directory; when a file is read, the app resolves links before that check.

**How they were checked.** Unit tests cover:
- the probe, and a 404 for a missing app;
- the trees listed, without a label the app has no text for;
- a directory listed directories first, then files by name, a page at a time, the top of a tree read without a key,
  and nothing asked for a directory named without its tree;
- a file read as stored, with its line count and when it last changed;
- the app's refusals for anyone but an administrator and for no one signed in, and a file it doesn't have, whether it
  answers a 404 or nothing;
- paths outside the tree refused before the app is asked for them: absolute paths elsewhere on the server, `..` with
  either separator, `.`, NUL, a sibling directory whose name starts with the tree's, a relative path, another drive
  letter, and every path in a tree the app lists no top directory for, with a file under the tree still read;
- paths compared a whole segment at a time on either separator, on Unix, Windows and UNC roots;
- the documentation searched by one word, and a routine's article read with HTML turned into text, code kept as
  written and lists kept, and an id it doesn't have answered as not found;
- the aliases listed with the fields' names and by search, and without names when Jira doesn't give its fields;
- where scripts use a field, in files by line and in integration points, a page at a time, without the editor's key;
- GET requests only.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** the SIL Manager's search by file name, the script templates under `/rest/anova`, the SIL
configuration and security settings, and saving, moving or deleting files and running, checking or debugging scripts.
Power Scripts' listeners, scheduled jobs, issue panels, Live Fields and workflow functions, which Power Scripts keeps,
are read by its own tools: see [Power Scripts for Jira](#power-scripts-for-jira).

## Requirements & Test Management for Jira

Requirements & Test Management for Jira, by Deviniti, Marketplace key `com.deviniti.atlassian.apps.rtm`. It keeps
requirements, test cases, test plans, test executions and defects as Jira issues, files each in a folder tree of its
project, and keeps in its own tables what Jira doesn't: which test cases cover a requirement, a test case's steps, a
plan's test cases, and each test case execution with its result, its steps' results and the defects raised on it.
Added on 2026-12-20; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **11.6.2-J11** for Data Center (build 1005593), released 2026-10-06, for Jira 11.0.0 to 11.3.15 |
| API used | The app's REST API for automation under `/rest/rtm/1.0/api`, which Deviniti documents, read from the app's bytecode |
| Tools | 6, all read-only, in the toolset `rtm_tests` |
| Detection | `GET /rest/rtm/1.0/testkey/mcp-dc-probe` at startup, which answers whether a test key no item has is free, reads nothing else and changes nothing. Only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app's `atlassian-plugin.xml` names one REST module, `/rest/rtm/1.0`, which serves both
the API the app's own pages call and the API Deviniti documents for automation. `javap` on the automation API's
resources and the services behind them gave the routes, the checks and the shape of the answers, which Deviniti's REST
API documentation confirms in outline. Its routes take the signed-in Jira user, so a personal access token should work;
Deviniti documents Jira's basic authentication. The reads are GETs and change nothing. The routes that create, change,
move, import and delete items, save results and steps, add defects and attachments, and the internal API the app's
pages call, are not used.

| Tool | Request |
|---|---|
| `rtm_getTree` | `GET /rest/api/2/mypermissions` and `GET /rest/api/2/project/{key}`, then `GET /rest/rtm/1.0/api/v2/tree/{project id}/{tree}` |
| `rtm_getRequirement` | `GET …/api/requirement/{test key}` |
| `rtm_getTestCase` | `GET …/api/v2/test-case/{test key}` |
| `rtm_getTestPlan` | `GET …/api/test-plan/{test key}` |
| `rtm_getTestExecution` | `GET …/api/v2/test-execution/{test key}`, then `GET …/api/v2/test-case-execution/{test key}` for each test case execution on the page |
| `rtm_getTestCaseExecution` | `GET …/api/v2/test-case-execution/{test key}` |

Every tool asks Jira's search, `POST /rest/api/2/search` with `id in (…)`, which of the issues the app names the
caller may see, and all but `rtm_getTree` ask `GET /rest/api/2/user` for the display names of the people it names.

The answers:
- A **tree** is one of a project's trees of requirements, test cases, test plans, test executions or defects: folders,
  and the issues filed in them, each with its test key. The app gives it whole; the tools walk it depth first, in the
  app's order, give each folder and issue with the names of the folders above it, and give a page at a time.
- A **test key** names an item for the app. It is usually the issue's key, and a folder has one too.
- A **requirement**, **test case**, **test plan** and **test execution** each give the issue's test key, project,
  summary, description, status, priority, assignee, labels, components, versions and folder. A requirement adds its
  epic name and the test cases covering it; a test case its environment, estimate, preconditions, steps and the
  requirements it covers; a test plan its test cases and the test executions made from it; and a test execution its
  result, its test plan and its test case executions, a page at a time, each with its test case.
- A **step** gives its number and its cells by column name, such as the action, input and expected result, as text. A
  test case execution's steps add each step's status, actual result and defects.
- A **test case execution** gives its result, priority, assignee, environment, when it was run, the time it took as the
  app gives it, its test case and test execution, preconditions, steps, and the defects raised on it.
- Descriptions are Jira's wiki markup, kept as written. Preconditions, cells and actual results can be HTML from the
  app's editor, which the tools turn into text. Estimates are Jira's original estimate, in seconds.

Left out: ids, colours, attachments and evidence files, custom fields, and people's user keys; people are named by
display name only. Step groups a test case shares from another are left out and counted, because the app doesn't say
which test case they come from, and so whether the caller may see it.

The app reads a requirement, test case, test plan or test execution through Jira's issue service as the caller, so
Jira decides who may see it, and answers an item of another kind as not found. It doesn't check the rest, as the
bytecode of 11.6.2-J11 shows, so the tools do:
- **Trees.** The tree route doesn't check the project, so the tools ask for a tree only once Jira says the caller may
  browse the project, and show each issue in it only when Jira's search finds it for the caller, counting the others.
- **Linked issues.** The test cases covering a requirement, the requirements a test case covers, a plan's test cases
  and test executions, a test execution's test plan, and the defects raised on an execution and its steps are read
  without a check, and can be in other projects. Each is shown only when Jira's search finds it for the caller, and the
  others are counted without naming them.
- **Test case executions.** The app reads one by its test key without asking Jira anything, so the tools show one only
  when Jira's search finds both its test case and its test execution for the caller, and otherwise answer as for one
  that doesn't exist. A test execution's list of them can name test cases in other projects, so each on the page is
  shown only when Jira shows its test case, and the others are counted.

The app answers an item it doesn't have, or one Jira doesn't show the caller, with a 400 and a message; the tools give
the same answer for both, without the app's message. Test keys are checked before the app is asked: letters, digits,
`_`, `.` and `-`, starting with a letter or digit, so a key can't reach another route.

**How they were checked.** Unit tests cover:
- the probe, and a 404 for a missing app;
- a tree read depth first with each item's folders, a page at a time, issues Jira doesn't show counted, no tree asked
  for in a project the caller may not browse, and a project the app isn't on for;
- a requirement with the test cases covering it that Jira shows, and people named by display name;
- a test case with its steps as text from HTML, shared step groups and attachments left out, and the requirements it
  covers;
- a test plan with its test cases and test executions;
- a test execution's test case executions a page at a time, each shown only when Jira shows its test case;
- a test case execution with each step's result and defects, and answered as not found when Jira doesn't show its test
  case or its test execution;
- the app's refusals answered alike, without its message, a missing app, no one signed in, and a test key refused
  before the app is asked;
- GET requests only, and Jira's search.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** reading defects on their own, a test case's executions across test executions, the requirements
API's version 1, the status of a test execution still being created, comments on test case executions, which the app
reads through a PUT, shared step groups, attachments and evidence files, custom fields, and every write: creating,
changing, moving and deleting items, saving results, and adding defects and attachments.

## Canned Responses Pro Templates for Jira

Canned Responses Pro Templates for Jira, by Appfire, Marketplace key `com.spartez.jira.plugins.commenttemplates`. It
keeps reply templates that people add to a comment from Jira's comment editor: personal ones each person keeps for
themselves, global ones Jira administrators keep for every project, and ones kept to a project. A template's text is
Jira wiki markup with macros, such as `$reporterName$` or `$issueKey$`, that the app fills in when the template is used.
The app keeps them in its own tables. Added on 2026-12-20; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **4.0.5** for Data Center (build 100002881), released 2026-11-24, for Jira 11.0.0 to 11.3.15 |
| API used | The REST resources under `/rest/comment-templates/1.0` that the app's comment editor calls, read from the app's bytecode |
| Tools | 2, both read-only, in the toolset `cannedresponses_templates` |
| Detection | `GET /rest/comment-templates/1.0/license` at startup, which answers anyone whether the app's licence is valid, reads no template and changes nothing. Only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app comes as an OBR holding its jar. Its `atlassian-plugin.xml` names one REST
module, `/rest/comment-templates/1.0`, and Active Objects tables for templates, the projects they are kept to, and the
app's settings. `javap` on the module's resources and the services behind them gave the routes, the checks and the
shape of the answers. Every route takes the signed-in Jira user, so a personal access token works. The reads are GETs
and change nothing. The routes that create and delete templates, export, import and delete them in bulk, import Jira
Service Management's canned responses and read or change the app's settings are not used, nor is the route that fills
a template in for an issue.

| Tool | Request |
|---|---|
| `cannedresponses_listTemplates` | `GET /rest/comment-templates/1.0/templates`; with a project, `GET /rest/api/2/mypermissions?projectKey=…` first, then `…/templates?projectKey=…` |
| `cannedresponses_getTemplate` | The same requests as `cannedresponses_listTemplates`, for the template's project, then `GET …/template/unrendered?template=…&projectKey=…` |

The answers:
- The **list** gives each template's id, name and scope: `USER` for the caller's own, `GENERAL` for a global one, and
  `PROJECT:<key>` for a project's. With a project, it also says whether the app offers templates to the caller there
  at all: it does when the app is switched on for the project and the caller administers the project or is in a role
  or group the app's settings allow. The tools name each template by its scope and id, as the app's comment editor
  does, for example `PROJECT:SUP:12`, and keep its name.
- A **template** gives its name and its text, unfilled. The tools keep the name, and the text as written, wiki markup
  and macros included; HTML is turned into text, and text over 20,000 characters is cut.

Left out: the template's owner, which the list doesn't give, the app's settings and who may use templates in a project,
and a template filled in for an issue, which would add the names of the issue's reporter, assignee and the caller and
its last comment, which Jira's issue tools already give.

The list always gives the caller's own personal templates. The tools add the global templates and a project's own only
when a project is given, as the comment editor offers them on an issue, and before asking the app about a project,
they ask Jira with `mypermissions` whether the caller may browse it, not merely whether Jira finds it, since Jira also
shows a project to its administrators who may lack Browse projects. A project the caller may not browse is answered as
not found, and the app is asked nothing. From the app's answer the tools keep only personal templates, the global ones
and the project's own, and count any other template as `templatesHidden` without naming it. A template's text is read
only when the list gives that template to the caller: a personal template without a project, a global one in a
project, and a project's template in its own project. Any other template is answered as not found. Canned Responses
has no templates shared with a group; groups and project roles only decide who may use the templates of a project,
which the app checks itself.

**How they were checked.** Unit tests cover:
- the probe, and a 404 for a missing app;
- the caller's own templates listed without a project, with the global ones left for a project;
- a project's templates listed with the global ones and the caller's own, templates of other scopes counted without
  naming them, by name and a page at a time, and a project where the app offers no templates;
- nothing asked of the app for a project the caller may not browse, including one they administer without Browse
  projects;
- a personal template read without a project, and a project's template read in its own project with HTML as text;
- a global template read only in a project, and a project's template refused in another project;
- a template the list doesn't give the caller answered as not found without reading its text, whatever scope it is
  asked for under, and malformed template names refused before any request;
- the app's refusal explained.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** a template filled in for an issue, the app's settings and who may use templates in a project, the
templates used by its Jira Service Management automation action and workflow post function, and every write: creating,
changing and deleting templates, and adding one to a comment.

## ESU - Progress Bars, Budget & Hierarchy Sum-Up

ESU - Progress Bars, Budget & Hierarchy Sum-Up, by APTIS, Marketplace key `aptis.plugins.epicSumUp`. It sums values up
an issue hierarchy it is set up for: an epic's issues, sub-tasks, Advanced Roadmaps children and issues linked as
containers, at every level. For each issue type, its panel shows the fields it sums: time spent and estimated, number
fields such as story points split into resolved and unresolved issues and measured against a budget field, issues
counted by status category or fix version, calculated progress bars, and counts of attachments, comments and links.
It keeps its settings in its own tables and computes the sums when asked. Added on 2026-12-21; see the
[roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **4.9.0.1.jira11** for Data Center (build 400900070), released 2026-12-17, for Jira 11.0.0 to 11.3.15 |
| API used | The REST resources under `/rest/aptis/plugins/epicSumUp/1.0` that the app's issue panel calls, read from the app's bytecode |
| Tools | 2, both read-only, in the toolset `esu_sumups` |
| Detection | `GET /rest/aptis/plugins/epicSumUp/1.0/licenseValidator` at startup, which says whether the app's licence is valid, reads no issue and changes nothing. Only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app comes as a jar. Its `atlassian-plugin.xml` names one REST module,
`/rest/aptis/plugins/epicSumUp/1.0`, Active Objects tables for its settings, layouts, gadgets, custom field values and
usage statistics, custom field types and JQL functions. `javap` on the module's resources and the services behind them
gave the routes, the checks and the shape of the answers. Every route takes the signed-in Jira user, so a personal
access token works. The vendor's help center documents only the Cloud app, with no REST reference, so the routes were
checked against the bytecode alone. The sum-up is a GET, and the hierarchy a POST that only searches; neither changes
anything, and neither records the usage statistics the app keeps for its gadgets and custom fields. The routes that
change the app's global and project settings, layouts and gadgets, log work, and delete its statistics are not used.

| Tool | Request |
|---|---|
| `esu_getSumUp` | `GET /rest/api/2/issue/{key}?fields=summary` first, then `GET /rest/aptis/plugins/epicSumUp/1.0/issueProgress/{issue id}` |
| `esu_listHierarchy` | `GET /rest/api/2/issue/{key}?fields=summary` first, then `POST …/issueCollector` with `{"issueId": …, "fields": []}`, then `POST /rest/api/2/search` with `id in (…)` for the page's issues and their parents |

The answers:
- The **sum-up** gives a result for each field the panel shows for the issue's type, keyed by the field's id, beside
  the panel's settings for each field and the names of the Jira fields it sums and budgets against. The tools keep
  each field's id and name, its description, whether epics and sub-tasks are included, its time unit and budget field,
  and the result's numbers: a sum; a total split into resolved and unresolved issues with its budget; time spent,
  original and remaining estimates; issues counted by status category or fix version, with the category's or
  version's name; a progress bar's parts; or several sums at once. Colours, the panel's layout and display settings,
  Jira's time tracking settings, and whether the caller may edit issues are left out.
- The **hierarchy** gives each issue below the one asked about with its id, key, the app's node type for it, such as
  `epic`, `container` or `subTask`, the ids of its parents in the hierarchy, and the fields asked for. The tools ask
  for no fields, take the key and summary from Jira's search, and give the node type and the parents' keys.

Left out: the panel's ESU custom fields, which Jira's own issue tools already read, the app's global and project
settings, its layouts and gadgets, and its usage statistics.

The app reads the issue a request names by id without checking that the caller may see it. The tools first ask Jira's
issue API for the issue, as the caller, and ask the app only about an issue Jira shows them, by the id Jira gives; an
issue Jira answers 404 for is answered as not found, and the app is asked nothing. The app finds the issues below it
with Jira's search, as the caller, so the sums and the hierarchy cover only issues the caller may see. The tools still
name an issue of the hierarchy, or a parent, only when Jira's own search finds it for the caller, and count the
others on the page as `issuesHidden` without naming them.

**How they were checked.** Unit tests cover:
- the probe, and a 404 for a missing app;
- an issue's sum-ups read by the id Jira gives it, with each kind of result shaped, field and budget names from Jira,
  built-in fields named, and colours and settings left out;
- nothing asked of the app about an issue Jira doesn't show the caller, for either tool;
- the hierarchy listed with parents and node types, the issue itself left out, an issue Jira's search doesn't find for
  the caller counted without naming it or naming it as a parent, and malformed entries skipped;
- the hierarchy a page at a time, asking Jira's search only about that page and its parents;
- anything but an issue key refused before any request, and the app's refusal explained.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** sums for chosen fields only, the panel's ESU custom fields, the app's settings, layouts and
gadgets, its JQL functions, which Jira's search already runs, and every write: changing values, logging work, and
changing settings.

## Agile User Story Map, Portfolio Roadmaps & Persona for Jira

Agile User Story Map, Portfolio Roadmaps & Persona for Jira, by DevSamurai, Marketplace key
`com.devsamurai.plugin.jira.story-mapping`. It lays a project's backlog out as a story map: goals across the top, the
epics and stories placed on each goal below, releases or sprints as rows, with personas, milestones and notes beside
them. It keeps goals, personas, milestones and notes in its own tables, and marks the issues on a goal with an issue
property. Added on 2026-12-21; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **8.0.19-j12** for Data Center (build 1008655), released 2026-12-16, for Jira 12.0.0; 8.0.18-j11 is the build for Jira 11 |
| API used | The plugin servlets under `/plugins/servlet/smb` that the app's story map calls, read from the app's bytecode, and Jira's own search |
| Tools | 5, all read-only, in the toolset `storymap_maps` |
| Detection | `GET /plugins/servlet/smb/app` at startup, which gives the app's version, reads none of its tables and changes nothing. Only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app comes as an OBR holding its jar. Its `atlassian-plugin.xml` names Active Objects
tables for goals, personas and their properties, modules and images, milestones, notes, filters, settings and
portfolio boards; plugin servlets under `/plugins/servlet/smb` for each of them; a REST module at `/rest/smb/1.0` for
portfolio boards; and an issue property, `goalId`, indexed for JQL. `javap` on the servlets and the services behind
them gave the routes, the checks and the shape of the answers. A servlet filter in front of the servlets only asks
that a Jira user is signed in, so a personal access token works. The vendor documents no REST API, so the routes were
checked against the bytecode alone. Only GET routes are called; the others create, change, rank and delete goals,
personas, milestones and notes, change issues, versions and the app's settings, and answer the app's licence.

Two of the GET routes can write, as the app's own story map does each time it opens: the goal list saves a new rank
for goals that share one, and reading a persona the app has tied to a portfolio board moves it off the project. Each
tool's description says so; nothing else changes.

| Tool | Request |
|---|---|
| `storymap_listGoals` | `GET /rest/api/2/mypermissions?projectKey=…` and `GET /rest/api/2/project/{key}` first, then `GET /plugins/servlet/smb/goal?projectId={id}`, then `GET /rest/api/2/user` for its people, `GET /rest/api/2/status` when a goal has a status, and `POST /rest/api/2/search` with `id in (…)` for the linked issues |
| `storymap_listGoalIssues` | `GET /plugins/servlet/smb/goal/{goal id}`, then `GET /rest/api/2/mypermissions?projectId=…` for the goal's project, then `POST /rest/api/2/search` with `issue.property[goalId].value = "{goal id}"` |
| `storymap_listPersonas` | `GET /rest/api/2/mypermissions?projectKey=…` and `GET /rest/api/2/project/{key}` first, then `GET /plugins/servlet/smb/persona?projectId={id}` |
| `storymap_listMilestones` | The same first, then `GET /plugins/servlet/smb/milestone?boardId={project id}` |
| `storymap_listNotes` | The same first, then `GET /plugins/servlet/smb/comment?boardId={project id}`, then `GET /rest/api/2/user` for the authors |

The answers:
- A **goal** gives its id, project, rank, summary, description, colour, labels, start and end dates, the Jira status
  it is in, its lead and related members by user key, the ids of its personas, the id of a Jira issue it is linked
  to, who created it and when it was created and changed. The tools keep the summary, the description as plain text,
  the status's name, labels, dates, the lead and related members by the display name Jira gives the caller, the
  persona ids, the linked issue's key and summary, and when it was created and changed.
- The **issues on a goal** carry the issue property `goalId` with the goal's id, which the app indexes, so Jira's
  search finds them. The tools give each one's key, summary, type and status.
- A **persona** gives its id, name, template, project, properties with names and descriptions, and modules: avatars,
  images, text, paragraphs, tags, demographics and bars, each kept as JSON. The tools keep the name, template,
  properties, and the title, text and tags of the text, paragraph and tag modules; descriptions and text are HTML,
  given as plain text.
- A **milestone** gives its id, name, colour, start and end dates and who created and changed it; the tools keep the
  id, name and dates. A **note** gives its id, the note it replies to, its text, the user key and name of its author,
  and when it was written and changed; the tools keep the text as plain text and the author by the display name Jira
  gives the caller.

Left out: user keys, the e-mail addresses and avatars the app keeps for people, persona avatars, images and crop
settings, goal colours and ranks, the app's own filters and settings, and its portfolio boards.

The goal list, the persona list and the route that finds goals by summary don't check that the caller may browse the
project. The route that reads one goal, and the milestone and note routes, check Browse projects in the project. Every
tool asks Jira first all the same: the project tools ask whether the caller may browse the project, which a project
administrator without Browse projects may not, and ask the app only about a project Jira lets them browse. A
project's personas come with the shared ones the app offers on every story map, marked as shared; personas kept for a
portfolio board or another project are counted as `personasLeftOut` without naming them. `storymap_listGoalIssues`
reads the goal by id, then asks Jira about the goal's own project, and answers a goal it may not see as one that
isn't there before any search. Its issues are found with Jira's search as the caller, so only issues they may see are
named. A goal's linked issue is named only when Jira's search finds it for the caller; the others are counted as
`linkedIssuesHidden`. People are named only by the display name Jira gives the caller, and anyone Jira doesn't show
them is left out.

**How they were checked.** Unit tests cover:
- the probe, sent to the site rather than under `/rest`, and a 404 for a missing app;
- a project's goals with their status, people by display name, persona ids and linked issue, a linked issue Jira's
  search doesn't find counted without naming it, a goal of another project left out, and no user key, e-mail,
  colour or rank given;
- goals kept to those whose summary matches, a page at a time;
- nothing asked of the app about a project the caller administers without Browse projects, or one Jira doesn't show
  them, for every project tool;
- a goal's issues found with Jira's search once the goal's project passes, and a goal in a project the caller may not
  browse, one the app refuses and one that isn't there all answered alike, with no search;
- anything but a goal id refused before any request;
- personas with their properties and text modules, the shared ones marked, portfolio personas counted, and no
  avatar, image, crop setting or author given;
- milestones, and notes as plain text with their authors by display name, an author Jira doesn't show left out;
- the app's 404, which it also answers for a project it is off for, explained.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** story maps of agile boards, which span projects, finding goals by summary across projects, the
app's portfolio boards and their roadmaps, persona images, the app's own filters and settings, and every write:
creating, ranking and changing goals, personas, milestones and notes, and placing issues on goals.

## easeRequirements - Requirements Management for Jira

easeRequirements - Requirements Management for Jira (R4J), by ease solutions, Marketplace key
`com.easesolutions.jira.plugins.requirements`. It files a project's issues in a requirements tree of folders, which
can hold issues of other projects, nests child requirements below issues, and takes baselines: snapshots of the tree's
issues with the values their fields had. It keeps the tree, the child requirements and the baselines in its own
tables. Added on 2026-12-22; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **5.6.1-1950-jira11** for Data Center (Marketplace build 50060011950112), released 2026-12-10, for Jira 11.0.0 to 11.3.15 |
| API used | The app's REST API 1.0 at `/rest/com.easesolutions.jira.plugins.requirements/1.0`, which ease solutions documents, and Jira's own permission, project, issue, search and user APIs |
| Tools | 6, all read-only, in the toolset `easereq_requirements` |
| Detection | `GET /rest/com.easesolutions.jira.plugins.requirements/1.0/version` at startup, which gives the app's version, reads none of its tables and changes nothing. Only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead (`easerequirements` for this one) |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app comes as an OBR holding its jar and, as a dependency, the jar of its coverage
service. Its `atlassian-plugin.xml` declares REST modules 1.0 and 2.0 at
`/rest/com.easesolutions.jira.plugins.requirements`, and two for coverage at
`/rest/com.easesolutions.jira.plugins.coverage`. `javap` on the 1.0 resources and the services behind them gave the
routes, what each checks and the shape of the answers, which were checked against the REST API 1.0 pages ease
solutions publishes on its wiki: Project Tree, Tree Folders, Tree Child Issues, Issues, Baselines, General and
Project. Two answers differ from the pages: child requirements come as `childReqs`, nested as
`{childReqs: [...]}` at each level, where the pages show `childReq`, and a requirement path comes as `prjKey` with a
list of paths, where the pages show `projectKey` with one; the tools read both forms. Each route only asks that a Jira
user is signed in, so a personal access token works. Only the GET routes below are called; the others create, rename,
move and delete folders, issues in the tree, child requirements and baselines, save coverage views and suspect
configurations, and turn the app on and off for projects.

| Tool | Request |
|---|---|
| `easereq_listProjects` | `GET /projects`, then `GET /rest/api/2/mypermissions?projectKey=…` for each project on the page |
| `easereq_getTree` | `GET /rest/api/2/mypermissions?projectKey=…` and `GET /rest/api/2/project/{key}` first, then `GET /tree/{key}/foldertree/{folder id}?folderOnly=0\|1&n=0\|1`, with `-1` for the whole tree, then `POST /rest/api/2/search` with `id in (…)` for the page's issues |
| `easereq_listChildRequirements` | The same first, then `GET /rest/api/2/issue/{key}` for the parent, `GET /child-req/{project key}/{issue key}`, then `POST /rest/api/2/search` with `id in (…)` |
| `easereq_getRequirementPaths` | `GET /rest/api/2/issue/{key}`, then `GET /issue/req-path/id = {issue id}`, then `GET /rest/api/2/mypermissions?projectKey=…` for each project named |
| `easereq_listBaselines` | The same first as `easereq_getTree`, then `GET /baselines/project/{key}`, then `GET /rest/api/2/user` for who took each |
| `easereq_getBaseline` | The same as `easereq_listBaselines`, then `GET /baseline/{id}` and `POST /rest/api/2/search` with `id in (…)` for the page's issues |

The answers:
- A **tree** comes as the root folder with the folders and issues filed in it, each folder with its id, name, name
  with the tree's numbering, description, parent and position, and each issue with its tree id, issue id, key,
  summary, description, type, position, URL and icon, and the assignee, reporter and other fields the app's tree view
  shows. The tools walk it depth first in the tree's order, by position, and keep each folder's id, name and
  description as plain text, each issue's key and summary as Jira's search gives them and its type, and the path of
  folders above each.
- A **child requirement** gives its issue id, key, summary, type, status, description, URL, icon, position and the
  child requirements below it; the tools keep the key and summary as Jira's search gives them, the type, and the key
  of the requirement it sits below.
- A **requirement path** gives, for each project whose tree holds the issue, the project's key and the paths of
  folders to it; the tools keep both.
- A **baseline** gives its id, name, description, project, when and by whom it was taken by username, its status and
  whether it was signed, with the signatures. Its content lists each issue it froze with its id, key, summary, type,
  revision and its fields, each with an id, a name and its values then. The tools keep the baseline's id, name,
  description as plain text, when it was taken, who took it by the display name Jira gives the caller, its status and
  whether it was signed, and for each issue its key now and then, summary, type, revision and the values of these
  fields: summary, type, status, priority, resolution, dates, labels, components, versions, project, path, description
  and environment.

Left out: URLs and icons, issue descriptions in the tree, which Jira's own API gives, the assignee, reporter and other
people the tree's issues and child requirements carry, usernames, a baseline's signatures and who made them, and a
baseline's fields that can name people, such as the reporter and the assignee, and its custom fields, which are
listed by name in `fieldsLeftOut`.

The app answers the project list only with projects Jira lets the caller browse, and the tree, child requirement and
baseline routes only for a project Jira's project service shows them, which takes Browse projects; the baseline
routes also take the app's own baseline permission. In a tree, the app empties an issue the caller may not browse.
The tools ask Jira all the same, and ask the app only about a project Jira says the caller may browse, which a project
administrator without Browse projects may not; `easereq_listProjects` asks about each project it lists and counts the
others as `projectsHidden`. A tree can file issues of other projects, and issue security can hide an issue of a
project the caller may browse, so an issue of a tree, of a parent's child requirements or of a baseline is named only
when Jira's own search finds it for the caller; the others are counted as `issuesHidden`. A baseline's content is
read without the app asking about each issue, as it was then, so the tools read a baseline only once the project's
own list gives it, and its issues only as Jira's search shows them now; a baseline the app lists for another project
is counted as `baselinesHidden`. The parent of child requirements and the issue whose paths are found are read
through Jira's issue API first, which answers 404 for one the caller may not browse; the requirement paths are found
with JQL built from that issue's id alone, and a tree's project is named only when Jira says the caller may browse
it, the others counted as `treesHidden`. Project and issue keys, folder ids and baseline ids are checked against
strict patterns before any request, and a folder id is read only in the project named, as the app looks folders up
by project.

**How they were checked.** Unit tests cover:
- the probe, and a 404 for a missing app;
- a project's tree depth first with folders, descriptions as plain text and paths, an issue Jira's search doesn't
  find and one the app emptied counted without naming them, and no URL, icon or username given;
- one folder's part of the tree, numbered, folders only, a page at a time, with no search;
- nothing asked of the app about a project the caller administers without Browse projects or one Jira doesn't show
  them, or about an issue Jira doesn't show them, for the tree, child requirement and path tools;
- a folder id, project key or issue key that isn't one refused before any request;
- child requirements at every level with the requirement each sits below, one Jira's search doesn't find counted,
  and the `childReq` form the docs show;
- requirement paths, a tree of a project the caller may not browse counted without naming it;
- the projects the app is on for, one the caller may not browse counted, a page at a time;
- baselines with who took each by display name, one of another project counted, and no username given;
- a baseline's issues Jira's search shows with the fields kept, the others counted, fields that can name people and
  custom fields listed by name, a page at a time;
- a baseline the project's list doesn't give, and one in a project the caller may not browse, refused before the app
  is asked.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** coverage views and the coverage data the app works out, suspect links and their configurations,
an issue's revisions, comparing baselines, finding folders by path, folder attachments, the REST API 2.0's
traceability views, quality checks and reviews, and every write: creating, moving and deleting folders, filing issues
and child requirements, and taking and deleting baselines.

## Agile Poker for Jira

Agile Poker for Jira - Planning & Estimation, by Appfire (formerly Spartez), Marketplace key
`com.spartez.jira.plugins.jiraplanningpoker`. Teams estimate a Jira Software board's issues in sessions: interactive
sessions, where the team votes on one issue at a time, scoped sessions, on a set of issues chosen up front, and
asynchronous sessions, where each person votes in their own time. Each session runs in rounds, and the app keeps the
sessions, their participants and scrum masters, every vote with its comment, the three reference issues a session
compares against, and each board's deck and settings in its own tables. Its relative and bucket sizing run in the
browser and save estimates straight to the issues, so they keep nothing of their own. Added on 2026-12-24; see the
[roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **6.1.2-jira-11** for Data Center (Marketplace build 106010220), released 2026-12-16, for Jira 11.0.0 to 11.3.15, and checked against **5.7.2-jira-10** (build 105070220), for Jira 10.0.0 to 10.7.4 |
| API used | The REST API the app's own pages call at `/rest/pokerng/1.0`, which Appfire doesn't publish, and Jira's own board, issue, search and user APIs |
| Tools | 4, all read-only, in the toolset `agilepoker_sessions` |
| Detection | `GET /rest/pokerng/1.0/global-settings` at startup, which says how the app's pages connect for live updates, reads no session and changes nothing. Only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead (`agilepoker` for this one) |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app comes as one jar. Its `atlassian-plugin.xml` declares one REST module at
`/rest/pokerng` over `com.spartez.pokerng.rest`, with no resource filter; its servlet filters cover the board
visibility routes, the live update channel, a Tomcat check and the app's static files. `javap` on the 22 resources and
the services behind them gave the routes, what each checks and the shape of the answers. Versions 6.1.2 and 5.7.2 have
the same routes, and the same checks on sessions and votes; 6 is built for Jira 11 and 5 for Jira 10. Each route takes
the signed-in Jira user, so a personal access token works. Only the GET routes below are called. The others create,
change, close, reopen and delete sessions, vote, start timers, save capacities, reference issues and board settings,
and change which boards the app is on for. Two GETs can write, and the tools never call them:
`GET /pokerState/session/{id}`, the live state of an interactive or scoped session, adds a round when there is none
and records that the caller can't see the issue being estimated when they can't, and
`GET /session/async/{id}/rounds/latest` adds a round when there is none.

| Tool | Request |
|---|---|
| `agilepoker_listSessions` | `GET /rest/agile/1.0/board/{id}` first, then `GET /session/board/{board id}`, then `GET /rest/api/2/user?key=…` for each scrum master |
| `agilepoker_getSession` | `GET /session/id/{id}`, then `GET /rest/agile/1.0/board/{board id}` for its board, then `GET /triangulation/referenceIssues/{id}`, `POST /rest/api/2/search` with `key in (…)` for the reference issues, and `GET /rest/api/2/user?key=…` for each person |
| `agilepoker_getRounds` | The same first two, `GET /rest/api/2/issue/{key}` for an issue named, then `GET /session/scoped/{id}/rounds`, which answers the rounds of a session of any kind, then `POST /rest/api/2/search` with `id in (…)` and `GET /rest/api/2/user?key=…` for each person who voted in a round that has ended |
| `agilepoker_getBoardSettings` | `GET /rest/agile/1.0/board/{id}` first, then `GET /board/{id}/settings` |

The answers:
- A **session** gives its id, board, name, mode, state, the scrum masters and participants, each with user key,
  username, avatar URL, display name and whether they are online or only watch, the field its estimates go to, how it
  suggests a result, whether custom values and the average are allowed, and its timers. Its mode is `PUBLIC` or
  `PRIVATE` for an interactive session, `SCOPED_PUBLIC` or `SCOPED_PRIVATE` for a scoped one, and `ASYNCHRONOUS`. The
  tools keep the id, name, board, the kind and whether it is public or private, its state, the scrum masters and
  participants by the display name Jira gives the caller, with those who only watch marked, the estimation field, the
  result suggestion and the two voting options.
- A session's **reference issues** come as three slots of issue keys; the tools keep each key Jira's search finds, with
  its summary and slot.
- A **round** gives its id, when it started and ended, the issues whose estimate was saved, and for each issue in it
  the votes by user key: whether the person voted, whether they could see the issue, their vote and their comment. The
  tools keep the times, and for each issue Jira's search finds, its key and summary, whether its estimate was saved,
  how many voted and how many couldn't see it, and, once the round has ended, each vote and comment with the voter's
  display name.
- A board's **settings** give its deck of cards, each with a value and a name, its sizing technique, whether estimates
  show by themselves once the last online participant has voted, and the ids of the fields estimates are saved to; the
  tools keep them all.

Left out: user keys, usernames, avatars and who is online, people Jira doesn't show the caller, whom
`participantsNotShown` counts, a session's timers, the live state of an interactive or scoped session, and its capacity
figures.

The tools ask Jira Software whether the caller may see a board before asking the app about its sessions or settings;
Jira Software answers 404 for a board whose filter isn't shared with them, and the tools then ask the app nothing. The
app's list keeps the public sessions and the private and asynchronous ones the caller runs or takes part in; a session
by id answers 403 for the others, even to a Jira administrator, and the rounds route makes the same check. The tools
rely on that check for private sessions, and open a session only once Jira Software shows the caller its board too,
answering a session the app refuses and one on a hidden board in the same words. A session's issues can come from
several projects, and issue security can hide one, so an issue of a round and a reference issue are named only when
Jira's own search finds them for the caller; the others are counted as `issuesHidden` and `referenceIssuesHidden`, and
an issue to filter by is read through Jira's issue API first. The app gives a vote's value to everyone once the round
has ended, and before then only to the session's scrum masters and to the person who cast it. The tools give votes and
comments only once the round has ended, and before then only how many have voted, even to a scrum master. Board and
session ids are numbers, and issue keys are checked against a strict pattern before any request; reference issue keys
the app gives are checked the same way before they go into JQL.

**How they were checked.** Unit tests cover:
- the probe, and a 404 for a missing app;
- a board's sessions with their kind, state and scrum masters by display name, a session the app gives for another
  board dropped, filtered by state a page at a time, and no user key, username, avatar or presence given;
- nothing asked of the app about a board Jira doesn't show the caller, for the list and the settings;
- a session with its participants by display name, one Jira doesn't show counted, the reference issues Jira's search
  finds, one it doesn't counted, and a reference key that isn't one kept out of the JQL;
- a session the app refuses with a 403 or a 404, and one on a board Jira doesn't show, refused in the same words before
  its reference issues or rounds are read;
- a round that has ended with each vote and comment by display name, an open round with only the count, even when the
  app gives the caller the votes as a scrum master, and an issue Jira's search doesn't find counted;
- the rounds of one issue only, an issue Jira doesn't show refused before the rounds are read, and the most recent
  rounds with the older ones counted;
- the reads that write never called;
- a board's deck and settings;
- an issue key, session id or board id that isn't one refused before any request.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** the live state of an interactive or scoped session, which only a GET that can write gives, the
capacity calculator, which boards the app is on for, an issue's estimation history across sessions, which the app
shows only in an issue panel, and every write: creating, closing, reopening and deleting sessions, voting, saving
estimates, and changing reference issues and board settings.

## Power Scripts for Jira

Power Scripts - Jira Workflow Automation, by Appfire, formerly cPrime, Marketplace key
`com.keplerrominfo.jira.plugins.jjupin`. It runs SIL scripts from Jira: listeners on Jira events, scheduled jobs,
workflow conditions, validators and post functions, panels on the issue view, Live Fields that change fields on issue
screens as people fill them in, and a script each when Jira starts and stops. It keeps where each script runs in its
own tables and settings; the scripts themselves are files the SIL Manager keeps, which [SIL Engine](#sil-engine)'s
tools read. Added on 2026-12-25; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **8.2.1** for Data Center (Marketplace build 3000761), released 2026-11-27, for Jira 11.0.0 to 11.3.15 |
| API used | The REST API the app's administration pages call at `/rest/keplerrominfo/jjupin/latest`, which Appfire doesn't publish, and Jira's own project and issue type APIs |
| Tools | 6, all read-only, in the toolset `powerscripts_config`, offered only to people `PERMISSION_FILTER` finds to be Jira administrators (`ADMINISTER` or `SYSTEM_ADMIN`), as the app answers no one else |
| Detection | `GET /rest/keplerrominfo/jjupin/latest/wfoperations/movelast` at startup, on the app's one route that takes only POST: Jira answers 405 without running it while the app is installed, and 404 when it isn't. The GET routes of the administration pages answer administrators only and log a refusal for anyone else, and the issue panel and epic routes need an issue, so none is used. `JIRA_APPS` can name the apps to offer instead (`powerscripts` for this one) |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app comes as an OBR holding the Power Scripts jar and two libraries. Its
`atlassian-plugin.xml` declares two REST modules: `/rest/keplerrominfo/jjupin`, over the packages of its administration
pages, the issue panels and the workflow functions, and `/rest/keplerrominfo/jjupin-agile`, which reads an epic's
details. `javap` on the resources, on `AdminBaseRestService` in the bundled `katl-commons` library, and on the beans
gave the routes, the checks and the shape of the answers, and the administration pages' script confirmed the fields they
read. Every resource the tools call extends `AdminBaseRestService`, whose `wrap` asks `CommonUserService.isUserAdmin`
for the signed-in user before running the route: Jira's global Administer Jira or System administrator permission.
Anyone else gets a 403 and no one signed in a 401, so a personal access token works. Only the GET routes below are
called. The others create, change and delete listeners, jobs, panels, Live Fields and SIL JQL limits, and four GETs
write: `GET /listener/listeners/{id}/up`, `down`, `top` and `bottom` reorder a listener, and the tools never call them.
`GET /silpanel?issueKey=…` runs an issue panel's script for an issue, and isn't called either.

| Tool | Request |
|---|---|
| `powerscripts_getOverview` | `GET /listener/listeners`, `GET /scheduler/jobs`, `GET /silpanel/config`, `GET /lfc/config`, `GET /startstop` and `GET /silpanel/config/anonymous` |
| `powerscripts_listListeners` | `GET /listener/listeners` and `GET /rest/api/2/issuetype` |
| `powerscripts_listScheduledJobs` | `GET /scheduler/jobs`; with a job id, `GET /scheduler/definition/{id}` too |
| `powerscripts_listIssuePanels` | `GET /silpanel/config` and `GET /silpanel/config/anonymous` |
| `powerscripts_listLiveFields` | `GET /lfc/config` |
| `powerscripts_getWorkflowScripts` | `GET /rest/api/2/project/{key}`, then `GET /wfviewer/report?pkey=…&it=…&d=…&lc=false&cs=false` |

The answers:
- A **listener** gives its id, its script's path, the events it listens to by id and name, whether it is enabled and
  whether it runs detached (asynchronously), the user it runs as with their username, display name and avatar, and
  the project keys, issue type ids and event class it keeps to. The tools keep the id, script, event names, whether
  it is enabled, how it runs, the user's display name, the project keys and the issue types by Jira's names, and the
  event class, in the app's order.
- A **scheduled job** gives its id, its script's path, its schedule as Jira's cron editor describes it, when it next
  runs in server time, the user it runs as, and the arguments it passes the script. A job without a user runs with no
  one signed in. The tools keep all but the arguments, which they count: they are free text and can hold passwords or
  tokens. A job's **definition** gives whether its schedule is a cron expression or an interval, the expression or the
  interval as written, whether it repeats, and the arguments again; the tools keep the first three.
- An **issue panel** gives its id, name, project key, issue type ids and names, script and the side of the issue view
  it shows on; the setting beside it says whether the panels show to people who aren't signed in. The tools keep them
  all.
- A **Live Field** gives its id, name, description, script, whether it applies everywhere, the project keys and
  project categories it applies in, and where it runs: Jira Core, the Service Desk Customer Portal, or both. The tools
  keep them all, with the categories by name.
- The **startup and shutdown scripts** are two paths, either of which can be empty.
- The **workflow report** gives the project's workflow for the issue type, its scheme, whether it is the draft and
  whether there is one, and each transition with its id, name, from and to statuses, screen with its tabs and fields,
  and its conditions, validators and post functions. Each function is described as Jira's workflow editor describes
  it, in HTML, or, for Power Scripts' own, by the SIL script it runs; conditions come as a tree of AND and OR groups.
  The report can also give each script's text and the errors from checking it, which the tools don't ask for. The
  tools keep the names, statuses and screen names, turn each description into text, keep a script's path, keep an OR
  group as a group of alternatives, and list every script the workflow runs. The create transition has no from status,
  and a global one has `*Global*`.

Left out: usernames, avatars and emails, a job's arguments, the screens' tabs and fields, the scripts' text, which
`silengine_getScriptFile` reads, and the app's SIL JQL limits per group.

The app answers every route the tools call only for Jira administrators and checks it itself, so the tools add no check
of their own and the permission filter offers them to administrators only; anyone else gets the app's refusal, which
the tools explain. None of the answers is kept by project in a way that needs more: an administrator sees every
project's listeners, panels and workflows in Jira too. The filters by script, event, project and transition are only
compared with what the app answers and are never sent to it. A project key is checked against a strict pattern, and an
issue type is looked up among the project's own before the workflow report is asked for, so the report gets only ids
Jira gave.

**How they were checked.** Unit tests cover:
- the probe answered 405, and a 404 and a 403 taken as failures;
- the overview's counts and the startup script, with an empty shutdown script left out;
- the listeners with their events, Jira's names for their issue types, an issue type Jira doesn't name kept by id, an
  event without a name kept by id, and people by display name, with no username, email or avatar given;
- the listeners filtered by event and script, a page at a time, with ids kept when Jira refuses the issue type names;
- the scheduled jobs with the arguments counted and their values not given, one without a user marked, one job with
  its cron expression, another with its interval and run once, and an id the app doesn't have;
- the issue panels, by project, and the anonymous setting;
- the Live Fields, by project, counting those that apply everywhere, and by script;
- a workflow with its transitions, the create and a global one, a screen, HTML descriptions turned into text, SIL
  functions with their scripts, a nested OR group kept as a group and a top one too, empty lists left out, and every
  script listed once;
- the issue type by name in any case or by id, the draft, and the transitions filtered by name;
- a project without the issue type, answered with its issue types before the app is asked, a project Jira doesn't
  show, and no workflow found;
- the app's refusals for anyone but an administrator and for no one signed in, and a missing app;
- GET requests only, and none of the routes that reorder listeners.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** the SIL JQL limits, the experimental expression index, the mail handler and Jira Service
Management automation rules that run SIL, which Jira keeps in its own settings, version 7 for Jira 10, not yet
checked, and every write: creating, changing, reordering and deleting listeners, jobs, panels and Live Fields, and
changing the startup and shutdown scripts. Running a script stays out, as for SIL Engine.

## Slack for Jira Data Center

Slack for Jira Data Center, by Atlassian, Marketplace key
`com.atlassian.jira.plugins.jira-slack-server-integration-plugin`. It links Jira to Slack workspaces: it posts issue
notifications to the channels each project chooses, unfurls issue links, takes slash commands, and lets a team give an
issue its own Slack channel. It keeps in its own tables every Slack message that mentions an issue, with the channel
and author, which it shows in an issue panel, and the channel dedicated to each issue. Added on 2026-12-25; see the
[roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **5.0.4** for Data Center (Marketplace build 500000330), released 2026-10-14, for Jira 11.0.0 to 11.3.15, and checked against **6.0.0** (build 600000020), released 2026-12-23, for Jira 12.0.0 |
| API used | The REST API the app's own pages call at `/rest/slack/1.0`, which Atlassian doesn't publish, and Jira's own issue API |
| Tools | 3, all read-only, in the toolset `slack_issues` |
| Detection | `GET /rest/slack/1.0/info` at startup, the app's version, which it gives anyone and which changes nothing. Only a 404 means the app isn't there. `JIRA_APPS` can name the apps to offer instead (`slack` for this one) |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app comes as one jar. Its `atlassian-plugin.xml` declares one REST module at
`/rest/slack` over 15 resources, plus servlets for its configuration pages and Slack's events and slash commands.
`javap` on the resources and the services behind them gave the routes, what each checks and the shape of the answers.
Versions 5.0.4 and 6.0.0 have the same routes; 5 is built for Jira 11 and 6 for Jira 12. Each route takes the
signed-in Jira user, so a personal access token works. Only the GET routes below are called. The others link and
unlink workspaces and people, create channels, assign and unassign an issue's dedicated channel, delete a mention,
change project and personal notifications, and take Slack's events and slash commands. The GETs that list a
workspace's channels or read a person's Slack link aren't called either.

| Tool | Request |
|---|---|
| `slack_getIssueMentions` | `GET /rest/api/2/issue/{key}` first, then `GET /issue-mentions/{key}` |
| `slack_getIssueChannel` | `GET /rest/api/2/issue/{key}` first, then `GET /issuepanel/data/{key}`, the issue panel's data, and `GET /connection` to name the channel's workspace |
| `slack_listWorkspaces` | `GET /connection` |

The answers:
- A **mention** gives the message, with its workspace and channel ids, its text, its author's Slack id and its Slack
  timestamp; the channel, as Slack's `conversations.info` gives it to the caller's own Slack account, with the
  workspace's name; and the author's Slack profile, with their Slack user name, display name and avatar. The tools
  keep the workspace and channel names, whether the channel is private or a direct message, the author's Slack display
  name and whether they are a bot, the time and the text. Slack's markup in the text becomes plain text: a link keeps
  its label and address, a channel and a person their names, and a link to an email address or a phone number is given
  without it.
- The **issue panel's data** gives the issue's dedicated channel, with its workspace and channel ids, name, whether it
  is private and the user key of whoever assigned it, whether the caller's own Slack account can open it, whether the
  caller is a Jira or project administrator, and the workspaces where the caller hasn't linked their own Slack account.
  The tools keep the workspace's name, the channel's name, whether it is private, whether the caller can open it, and
  the names of those workspaces.
- A **workspace** gives its name and id, the address of its Slack app's settings, the bot's Slack id and name, and any
  error connecting to it; the tools keep the name and the error.

Left out: every Slack and Jira id, Slack user names, avatars and profile pictures, the user key of whoever assigned a
channel, email addresses and phone numbers in messages, the Slack app's settings address and the bot's identity.

`GET /issue-mentions/{key}` and `GET /issuepanel/data/{key}` check that the caller may browse the issue, and the tools
read the issue through Jira's issue API first, so an issue they may not browse is refused before the app is asked.
Slack channels have their own members, so the app reads each mention's channel from Slack with the caller's own linked
Slack account, and leaves out the mentions in channels Slack doesn't show them; someone who hasn't linked their Slack
account in Jira sees none, which the tool descriptions say. The app gives the dedicated channel's name to anyone who
may browse the issue, so the tools give a private channel's name only when the panel data says the caller's own Slack
account can open it, and otherwise say that a private channel is assigned. `GET /connection` lists the linked
workspaces to any signed-in Jira user, as the app's own pages do; the tools keep only their names and any error.
Issue keys are checked against a strict pattern before any request.

**How they were checked.** Unit tests cover:
- the probe, and a 404 for a missing app;
- an issue's mentions newest first, with workspace, channel, private channel, direct message, author by Slack display
  name, bot, time and plain text, and no Slack id, Slack user name, avatar, Jira user key or email address given;
- the newest mentions only, with the rest counted;
- an issue Jira doesn't let the caller browse refused before the app is asked, for both issue tools;
- a private dedicated channel named when the caller's Slack account can open it and not otherwise, a public one named,
  and an issue with none;
- the workspaces where the caller hasn't linked their Slack account, and the linked workspaces with only their names
  and errors;
- only GET requests sent to the app;
- Slack's markup as plain text, and Slack timestamps as times.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** the channels each project sends notifications to, and with which filters, which the app shows
only on its project settings page, as HTML, and not through its REST API; a mention's permalink, which the app asks
Slack for; and every write: posting, linking workspaces and people, assigning channels and changing notifications.

## Enterprise Mail Handler for Jira (JEMH)

Enterprise Mail Handler for Jira (JEMH), by The Plugin People, Marketplace key `com.javahollic.jira.jemh-ui`. It turns
mail into issues and comments through profiles, each with its own project mappings, filters and field rules, and sends
Jira's notifications as mail through its own templates. It keeps in its own tables an audit of each mail it received:
when it arrived, which profile handled it, what it did with it and which issues it created, commented on or updated,
with a copy of the mail. Added on 2026-12-26; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **7.0.2-dc** for Data Center (Marketplace build 700000200), released 2026-12-23, for Jira 11.0.0 to 11.3.15 |
| API used | JEMH's public REST API and the REST API its own pages call, both at `/rest/jemh/1.0`, and Jira's own issue and search APIs |
| Tools | 3, all read-only, in the toolset `jemh_mail`. `jemh_getStatus` and `jemh_listProfiles` are offered only to people `PERMISSION_FILTER` finds to be Jira administrators (`ADMINISTER` or `SYSTEM_ADMIN`), as JEMH answers no one else |
| Detection | `GET /rest/jemh/1.0/api/auditing/search` at startup, a route that takes only `POST`, so Jira answers 405 without running it while the app is installed, and 404 when it isn't. Every GET route answers JEMH's administrators only. `JIRA_APPS` can name the apps to offer instead (`jemh` for this one) |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app comes as one jar with its own libraries inside. Its `atlassian-plugin.xml`
declares one REST module at `/rest/jemh` over the public API's resources and the resources its pages call. `javap` on
those resources, the base classes they extend and the beans they answer gave the routes, what each checks and the
shape of the answers. Each route takes the signed-in Jira user, so a personal access token works. Only the GET routes
below are called. The others import, change, copy and delete profiles, deliver mail to a profile, reprocess, export
and delete audited mail, and build test cases and support files. The routes that give an audited mail's details,
report or copy hold the mail itself and aren't called either.

| Tool | Request |
|---|---|
| `jemh_getStatus` | `GET /public/status/processing` |
| `jemh_listProfiles` | `GET /public/profile/list` |
| `jemh_listIncomingMail` | `GET /rest/api/2/issue/{key}` first when an issue is named, then `GET /ui2/auditing/incomingmail/list/{projectKey}` and `GET /ui2/auditing/incomingmail/pages/{projectKey}` with `orderBy` (the search: `ID`, `ISSUE_KEY`, `OUTCOME`, `STATUS` or `PROFILE_ID`), `query`, `fromDate`, `toDate`, `sortBy=DESC`, `selectedPage` and `rowsPerPage`, and `POST /rest/api/2/search` for the issues it names |

The answers:
- The **processing status** gives when JEMH last received and last sent a mail, how many days, hours and minutes ago,
  whether it received one in the last hour, the last error receiving and sending, whether its notification listener is
  on, and whether Jira has an outgoing mail server and sends mail. The tools give all of it, with any mail address in
  an error replaced by "an email address".
- A **profile** gives its id, name and description; the tools give all three, with mail addresses in the description
  replaced.
- An **audited mail** gives its id, when it arrived (in the caller's format), its sender and subject, the issue it was
  about, the issues it created, commented on and updated, its processing state (such as `PROCESSED` or `HOLD`) and
  outcome (such as `SUCCESS` or `REJECTED`), whether it was preprocessed, forwarded, reprocessed or rejected, any
  error, and its project. The tools give all of it but the sender and subject, with mail addresses in the error
  replaced.

Left out: senders, recipients, subjects and the mail itself; mail addresses in any text; the mail connections and
their hosts and credentials, which no route the tools call gives; and the profiles' full configuration.

The public routes and the routes the profile pages call check that the caller is a system administrator, or a Jira
administrator on JEMH's own list of allowed administrators, and that JEMH is licensed; anyone else gets 401. So the
status and profile tools are offered to Jira administrators only, and say when JEMH refuses one it doesn't allow. The
project pages' audit routes also let the project's administrators read the mail JEMH filed under that project, keep
to that project, and answer 423 while JEMH's audit of incoming mail is off; the mail audit tool is offered to
everyone and JEMH checks. A mail's issues can lie in projects the caller may not browse, so the tool names only the
issues Jira's search finds for them and counts the rest in `issuesHidden`. An issue to filter by is read through
Jira's issue API first, so one the caller may not browse is refused before JEMH is asked. JEMH's search takes one
filter at a time, so the tool refuses more than one. Project and issue keys and days are checked against strict
patterns before any request.

**How they were checked.** Unit tests cover:
- the probe's 405 for an installed app and 404 for a missing one;
- the status, with times since the last mail in and out and a mail address in an error replaced;
- the profiles by id, name and description, with a mail address in a description replaced;
- a refusal from JEMH explained;
- a project's mail newest first, without sender or subject, naming only the issues the caller may browse and counting
  the rest, with the request's search, sort and page;
- one filter sent as JEMH's search, with days and a page;
- an issue filter read through Jira first, and one the caller may not browse refused before JEMH is asked;
- more than one filter refused before any request;
- JEMH's audit turned off, and a project JEMH refuses;
- only GET requests sent to the app.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** each profile's project mappings and rules, and the audit of all projects' mail at once, which
JEMH serves only to its pages through routes marked as needing a secure administrator session, not yet confirmed to
answer a personal access token; the mail JEMH sent, its templates and its notification history; and every write:
importing, changing and deleting profiles, and delivering, reprocessing and deleting mail.

## Automated Release Notes & Reports for Jira

Automated Release Notes & Reports for Jira, by Amoeboids, Marketplace key `amoeboids.releasenotes`. It builds release
notes from a version's or sprint's issues and sends or publishes them: by mail, to Confluence, Slack, Microsoft Teams,
Zendesk, a service desk or a release page, to an endpoint, or as PDF, Word, Markdown, HTML or JSON files. It keeps in
its own tables each project's rules, which say what triggers the notes (a release, a schedule, a sprint and so on) and
what each of their actions does, the templates the notes are built from, and a log of each action's runs. Added on
2026-12-26; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **8.5.3** for Data Center (Marketplace build 1008210), released 2026-12-02, for Jira 11.0.0 to 11.3.15 |
| API used | The REST API the app's own pages call, at `/rest/arn/1.0`, and Jira's own permission, project, user and search APIs |
| Tools | 5, all read-only, in the toolset `releasenotes_rules`, offered to everyone, as the app checks each project itself |
| Detection | `GET /rest/arn/1.0/calendar/formatDate` at startup, a route that takes only `POST`, so Jira answers 405 without running it while the app is installed, and 404 when it isn't. `JIRA_APPS` can name the apps to offer instead (`releasenotes` for this one) |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app comes as one jar with its own libraries inside. Its `atlassian-plugin.xml`
declares one REST module at `/rest/arn` and a project permission, "Manage Automated release notes and reports".
`javap` on the REST resources, the services and serializers behind them and the app's permission check gave the
routes, what each checks and the shape of the answers. Each route takes the signed-in Jira user, so a personal access
token works. Only the GET routes below are called, and the services behind them only read. The others save, copy and
delete rules and templates, run a rule (one of them over GET), build a template's files and previews, give the mail,
files and pages a run made, change the app's settings and connections, and give a connection's API token.

| Tool | Request |
|---|---|
| `releasenotes_listRules` | `GET /rest/api/2/mypermissions` and `GET /rest/api/2/project/{key}` first, then `GET /rule/list` with `projectId`, `isCrossProject=false`, `name`, `triggerIds`, `enableIds`, `pageNumber` and `pageSize`, and `GET /rest/api/2/user` for the people it names |
| `releasenotes_getRule` | The same first, then `GET /rule/{ruleId}` with `projectId`, and `GET /rest/api/2/user` for the people it names |
| `releasenotes_listTemplates` | The same first, then `GET /template/list` with `projectId`, `isCrossProject=false`, `name`, `types`, `pageNumber` and `pageSize`, and `GET /rest/api/2/user` for the people it names |
| `releasenotes_getTemplate` | The same first, then `GET /template/{templateId}` with `projectId`, and `GET /rest/api/2/user` for the people it names |
| `releasenotes_listExecutions` | The same first, then `GET /log/list` with `projectId`, `isCrossProject=false`, `sortBy=id`, `sortDirection=DESC`, `rule`, `triggers`, `actions` (the status), `pageNumber` and `pageSize`, and `POST /rest/api/2/search` for the issues it highlights |

The answers:
- A **rule** gives its id, project, name, whether it is on, its trigger and schedule (version name pattern, cron
  expression, time, time zone, days before a release), whom it runs as and whom it tells about its runs, who last
  changed it and when (people by user key), when it last ran, the URL that triggers it by webhook, with its token, and
  its actions. The tools give all of it but the webhook URL, with display names for the user keys; a person Jira
  doesn't show is counted in `notifiesNotShown`.
- An **action** gives its type, order, template and attachments, and for its type: a mail's sender, reply-to address,
  people, groups, project roles, issue roles and outside addresses; a Confluence connection, space and page; a Slack,
  Microsoft Teams or Zendesk connection and channel; an endpoint's URL, user name, password, token and headers; and an
  AI step's task, tone, length and language. The tools give the type, order, template, attachments, the groups, project
  roles and issue roles, how many people and outside addresses, the connections by name, the space and page action, the
  JQL, and the AI step's settings.
- A **template** gives its id, project, level (one project's, global or cross-project), type, name, subject, body
  (HTML, Markdown or JSON with the app's variables), whether it uses conditional JQL, who made and last changed it
  (user keys), how many actions use it, and when it was last used and changed. The tools give all of it but who made
  it, with the body as text, mail addresses replaced and cut at 8000 characters.
- A **run** gives its rule, action, trigger, template, versions or sprints, release title, status and message, who
  started it (a display name the app looks up, or their user key when Jira can't find them), when, which outputs it
  made, links to them (Confluence and release pages, Slack and Teams messages, files) and an issue it highlights. The
  tools give all of it but the links and a user key, with mail addresses in the message replaced.

Left out: mail addresses (a rule's sender, reply-to and outside recipients, and any in a template, message or other
text), endpoints, user names, passwords, tokens and headers, the webhook URL that triggers a rule, Slack and Teams
channel ids, the links to what a run made, user keys, and the app's settings and connections, which no route the tools
call gives.

The app's routes check that the caller may browse the project, holds its "Manage Automated release notes and reports"
project permission or Administer Projects there, and that the app is turned on for the project; anyone else gets 400
with "You are not authorized", which the tools explain. A rule or template read by id must belong to the project, or
be a global or cross-project template, which the app checks too. The tools also ask Jira first whether the caller may
browse the project, so one they may not browse is refused before the app is asked; send the project's id and never
ask for the app's cross-project view; keep only what belongs to the project, counting anything else in `rulesHidden`,
`templatesHidden` or `runsHidden`; and refuse a rule or template by id unless the app's answer belongs to the project.
A run's highlighted issue can lie in a project the caller may not browse, so it is named only when Jira's search finds
it for them, and marked `spotlightIssueHidden` otherwise. Project keys are checked against a strict pattern and ids
must be whole numbers before any request.

**How they were checked.** Unit tests cover:
- the probe's 405 for an installed app and 404 for a missing one;
- a project's rules, sent with the project's id, keeping only that project's, with display names and without user
  keys;
- the rule filters and page sent;
- a rule's schedule and actions without mail addresses, endpoints, tokens, channel ids or the webhook URL, people
  counted, and a notified person Jira doesn't show left out;
- a rule of another project or of the cross-project view refused;
- a project the caller may not browse refused before the app is asked;
- the app's refusal explained;
- the templates a project can use, its own, global and cross-project, with another project's counted;
- a template's subject and body as text, with mail addresses replaced and a long body cut;
- the runs newest first with a status filter, a highlighted issue named only when Jira shows it, links and a user key
  left out, and a mail address in a message replaced;
- only GET requests sent to the app, never one that runs a rule or builds a file.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** cross-project rules and templates, which the app serves through its cross-project view under its
own setting; the custom variables, release page, subscribers, dashboards and gadgets; the mail, files and pages a run
made; and every write: changing, copying and deleting rules and templates. Building, running and sending release notes
is left out on purpose.

## Project Configurator for Jira

Project Configurator for Jira, by Appfire, Marketplace key `com.awnaba.projectconfigurator.projectconfigurator`. It
exports projects' configuration (schemes, workflows, custom fields, screens and the rest), and with a complete export
their issues and attachments too, to a file, and imports that file into another Jira, optionally as a simulation first.
It keeps in its own tables a history of every export and import it ran, with who ran it, when, its result and the files
it kept, and the export and import settings saved for reuse. Added on 2026-12-27; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **5.2.1** for Data Center (Marketplace build 204945), released 2026-12-09, for Jira 11.0.0 to 11.3.15 |
| API used | The REST API the app's own pages call, at `/rest/projectconfigurator/1.0`, and Jira's own project and user APIs |
| Tools | 3, all read-only, in the toolset `projectconfigurator_history`, offered to Jira system administrators only, as the app answers no one else |
| Detection | `GET /rest/projectconfigurator/1.0/history-log/total/1` at startup, a count of the history's pages that changes nothing. The app's filter answers 403 there to anyone but a system administrator, which still means the app is installed; Jira answers 404 when it isn't. `JIRA_APPS` can name the apps to offer instead (`projectconfigurator` for this one) |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app comes as one jar with its own libraries inside. Its `atlassian-plugin.xml`
declares REST modules at `/rest/projectconfigurator`, `/rest/projectconfigurator-internal` and `/rest/taskInfo`, and
servlet filters in front of the first two and of the app's pages: one that lets only system administrators through,
answering 403 to everyone else, signed in or not, and a CSRF check that GET requests skip. `javap` on the REST
resources, the objects they answer and the filters gave the routes, what each checks and the shape of the answers. The
routes take the signed-in Jira user, so a personal access token works. Only the GET routes below are called, and the
services behind them only read. The others save and delete settings, upload a file, list the files waiting in the
server's import folder, read and change an import's tree of objects and apply it, give a running task's progress, and
handle the app's notifications. The tools never call them, and never start an export, an import or a simulation, which
the app runs only from its own pages.

| Tool | Request |
|---|---|
| `projectconfigurator_listHistory` | `GET /history-log/{page}/{rowsPerPage}`, newest first from page 1, and `GET /history-log/total/{rowsPerPage}` for the number of pages, then `GET /rest/api/2/user` with `username` for the people it names |
| `projectconfigurator_listExportSettings` | `GET /setting/export`, then `GET /rest/api/2/project` for the projects Jira lists for the caller |
| `projectconfigurator_listImportSettings` | `GET /setting/import` |

The answers:
- A **run** gives its id, its task's UUID, when it ran as `dd/MM/yyyy HH:mm:ss` in the server's time zone, the
  username of whoever ran it, what it was (a configuration or complete export or import) and its result in words, and
  the files it kept, each with its kind (a summary, the exported zip or XML file, a category tree, the import result or
  trace) and its absolute path on the Jira server. The tools give all of it but the paths and the username: the time
  year first, still the server's, and the person by display name, looked up by username alone (never as a user key,
  which a renamed user's can equal), and left out when Jira doesn't show them.
- An **export setting** gives its id, name, the project keys it exports, its scope, the file name it exports to, and
  how it treats unused custom fields, attachments, users, groups, filters, dashboards and agile boards. An **import
  setting** gives its id, name, import mode, upload type, the server folder attachments are read from, and whether it
  only simulates, creates extra projects, uses smart custom field contexts, publishes workflow drafts, skips loading
  some objects or accepts data from another Jira version. The app keeps every value as text, HTML-encoded when it was
  saved. The tools give them as plain text, "true" and "false" as flags, the export's file name without its
  directories, and only whether an attachments folder is set.

Left out: paths on the Jira server (each kept file's, the folder attachments are imported from, and the directories
before an export's file name), usernames, the kept files themselves, the list of files in the server's import folder,
running tasks' progress, and import trees and simulation results.

Every route the tools call passes the app's filter, which lets through system administrators only, so the tools are
offered to them only, and the app's 403 is explained. A system administrator may still lack Browse Projects in some
projects, and an export setting names the projects it exports, so a project is named only when Jira's project list for
the caller has it; the rest are counted in `projectsHidden`. The history names people but no projects. The page and
page size are whole numbers checked against limits before any request, and nothing else the caller sends goes into a
path.

**How they were checked.** Unit tests cover:
- the probe's answer, the filter's 403 as installed and a 404 as missing;
- the history newest first, with people by display name, times year first and the kinds of kept files, without paths or
  usernames, and a person Jira doesn't show left out;
- the default page and page size, and the history without its page count;
- export settings as plain text, with only the projects Jira lists for the caller, the rest counted, and the file name
  without its directories;
- the name filter, with Jira's project list not asked for when nothing matches;
- import settings without the attachments folder;
- the app's refusal and a missing app explained;
- a page or page size out of range refused before any request;
- only GET requests sent to the app, and only to the four routes above.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`, and offering the tools
to system administrators only with the other reads that answer administrators only.

**Not covered yet:** the summaries and traces a run kept, which hold paths on the server; the import trees and
simulation results the app shows during an import; and every write: saving and deleting settings. Exports, imports and
simulations are left out on purpose.

## Capacity Tracker

Capacity Tracker, by Inprowiser Engineering, Marketplace key `capacity-tracker-plugin`. It weighs the work each person
on a Jira Software board has left in a sprint, or in a version on a Kanban board, against the time they have: their
capacity per day, the team's working days and days off and their own, and the remaining estimates or story points of
the issues assigned to them. It keeps each board's capacity settings, capacity templates that set people's roles and
capacity per day, multi-project reports that gather several boards, and API keys for its public API, in its own
tables. Added on 2026-12-28; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **1.3.4** for Data Center (Marketplace build 100300400), released 2026-11-27, for Jira 11.0.0 to 11.3.15 |
| API used | The REST API the app's own pages call, at `/rest/capacity-tracker/1.0`, Jira Software's board API, and Jira's own search, user and permission APIs |
| Tools | 4, all read-only, in the toolset `capacitytracker_capacity`; the two template tools are offered to Jira administrators only |
| Detection | `GET /rest/capacity-tracker/1.0/license/status` at startup, whether the app's licence is valid, which reads no board and changes nothing; Jira answers 404 when the app isn't installed. `JIRA_APPS` can name the apps to offer instead (`capacitytracker` for this one) |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app is one jar, written in Kotlin. Its `atlassian-plugin.xml` declares a REST module
at `/rest/capacity-tracker` on REST v2, project permissions to read and to change capacities, global permissions to
manage templates and multi-project reports and to use its public API, servlets for its pages, a project page, a
dashboard gadget, and Active Objects tables for its settings, templates, multi-project reports and API keys. `javap` on
the REST controllers, the services behind them and the objects they answer gave the routes, what each checks and the
shape of the answers. No route carries an annotation that lets in anyone not signed in, and each takes the signed-in
Jira user, so a personal access token works. Only the GET routes below are called, and the services behind them only
read. The others save a board's capacities, the app's settings, templates and multi-project reports, change people's
days off, create and delete API keys, and import and export all of the app's data. Two GET routes are left out too:
`GET /time-tracker/board/{boardId}/work-period/{workPeriodId}/report`, the one-sprint report, saves the board's
settings when it drops those of sprints that have ended, and `GET /api-key` lists API keys. The public API at
`/public/api/v1` gives the same reports to people holding the app's API permission, and isn't used.

| Tool | Request |
|---|---|
| `capacitytracker_getBoardCapacity` | `GET /rest/agile/1.0/board/{boardId}` first, then `GET /time-tracker/board/{boardId}/consolidated` with `activeOnly`, `POST /rest/api/2/search` with `key in (...)` for the issues it lists, and `GET /rest/api/2/user` with `key` for the people |
| `capacitytracker_listMultiProjectReports` | `GET /multi-project`, then `GET /rest/agile/1.0/board/{boardId}` for each board, `GET /rest/api/2/mypermissions` with `projectKey` for each project, and `GET /rest/api/2/user` for the people |
| `capacitytracker_listTemplates` | `GET /rest/api/2/mypermissions` first, then `GET /global-template` and `GET /rest/api/2/user` |
| `capacitytracker_getTemplate` | `GET /rest/api/2/mypermissions` first, then `GET /global-template`, `GET /global-template/{templateId}` and `GET /rest/api/2/user` |

The answers:
- A board's **consolidated report** gives the board's type (sprints, or versions on a Kanban board), whether capacity
  is counted in hours or story points, the team's working week days and days off, the sprints or versions it could
  report on, and for each active and future one, or only the active one: its dates and state, the whole template it
  uses, and a row for each person with work in it. A row gives the person's user key, username, display name, avatar
  and time zone, the capacity they have left, the hours and story points assigned to them that remain, each working day
  they have left as a full or half day, and each remaining issue's key, summary, status and type with their icons,
  seconds left and story points. Issues nobody is assigned have a row of their own, keyed "Unassigned Tasks". The
  tools give each row by display name, looked up by user key, the working days left as a number, the hours left on
  each issue, and the issue's summary as Jira's search gives it, up to 50 issues a row; of the template, only its name.
- A **multi-project report** gives its id, name, who created and last changed it, by user key, and when, and for each
  board it covers: the board's id, name and project key, its type, and whether it takes all of the board's sprints or
  versions, the active ones or a chosen few, by id. The tools give the board's name as Jira Software gives it.
- A **template** gives its id, a UUID, its name, and who created and last changed it and when. Read alone, it also gives
  its default capacity, its roles, and for each person, keyed by user key, their role, capacity per day and working
  days (the team's, their own week days or their own days, with those days), and their username, display name, avatar
  and time zone. The tools give each person by display name, with their role, capacity per day and whose working days
  they follow.

Left out: user keys, usernames, avatars and time zones; a person's own week days and days off in a template; a
report's template beyond its name; icons; the app's administration settings, licence and data export; API keys; and
the public API.

The app checks its own permissions, and only when an administrator turns its permission checks on: a board's report
then needs the app's read permission in the board's projects, and templates and multi-project reports its global
permission to manage them. The tools check for themselves:
- `capacitytracker_getBoardCapacity` asks Jira Software for the board as the caller first, and asks the app nothing
  about a board Jira doesn't show them, answering as for a board that isn't there. The app searches for the board's
  issues as the caller, and the tools name an issue only when Jira's search finds it for them too; the rest are
  counted in `issuesHidden`. A person Jira doesn't show the caller is left out and counted in `peopleHidden`.
- `capacitytracker_listMultiProjectReports` names a board only when Jira Software shows it to the caller, by the name
  Jira gives it, and a project key only when they may browse the project; the other boards are counted in
  `boardsHidden`. A report that covers boards, none of which they may see, is counted in `reportsHidden`.
- The template tools are offered to Jira administrators only, and ask Jira whether the caller is one before asking the
  app, as a template names people from across Jira, whatever project they work in. A template is read by id only when
  the app's list has it, and the id must be a UUID before it goes into a path.

A board, sprint or version id is a whole number checked before any request. The app answers its own refusals 401, and
a board it can't report on, such as one with no sprint or version, 500; the tools explain both.

**How they were checked.** Unit tests cover:
- the probe's answer, and a 404 as missing;
- a board's report with people by display name and a person Jira doesn't show counted, the unassigned issues' row,
  issues as Jira's search shows them with the rest counted, working days and hours left, and the other sprints,
  without user keys, usernames, avatars, time zones or the app's copy of a summary;
- one sprint by id, only the active one, and an id the report doesn't have;
- the app asked nothing about a board Jira doesn't show;
- the app's refusal and a board it can't report on explained;
- multi-project reports with the boards Jira shows and the projects the caller may browse, the other boards counted, a
  report with only hidden boards counted, and the name filter;
- templates refused to anyone but a Jira administrator without asking the app, listed and read with people by display
  name and a person's own days left out, an id the list doesn't have, and an id that isn't a UUID refused before any
  request;
- only GET requests sent to the app, and only to the routes above.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`, and offering the
template tools to Jira administrators only with the other reads that answer administrators only.

**Not covered yet:** the one-sprint report, with each person's capacity changed for that sprint and the people added
to it, which can save the board's settings; people's days off, read through the public API; and every write: saving a
board's capacities, templates and multi-project reports.

## QAlity Plus - Test Management for Jira

QAlity Plus - Test Management for Jira, by SolDevelo, Marketplace key `com.soldevelo.apps.test_management_premium`.
A test case is a Jira issue of the app's own issue type; the app adds its steps, test cycles that gather test cases for
a version or a round of testing, the executions of each test case with a status for it and for each step, comments,
attachments and the issues linked to a step, such as bugs reported, and folders that sort test cases into a tree, in
its own tables. Added on 2026-12-29; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **3.0.15-jira-11** for Data Center (Marketplace build 1001025), released 2026-11-26, for Jira 11.0.0 to 11.3.15 |
| API used | The REST API the app's own pages call, at `/rest/com.soldevelo.apps.test_management_premium/1.0`, and Jira's own issue, search, project, user and permission APIs |
| Tools | 5, all read-only, in the toolset `qality_tests` |
| Detection | `GET /rest/com.soldevelo.apps.test_management_premium/1.0/attachments/config` at startup, whether Jira allows attachments, which the app answers without reading or saving anything of its own; Jira answers 404 when the app isn't installed. `JIRA_APPS` can name the apps to offer instead (`qality` for this one) |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app is one jar. Its `atlassian-plugin.xml` declares a REST module at
`/rest/com.soldevelo.apps.test_management_premium` on REST v2, pages for cycles, executions, the test case repository,
imports and settings, issue panels, two reports, and Active Objects tables for steps, cycles, the test cases in a
cycle, executions and their steps, the issues linked to them, folders and the test cases in a folder. `javap` on the
REST controllers, the services and repositories behind them and the objects they answer gave the routes, what each
checks and the shape of the answers; the scripts its pages load showed that steps and comments are kept as HTML from its
editor or as plain text, and attachments as a list of Jira attachment ids. No route the tools call carries an
annotation that lets in anyone not signed in, and each takes the signed-in Jira user, so a personal access token works.
SolDevelo's public REST documentation covers the Cloud app only, so the routes were checked against the jar alone.
Only the GET routes below are called, and the repositories behind them only read. The others create, change and delete
steps, cycles, executions, folders and statuses, import test cases, and save settings. Two GET routes are left out
too: `GET /testExecutions/{testExecutionId}` saves an execution's steps when it has none yet, and
`GET /qalityIssueLinkType` creates the app's issue link type when it is missing. The reports and the insights on a
test case's failed steps and reported bugs are not called yet.

| Tool | Request |
|---|---|
| `qality_listTestCycles` | `GET /rest/api/2/mypermissions` with `projectKey` and `GET /rest/api/2/project/{key}` first, then `GET /testCycles` with `projectIds`, `name`, `versionId`, `isClosed`, `includeStatuses` and `page` |
| `qality_getTestCycle` | `GET /testCycles/{testCycleId}`, then `GET /rest/api/2/mypermissions` with `projectId` for its project and `GET /rest/api/2/project/{id}`, `POST /rest/api/2/search` with `id in (...)` for its test cases and linked issues, and `GET /rest/api/2/user` with `key` for the testers |
| `qality_listFolders` | `GET /rest/api/2/mypermissions` and `GET /rest/api/2/project/{key}` first, then `GET /folders`, or `GET /folders/{folderId}` and `POST /rest/api/2/search` for its test cases |
| `qality_getTestSteps` | `GET /rest/api/2/issue/{key}` first, then `GET /testCases/{issueId}/testSteps` |
| `qality_listExecutions` | `GET /rest/api/2/issue/{key}` first, then `GET /testExecutions` with `testCaseId` and `page`, `GET /rest/api/2/mypermissions` with `projectId` for each cycle's project, `POST /rest/api/2/search` for the linked issues and `GET /rest/api/2/user` for the testers |

The answers:
- A **cycle** gives its id, name, Jira version id, due date, when it was created, its project's id, its description,
  whether it is closed, and, in the list, how many test cases it holds and how many are in each status, with
  percentages, ten a page, newest first. Read alone, it also gives its test cases in order: each one's issue id, its
  execution's id, status and tester, by user key, and the ids of the issues linked to the execution. The tools give the
  test cases by key and summary as Jira's search gives them, up to 200, and the testers by display name.
- A **folder** gives its id, name, project id, parent, how many subfolders and test cases it holds, the issue ids of its
  test cases with their order, and, read alone, its subfolders. The tools give the test cases by key and summary, up to
  200.
- A **test case's steps** give each step's action, test data and expected result, its order and its attachments.
- An **execution** gives its id, status and tester, by user key, when it ran, its comment, its place in the cycle it
  ran in, with the cycle and its project and the cycle's own copy of the execution, or nothing for an ad hoc one, and
  each step's status, comment, attachments and linked issue ids, ten a page, those not yet run first and then the
  newest. The tools give the tester by display name and the
  linked issues by key.

Left out: user keys; the cycle's copy of an execution, with who created it and who set its final status, by user key,
and the version of the test case it ran against; status colours; attachment ids, which are only counted; a cycle's
project id, given as its key; and the app's settings, reports and insights. Mail addresses in steps, comments and
descriptions are replaced.

The app checks the caller's permissions in two places only: its cycle list keeps to the projects the caller may browse
in which the app is turned on, and its folders to the projects the caller may browse. Reading a cycle by id, a test
case's steps and a test case's executions check nothing beyond the caller being signed in. The tools check for
themselves:
- `qality_listTestCycles` and `qality_listFolders` ask Jira whether the caller may browse the project first, and ask
  the app nothing about a project they may not. They send the project's id and keep only that project's cycles and
  folders, and a folder read by id must belong to the project.
- `qality_getTestCycle` asks Jira whether the caller may browse the cycle's project before giving anything of it, and
  answers as for a cycle that isn't there otherwise.
- `qality_getTestSteps` and `qality_listExecutions` ask Jira's issue API for the test case as the caller first, and ask
  the app nothing about an issue they may not browse. An execution that ran in a cycle of a project the caller may not
  browse is counted in `executionsHidden`, not shown.
- Test cases in a cycle or folder, and issues linked to an execution, are named only when Jira's search finds them for
  the caller; the rest are counted in `testCasesHidden` and `linkedIssuesHidden`.

A project key and an issue key must match Jira's patterns, and a cycle, folder or version id is a whole number, before
any request. The app has no error answers of its own: an id it doesn't have, or a project it isn't turned on for, comes
back as 500, and the tools say what it most likely means.

**How they were checked.** Unit tests cover:
- the probe's answer, and a 404 as missing;
- the cycle list with the project's id and filters, another project's cycle counted, and the description as text with
  its mail address replaced;
- nothing asked of the app for a project the caller may not browse, and the app's failure explained;
- a cycle's test cases in order, by key, with testers by display name, a hidden test case and a hidden linked issue
  counted, and the first 200 named with the rest counted;
- nothing of a cycle in a project the caller may not browse, and a cycle the app lacks explained;
- a test case's steps in order, as text, with attachments counted;
- nothing asked of the app for a test case Jira doesn't show;
- executions with their steps, ad hoc and in cycles, one in a cycle of a project the caller may not browse counted, and
  testers by display name, without user keys, mail addresses or attachment ids;
- the top-level folders of the project, a folder's subfolders and test cases, and a folder of another project refused;
- a 404 and the app's refusal explained, and only GET requests sent to the app, only to the routes above.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** the traceability and test execution reports, the insights on a test case's failed steps and
reported bugs, and every write: creating cycles and executions, recording results, linking bugs, and editing steps and
folders.

## IT Assets, License - Asset Management for Jira

IT Assets, License - Asset Management for Jira, JSM, ITSM, by DevSamurai, Marketplace key
`com.devsamurai.plugin.jira.asset`; the app calls itself AssetIT. It keeps hardware assets with their models, status
labels, locations, departments and inventories, software licences and the seats checked out from them, accessories,
components and consumables, who or what each is checked out to, and the history of every change, in its own tables.
Added on 2026-12-29; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **2.0.10** for Data Center (Marketplace build 1004902), released 2026-12-16, for Jira 9.0.0 to 10.7.4 |
| API used | The REST API the app's own pages call, at `/rest/ast/1.0`, and Jira's own search, user and myself APIs |
| Tools | 5, all read-only, in the toolset `assetit_inventory` |
| Detection | `GET /rest/ast/1.0/permissions/user` at startup, what the app lets the caller do, which reads their permission groups and saves nothing; Jira answers 404 when the app isn't installed. `JIRA_APPS` can name the apps to offer instead (`assetit` for this one) |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The Marketplace artifact is an OBR holding the plugin jar and its dependencies. The
jar's `atlassian-plugin.xml` declares a REST module at `/rest/ast` (version 1.0), servlets for images, the app's pages,
issue and portal panels, and Active Objects tables for assets, licences and their seats, accessories, components,
consumables, kits, models, categories, manufacturers, suppliers, locations, departments, status labels, custom fields,
permission groups, bookings, custody, maintenance and the action log. `javap` on the REST resources, the services behind
them and the objects they answer gave the routes, what each checks and the shape of the answers. No route the tools call
carries an annotation that lets in anyone not signed in, and each takes the signed-in Jira user, so a personal access
token works. The Marketplace listing links no REST documentation, so the routes were checked against the jar alone.
Only the GET routes below are called. The others create, change, check out, check in, audit, book, delete and import
items, and save settings, permission groups and reports. Two GET routes are left out too: `GET /permissions` lists the
permission groups with their members, which the tools don't need, and `GET /licenses/{id}/usedBy` gives the seats that
reading the licence already gives. The services behind the routes the tools call only read, with one exception that
changes nothing anyone sees: when the app turns an inventory into an answer, it stores an inventory image saved as empty
text as no image, as its own pages do each time they show an item.

| Tool | Request |
|---|---|
| `assetit_listAssets` | `GET /assets` with `offset`, `limit`, `filter` (a JSON object with `name`, `assetTag` and `serial`) and `status=deployed` for checked-out assets, then `GET /rest/api/2/user` with `key` for the people the assets are checked out to |
| `assetit_getAsset` | `GET /assets/{id}` and `GET /permissions/user` first, and `GET /rest/api/2/myself` for someone who may see only their own assets, then `GET /assets/{id}/history` with `offset=0` and `limit=20`, `POST /rest/api/2/search` with `key in (...)` for the linked issues and `GET /rest/api/2/user` for the people |
| `assetit_listLicenses` | `GET /licenses` with `offset`, `limit` and `filter` (a JSON object with `name`) |
| `assetit_getLicense` | `GET /licenses/{id}`, then `POST /rest/api/2/search` for the linked issues and `GET /rest/api/2/user` for the seat holders and the people in its history |
| `assetit_listStock` | `GET /accessories`, `GET /components` or `GET /consumables` with `offset` and `limit` (200 rows at a time for a search) |

The answers:
- An **asset** gives its id, asset tag, name, serial number, model with its model number and manufacturer, category,
  status label, location, department, inventory, who or what it is checked out to (a user key, a location or another
  asset), when it was last checked out and is expected back, its warranty, whether it can be requested, its audit
  dates, how often it was checked out and in, its child assets, the licence seats and components checked out to it, the
  keys of the issues linked to it, and its purchase date, cost, currency, order number, supplier, depreciation, notes,
  custom fields, image and custody signatures. The list takes page sizes of 10, 20, 50, 100, 200 or 500 from an offset,
  newest change first, and counts the total on the first page only. The tools give people by display name, linked
  issues by key and summary, and the first 200 child assets and licences.
- An asset's **history** gives each change's action, when, who made it, by user key, the item and the person, location
  or asset it went to, when it is expected back, a note, a file name, a signature and the details of the change, newest
  first. The tools give the latest 20 without the note, file name, signature or details.
- A **licence** gives its id, name, manufacturer, category, department, inventory, seats, seats in use and free,
  expiration and termination dates, whether it is maintained and can be reassigned, its key, who it is licensed to by
  name and mail address, its purchase date, cost, currency, order numbers, supplier, depreciation, notes and custom
  fields, the keys of the issues linked to it, and its seats, each with the person, by user key, or the asset holding
  it, how many, a note and a copy of the licence, key included. Read alone, it also gives its whole history, newest
  first. The tools give seat holders by display name, the first 200 of them, and the latest 20 history entries.
- An **accessory, component or consumable** gives its id, name, category, manufacturer, model or item number,
  location, department, inventory, quantity, how many are free and its minimum quantity, its purchase details,
  supplier, notes and custom fields, and who has it. The tools add `lowStock` when the free count is at or below the
  minimum.

Left out: licence keys (a licence's `serial`), who a licence is licensed to, purchase dates, costs, currencies and order
numbers, suppliers, manufacturers' support contacts, location addresses, depreciation, notes, custom fields, images,
custody and checkout signatures, the notes, files and details of history entries, who has each accessory, component or
consumable, a component's serial number, user keys and mail addresses. An asset's own serial number is given: it names
the hardware and unlocks nothing.

The app checks its own permission groups on every route: a group lets its members view all items of a kind (assets,
licences, accessories, components, consumables), or only those checked out to them, in the inventories it covers, and
AssetIT administrators see everything. Its lists keep to the caller's inventories, narrowed to those they chose in the
app, and to their own items when a group lets them view only those; reading a licence by id applies both rules.
Reading an asset by id keeps to the inventories alone, and an asset's history checks only that the caller may view
some assets. The tools check for themselves:
- `assetit_getAsset` reads the caller's own permissions from the app (`GET /permissions/user`) and applies the app's
  rule before giving anything: an AssetIT administrator or someone who may view all assets sees the asset; someone who
  may view only their own sees it only when it is checked out to them, by the user key Jira gives for the token; anyone
  else is answered as for an asset that isn't there. The history is read only after that.
- Linked issues are named only when Jira's search finds them for the caller; the rest are counted in
  `linkedIssuesHidden`.
- People are named by display name as Jira shows them. A seat holder Jira doesn't show is counted in
  `seatHoldersHidden`; a person an asset is checked out to whom Jira doesn't show is given as a person, without a name.
- Searches send the app only filters it matches against fields the tools give: an asset's name, asset tag or serial
  number, and a licence's name. The app's text search also matches custom fields and suppliers, and how many rows it
  answered would tell what those hold, so the stock search never goes to the app: the tools read 200 items at a time
  from `startAt`, keep those whose name, category, location, department or manufacturer holds the text, and give no
  total for it.

An asset or licence id is a whole number, a search text is at most 100 characters, and a page at most 50 rows, before
any request. The app answers its refusals 401, or 400 when no permission group grants what was asked, and an item it
doesn't have or keeps from the caller 404; the tools say which.

**How they were checked.** Unit tests cover:
- the probe's answer, and a 404 as missing;
- the asset list with people by display name, assets checked out to a location and to another asset, and a person Jira
  doesn't show, without purchase details, notes, custom fields, signatures, user keys or mail addresses;
- the name, tag and serial filters, checked-out assets only, and the app's page size, with the next page;
- an asset with its child assets, licences, linked issues, one hidden, and its history, without notes, files,
  signatures or change details;
- someone who may see only their own assets reading one checked out to them, and refused one checked out to someone
  else, with no history or search asked;
- an asset the app doesn't have, its refusals with 401 and 400, and an answer for another id refused;
- the licence list with its name filter and seat counts, and a licence's seat holders, one hidden, an asset holding a
  seat, its linked issues and history, never its key, licensee or costs;
- the first 200 seat holders and latest 20 history entries, with the rest counted;
- each kind of stock from its own route with `lowStock`, and a search made by the tools over 200 rows at a time, kept
  to the fields given, without a total and with where to look further;
- only GET requests sent to the app, only to the routes above, and ids, page sizes, texts and kinds out of range
  refused before any request.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** what one person holds, kits, bookings and reservations, maintenance, audits, models, the dashboard
figures and the app's reports, and every write: checking items out and in, auditing, booking, and creating, changing
and deleting items.

## TFS4JIRA Azure DevOps integration

TFS4JIRA Azure DevOps integration, by Spartez, now Appfire, Marketplace key `com.spartez.jira.plugins.bork.tfs4jira`.
It syncs Azure DevOps and Team Foundation Server work items with Jira issues through the TFS4JIRA Synchronizer, a
separate service the customer runs, and shows the check-ins (TFVC changesets and Git commits) linked to an issue in a
panel on it. The Jira plugin keeps only the Synchronizer's address, a key it shares with it, whether the panel is
turned off and which projects show it; the check-ins come from the Synchronizer each time they are asked for. Added on
2026-12-30; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **13.0.4-jira11** for Data Center (Marketplace build 1100102632), released 2026-12-23, for Jira 11.0.0 to 11.3.15 |
| API used | The REST API the plugin's own panel and settings page call, at `/rest/com.spartez.jira.plugins.bork/1.0`, and Jira's own issue, search, project and permission APIs |
| Tools | 3, all read-only, in the toolset `tfs4jira_checkins`; `tfs4jira_getSynchronizerSetup` is for Jira administrators only |
| Detection | `GET /rest/com.spartez.jira.plugins.bork/1.0/sync/configuration` at startup, the Synchronizer's settings, which the plugin gives Jira administrators, reading three of its settings and saving nothing, and answers 401 to anyone else; the answer is not kept. Jira answers 404 when the plugin isn't installed. `JIRA_APPS` can name the apps to offer instead (`tfs4jira` for this one) |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The plugin is one jar. Its `atlassian-plugin.xml` declares a REST module at
`/rest/com.spartez.jira.plugins.bork` (version 1.0) on REST v2, the check-ins panel on the issue page, shown when the
panel isn't turned off, the issue's project is on the panel's list and the caller has View Development Tools, a
settings page for administrators, and a getting-started page. `javap` on its four REST resources and the components
behind them gave the routes, what each checks and how each answers; the panel's script showed the fields of a check-in
and the names of TFS's change type codes. Each route takes the signed-in Jira user and checks them itself, so a
personal access token works. The routes were checked against the jar alone, not against vendor documentation. Only the GET routes below
are called. The others save the Synchronizer's settings and the panel's projects, test a connection to the
Synchronizer, and rescan a repository; `GET /rescan` answers 503 without doing anything; and `GET /sync/v2/information`,
which the Synchronizer calls, saves the caller's address, version and the time as its last call, so the tools never
call it. A check-in read sends the Synchronizer a signed request with the issue's keys, or the project's key, and
reads its answer; the plugin saves nothing. Reading the panel's projects moves that list to the plugin's newer
settings format when only the older one is there, as each issue page does when it decides whether to show the panel;
nothing else is saved.

| Tool | Request |
|---|---|
| `tfs4jira_getIssueCheckins` | `GET /rest/api/2/issue/{key}` first, then `GET /changesets/issue/{issueKey}` and `GET /changesets/associated/issue/{issueKey}`, each with `withsubtasks`, and `POST /rest/api/2/search` with `key in (...)` for the issues the check-ins name |
| `tfs4jira_listProjectCheckins` | `GET /rest/api/2/mypermissions` with `projectKey` and `GET /rest/api/2/project/{key}` first, then `GET /changesets/project/{projectKey}` and `POST /rest/api/2/search` for the issues the check-ins name |
| `tfs4jira_getSynchronizerSetup` | `GET /sync/configuration` and `GET /projects-with-checkins-panel-enabled`, then `GET /rest/api/2/mypermissions` with `projectId` and `GET /rest/api/2/project/{id}` for each project on the panel's list |

The answers:
- A **check-in** gives its id (a TFVC changeset number or a Git commit hash), whether it is a Git commit, its date in
  milliseconds, its author as Azure DevOps or TFS gives it, its comment, a link to it, its TFVC check-in notes, and its
  files, each with a change type code, a path and links, with how many it changed in all. The issue routes give the
  check-ins whose comment names the issue, and those of the work items synced with it, optionally with its sub-tasks';
  the project route gives the project's newest. The routes give every check-in the Synchronizer answers, without
  pages. The tools give each check-in once, newest first, 25 unless asked for up to 100, with what found it (its
  comment, a work item or both), its date as an ISO 8601 time, its first 20 files with their change (added, edited,
  renamed, deleted, branched, merged or copied), and the issues its comment and notes name, by key and summary.
- The **settings** give the Synchronizer's address, its key emptied, and whether the panel is turned off; the panel's
  **projects** give each project's id and name. The tools give only whether an address is set, whether the panel is
  turned off, and each project by key and name.

Left out: the Synchronizer's address and key, the repositories' ids, the files' own links, a link that carries a user
name, password or secret-looking parameter, and the time zone the plugin adds. Mail addresses in authors, comments and
notes are replaced. A check-in's author is given as Azure DevOps or TFS names them, which is not a Jira user.

The plugin gives an issue's check-ins to someone with View Development Tools on the issue, a project's to someone with
it in the project, and its settings to Jira administrators, answering 401 to anyone else, and 403 while its licence
isn't valid. It looks the issue up without asking whether the caller may browse it. The tools check for themselves:
- `tfs4jira_getIssueCheckins` asks Jira's issue API for the issue as the caller first, and asks the plugin nothing
  about an issue they may not browse.
- `tfs4jira_listProjectCheckins` asks Jira whether the caller may browse the project first, and asks the plugin nothing
  about a project they may not. A project's check-ins may belong to issues the caller may not see, so a check-in is
  given only when its comment or notes name an issue of the project that Jira's search finds for the caller; the rest
  are counted in `checkinsHidden`. The newest 500 are checked, and any beyond them counted in `checkinsNotChecked`.
- Issues a check-in names are given with their summary only when Jira's search finds them for the caller; the rest are
  counted in `issuesNotFound`. The comment is given as written.
- `tfs4jira_getSynchronizerSetup` names a project on the panel's list only when Jira lets the caller browse it; the
  rest are counted in `checkinsPanelProjectsHidden`.

An issue key and a project key must match Jira's patterns before any request. The plugin's error answers are never
passed on: the tools say what a 401, a 403, a 400 (the Synchronizer isn't set up, or refused the request), a 404 and
the Synchronizer's own failures mean. When the work item route fails, as it does for a Synchronizer too old to have
it, the issue's check-ins found by their comments are still given, with `workItemCheckinsNotRead` saying why.

**How they were checked.** Unit tests cover:
- the probe answered and refused, and a 404 as missing;
- an issue's check-ins from both routes, each once and newest first with what found it, a TFVC changeset with its notes
  and files, a Git commit with the first 20 of its files and the rest counted, links with credentials or a token left
  out, mail addresses replaced, and a named issue Jira doesn't show counted;
- sub-tasks asked for, and the number of check-ins asked for, with the rest counted;
- the check-ins found by their comments given when the work item route fails, with why;
- nothing asked of the plugin for an issue Jira doesn't show;
- each refusal and failure explained without the plugin's error body;
- a project's check-ins kept only when they name an issue of the project Jira shows, the rest counted, and nothing
  asked of the plugin for a project the caller may not browse;
- the setup without the Synchronizer's address or key, a project the caller may not browse counted, the list sent as
  JSON text, and the refusal to anyone but an administrator explained;
- only GET requests sent to the plugin, only to the routes above.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** the repositories the Synchronizer reads and its sync profiles, which the Synchronizer keeps itself
and the Jira plugin doesn't serve, and every write: rescanning a repository and changing the settings.

## Portfolio Roadmaps, Kanban & Timeline Structure for Jira

Portfolio Roadmaps, Kanban & Timeline Structure for Jira, by DevSamurai, Marketplace key
`com.devsamurai.plugin.jira.route-map`, calls itself Routemap. It keeps roadmaps in its own tables: each covers some
projects and has lanes, containers that group bars, bars that put an issue on the timeline with its own dates,
milestones, releases that group Jira versions, kanban boards, filters and an activity feed. A roadmap is private or
public, and its owner shares it with people and groups to view or to edit. It isn't DevSamurai's [Agile User Story Map,
Portfolio Roadmaps & Persona for Jira](#agile-user-story-map-portfolio-roadmaps--persona-for-jira), supported already.
Added on 2026-12-30; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **2.0.14-j12** for Data Center (Marketplace build 1007421), released 2026-12-17, for Jira 12.0.0; the same release is built for Jira 11.0.0 to 11.3.15 as 2.0.14-j11 (build 1007391), and 2.0.13 (build 1007361) is the latest for Jira 9.0.0 to 10.7.4 |
| API used | The REST API the app's own roadmap page calls, at `/rest/routemap/1.0`, and Jira's own search, version, project, permission and user APIs |
| Tools | 4, all read-only, in the toolset `portfolioroadmaps_roadmaps` |
| Detection | `GET /rest/routemap/1.0/roadmap/is-show-leave-review-modal` at startup, whether the app's page asks for a Marketplace review, which counts the instance's roadmaps and saves nothing; the answer is not kept. Jira answers 404 when the app isn't installed. `JIRA_APPS` can name the apps to offer instead (`portfolioroadmaps` for this one) |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app is one jar. Its `atlassian-plugin.xml` declares a REST module at `/rest/routemap`
(version 1.0), the roadmap page, a panel on the issue page, an administration page, its Active Objects tables, and three
servlets for its page's JQL, issue and licence lookups. `javap` on its REST resources and the services behind them gave
the routes, what each checks and how each answers, and each read route was traced through the calls it makes to see
whether it saves anything. Each route takes the signed-in Jira user, so a personal access token works, and answers 401
to anyone who may not use Jira Software or Jira Core. The routes were checked against the jar alone, not against vendor
documentation. Only the GET routes below are called. The others create, change, rank, expand and delete roadmaps and
their parts, change Jira issues, versions and sprints, and save settings; reading a person's settings or the app's own
settings creates them when they aren't there yet, and reading a kanban board's columns saves them, so the tools call
none of those. When it lists a roadmap's bars, the app removes those of issues deleted from Jira, and gives a bar
without a created or updated time the roadmap's creation time, as its own roadmap page does each time it is opened.

| Tool | Request |
|---|---|
| `portfolioroadmaps_listRoadmaps` | `GET /rest/api/2/mypermissions` with `projectKey` and `GET /rest/api/2/project/{key}` first when a project is asked for, then `GET /roadmap` with `offset`, `limit`, `sortOption=desc`, `filterType` and, when asked, `projectIds` and `keyword`, then `GET /rest/api/2/mypermissions` and `GET /rest/api/2/project/{id}` for its projects and `GET /rest/api/2/user` for each owner |
| `portfolioroadmaps_getRoadmap` | `GET /roadmap/{id}`, then `GET /lanes` with `roadmapId` for the features and the release timeline, `GET /milestone` and `GET /containers` with `roadmapId`, and Jira's project, permission and user APIs as above |
| `portfolioroadmaps_listRoadmapIssues` | `GET /roadmap/{id}`, then `GET /lanes` for the features timeline, `GET /containers` and `GET /bar` with `roadmapId`, and `POST /rest/api/2/search` with `id in (...)` for the page's issues |
| `portfolioroadmaps_listRoadmapReleases` | `GET /roadmap/{id}`, then `GET /lanes` for the release timeline and `GET /releases/releases` with `roadmapId`, `offset` and `limit`, then `GET /rest/api/2/version/{id}` for each Jira version in them and Jira's project and permission APIs for their projects |

The answers:
- A **roadmap** gives its id, title, description, start and end dates, owner by user key, the ids of the projects it
  covers, the user keys and group names it is shared with to view and to edit, whether it is private, the fields its
  dates and progress come from, which views it has on, and when it was created and changed. The list gives a page of
  them with how many there are in all.
- A **lane** gives its id, title, description, colour, rank and the project it belongs to, if any; the app keeps a
  roadmap's lanes per view. A **container** gives its lane, title and dates; a **milestone** its title, date and line
  style.
- A **bar** gives its lane, container, the Jira issue's id, its dates on the roadmap, its colour, rank and progress.
  The route gives every bar of the roadmap, without pages.
- A **release** gives its lane and the ids of the Jira versions it groups, with their projects; it has no name or dates
  of its own.

The tools give a roadmap's owner by display name, its projects by key and name, who it is shared with as two counts,
and its views by name; a description as plain text with mail addresses replaced; bars in lane order, 50 at a time
unless asked for up to 100, each issue by key and summary with its lane and container by title; and each release's
versions as Jira gives them to the caller, by name and project key with their dates and whether each is released,
archived or overdue.

Left out: the user keys and group names a roadmap is shared with, people's user keys, the fields a roadmap's dates and
progress come from, colours, ranks, whether a lane is expanded, a version's links, the app's activity feed and messages,
which are people's comments, its saved filters, and its kanban boards, whose column route saves.

The app shows a roadmap to its owner, the people and groups it is shared with, Jira administrators, and everyone once it
is public: its list keeps to those, its read by id answers 404 for any other, and its lane, container, bar, milestone
and release routes answer 403. It leaves out the lanes of projects the caller may not browse, but gives every
container, bar and release of a roadmap the caller may see, whatever the project or issue. The tools check for
themselves:
- Every tool about one roadmap reads it by id first, as the caller, and asks nothing more about a roadmap they may not
  see, which is answered as not found.
- A project a roadmap covers is named only when Jira lets the caller browse it; the others are counted in
  `projectsHidden`. A project asked for in the list must be one the caller may browse, and only roadmaps covering that
  project itself are kept, since the app matches a project id's digits anywhere in a roadmap's list.
- A lane is given only when it belongs to no project or to one the caller may browse; the others are counted in
  `lanesHidden`, the containers in them in `containersHidden`, and the releases in them in `releasesHidden`.
- An issue on the timeline is named only when Jira's search finds it for the caller; the rest of the page is counted in
  `issuesHidden`.
- A release's Jira version is given only when Jira shows it to the caller; the rest are counted in `versionsHidden`.
  At most 100 versions are read, and any beyond them counted in `versionsNotRead`.

The list's sort order is always sent as `desc`, newest first, as the app's own page sends it; the caller can't choose
another. Roadmap and lane ids must be whole numbers and a project key must match Jira's pattern before any request.
The app's error answers are never passed on: the tools say what a 401, a 403, a 404 and its other failures mean.

**How they were checked.** Unit tests cover:
- the probe answered, and a 404 as missing;
- the list newest first with the app's own name for what to show, the owner by display name, projects the caller may
  browse named and the rest counted, who a roadmap is shared with counted, and a mail address in its description
  replaced;
- a project asked for sent by id, roadmaps that only match its digits left out, and nothing asked of the app for a
  project the caller may not browse;
- a roadmap with its lanes, containers and milestones, a lane of a project the caller may not browse and its containers
  counted;
- a roadmap the caller may not see answered as not found, with none of its parts read;
- the issues on the timeline in lane order, an issue Jira's search doesn't find counted, paged, and kept to a lane;
- releases with the versions Jira shows, a hidden version and a release in a hidden lane counted;
- each refusal and failure explained without the app's error body;
- only GET requests sent to the app, only to the routes above.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** the kanban boards, whose column route saves, the activity feed and messages, saved filters,
prioritization tables, and every write: creating and changing roadmaps, lanes, bars, milestones and releases.

## Easy Agile Roadmaps for Jira

Easy Agile Roadmaps for Jira, by Easy Agile, Marketplace key `com.arijea.easy-agile-roadmaps`. It draws a roadmap on
each Jira Software board: its issues as bars with their own start and end dates, grouped in themes and rows, with
markers for dates and Jira versions. It keeps the roadmap in Jira's own entity properties rather than tables of its
own: the board's themes and markers in the board's properties, and each issue's bars in the issue's. It isn't Easy
Agile's [TeamRhythm](#easy-agile-teamrhythm), supported already. Added on 2026-12-31; see the [roadmap](#roadmap) for
why.

| | |
|---|---|
| Built from | Version **5.1.2** for Data Center (Marketplace build 60000000012), released 2026-10-30, for Jira 9.4.0 to 10.7.4 |
| API used | The issue search the app's own roadmap page calls, at `/rest/ear/1.0`, and Jira Software's board API and Jira's own issue property, search and version APIs |
| Tools | 3, all read-only, in the toolset `easyagileroadmaps_roadmaps` |
| Detection | `GET /rest/ear/1.0/config` at startup, the start and due date fields the app uses, which it gives any signed-in user, reading its one settings row and saving nothing; the answer is not kept. Jira answers 404 when the app isn't installed. `JIRA_APPS` can name the apps to offer instead (`easyagileroadmaps` for this one) |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app is one jar. Its `atlassian-plugin.xml` declares a REST module at `/rest/ear`
(version 1.0), the roadmap page on boards, an administration page, an index of one issue property, a listener that
moves roadmaps from the tables older versions kept into entity properties, and those older tables. `javap` on its two
REST resources and the service behind them gave the routes, what each checks and how each answers, and the roadmap
page's script gave the properties it reads and writes and their shape. Each route takes the signed-in Jira user, so a
personal access token works. The routes were checked against the jar alone, not against vendor documentation. Of the
app's three routes, only its two GET routes are called, the issue search below and the date fields at startup; the third
saves the date fields. Every other read goes to Jira's own API, as the caller. The app's roadmap page saves a board
property to learn whether the person may change the board, and moves a roadmap an older version kept into the current
properties; the tools do neither.

| Tool | Request |
|---|---|
| `easyagileroadmaps_getRoadmap` | `GET /rest/agile/1.0/board/{id}`, then `GET /rest/agile/1.0/board/{id}/properties/EA-themes` and `.../ear-markers` (and `.../ear-themes`, which older roadmaps kept, when either is missing), then `GET /rest/api/2/version/{id}` for each version marker |
| `easyagileroadmaps_listScheduledIssues` | `GET /rest/agile/1.0/board/{id}` and `GET /rest/agile/1.0/board/{id}/configuration` for its filter, its themes as above, then `GET /issues/properties` with `jql` set to `filter = {filter id} AND issue.property[EA-schedules].tags is not empty`, `properties=ear-schedules`, `startAt` and `maxResults`, then `POST /rest/api/2/search` with `id in (...)` for the page's issues |
| `easyagileroadmaps_getIssueSchedule` | `GET /rest/api/2/issue/{key}`, then `GET /rest/api/2/issue/{key}/properties/ear-schedules`, then `GET /rest/agile/1.0/board/{id}` and its themes as above for each board it names |

The answers:
- A board's **themes** property gives each theme's id, name and the ids of its rows; issues without a theme are kept in
  a theme of the app's own, which the tools call "Issues without themes".
- Its **markers** property gives each marker's id and either a Jira version's id or a title, a start date, maybe an
  end date, and a colour. The app writes them compactly, with dates as DDMMYY; older roadmaps spelled them out.
- An issue's **bars** property gives, for each bar, the board's id, its start and end in milliseconds or as a date, its
  theme's id and row, whether it is shown, and where the page drew it.
- The app's issue search runs the JQL it is given as the signed-in user and gives each issue's id and key with the
  properties asked for, and how many issues the query finds in all. It pages as asked.

The tools give themes by name in roadmap order; date markers by title with their dates; each version marker as Jira
gives the version to the caller, by name with its dates and whether it is released or archived; and each bar's start
and end as a day, with its theme's name. A theme's name is cut to 200 characters with mail addresses replaced.

Left out: colours, where the page drew a bar, row ids, the app's change history and the date fields it is set to use,
and the board properties that record which issue types it shows and whether the person may change the board.

Jira Software's board API answers 404 for a board the caller may not see, and Jira's issue property API for an issue
they may not browse. The app's issue search finds only issues the caller may see, and reads their properties as them.
A version marker keeps a Jira version by id, whatever its project. The tools check for themselves:
- Every tool about a board asks Jira Software for the board first, as the caller, and asks nothing more about a board
  they may not see, which is answered as not found.
- An issue is named only when Jira's search finds it for the caller; the rest of the page is counted in
  `issuesHidden`. Issues of the board's filter scheduled only on other boards are counted in `issuesOnOtherBoardsOnly`.
- An issue's bars on other boards are given only for boards Jira Software shows the caller; the others are counted in
  `boardsHidden`. At most 20 boards are read, and any beyond them counted in `boardsNotRead`.
- A version marker is given only when Jira shows the version to the caller; the rest are counted in
  `versionMarkersHidden`. At most 50 versions are read, and any beyond them counted in `versionMarkersNotRead`.

The search's JQL is fixed: only the board's filter id, a whole number Jira Software gives, goes into it. Board ids must
be whole numbers and an issue key must match Jira's pattern before any request. The app's error answers are never
passed on: the tools say what a 400, a 401, a 404 and its other failures mean.

**How they were checked.** Unit tests cover:
- the probe answered, and a 404 as missing;
- a board's themes, including the app's own for issues without one, date markers written compactly with a two-digit
  year read as the app reads it, and a version Jira shows named while one it doesn't is counted;
- an older roadmap's themes and markers kept together and spelled out;
- a board the caller may not see answered as not found, with none of its properties read;
- a board's scheduled issues with their bars on it and their themes found by id or by row, an issue Jira's search
  doesn't find counted, one scheduled only on another board counted, and pages as asked;
- an issue's bars on the boards Jira Software shows, a hidden board counted, an issue with no bars, and one the caller
  may not browse answered as not found;
- inputs outside their limits refused before any request;
- each refusal and failure explained without the app's error body;
- only GET requests sent to the app, only to the route above, and mail addresses and colours never given.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** issues the roadmap shows from Jira's own date fields rather than bars of their own, which Jira's
search finds with the fields the probe names; the issues of a roadmap an older version kept, until the app's roadmap
page has moved it into the current properties; and every write: scheduling and moving issues, and changing themes and
markers.

## Planyway

Resource Capacity Planning, Advanced Roadmaps, Time Tracking, by Planyway, Marketplace key `com.planyway`; its plugin
calls itself Planyway Portfolio and Calendar for Jira. It plans Jira issues on a calendar and a timeline: each issue's
planned start and end, its parts (pieces of the work planned for one person each), and milestones for epics and
projects. It keeps the plan in Jira's own entity properties, and timesheet approvals, people's settings and their rates
in tables of its own. It isn't Atlassian's [Advanced Roadmaps](#advanced-roadmaps), supported already. Added on
2026-12-31; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **2.7.49.2-j11** for Data Center (Marketplace build 1003536), released 2026-12-03, for Jira 11.0.0 to 11.3.15 |
| API used | The two timesheet approval lists of the app's REST API at `/rest/planyway/1`, which its own pages call, and Jira's own permission, project, project property, issue, issue property, search and user APIs |
| Tools | 5, all read-only, in the toolset `planyway_plans` |
| Detection | `GET /rest/planyway/1/jql-filters` at startup, the caller's own and shared Jira filters by id and name, which the app reads from Jira for any signed-in user, saving nothing; the answer is not kept. Jira answers 404 when the app isn't installed. `JIRA_APPS` can name the apps to offer instead (`planyway` for this one) |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app is one jar. Its `atlassian-plugin.xml` declares a REST module at
`/rest/planyway` (version 1), the app's pages, tables for people's settings, their rates and timesheet approvals, two
global permissions for its financial views, and an index of the issue property `planywayDates` (start, end, days and
the rolled-up start and end, as dates and a number). `javap` on its REST resources and the services behind them gave
the routes, what each checks and how each answers, and the services that read and write the properties gave their
names and shape. Each route takes the signed-in Jira user, so a personal access token works. The routes were checked
against the jar alone, not against vendor documentation. Only three of the app's routes are called: the two approval
lists, which the app takes as POST and which only read, and the probe. The app's own issue search and its setup route
aren't called, because they change Jira as they answer. Every other read goes to Jira's own API, as the caller.

| Tool | Request |
|---|---|
| `planyway_listPlannedIssues` | `GET /rest/api/2/mypermissions` for Browse Projects in the project and `GET /rest/api/2/project/{key}`, then `POST /rest/api/2/search` with `jql` set to `project = {id} AND issue.property[planywayDates].end >= "{from}" AND issue.property[planywayDates].start <= "{to}" ORDER BY key ASC` (each date clause only when given, or `issue.property[planywayDates].start is not EMPTY` without either), `fields` summary, `startAt` and `maxResults`, then `GET /rest/api/2/issue/{key}/properties/planywayDates` for each issue found |
| `planyway_getIssuePlan` | `GET /rest/api/2/issue/{key}` with `fields=summary`, then `GET /rest/api/2/issue/{key}/properties/planywayDates`, `.../planywayIssueParts` and `.../planywayEpicMilestones`, then `GET /rest/api/2/user` for each person a part is planned for |
| `planyway_listProjectMilestones` | `GET /rest/api/2/mypermissions` and `GET /rest/api/2/project/{key}` as above, then `GET /rest/api/2/project/{id}/properties/pwMilestone` |
| `planyway_listMyTimesheetApprovals` | `POST /rest/planyway/1/getMyApprovals` with `{"from": "YYYY-MM-DD", "to": "YYYY-MM-DD"}`, or `{}` for every approval, then `GET /rest/api/2/user?username=` for each person named |
| `planyway_listTimesheetApprovalsToReview` | `POST /rest/planyway/1/getIncomingApprovals` with the same body, then `GET /rest/api/2/user?username=` for each person named |

The answers:
- An issue's **`planywayDates`** property gives its planned start and end as days or times, the number of days,
  whether it is planned in whole days, and for a parent the start and end rolled up from its children.
- Its **`planywayIssueParts`** property gives each part's id, the person it is planned for by Jira user key or
  username, its start and end, whether it is done, its planned minutes and how they are counted, and the estimate and
  remaining time the app copied from Jira.
- An epic's **`planywayEpicMilestones`** property gives each milestone's id, name, date and whether it is done.
- A project's **`pwMilestone`** property is `{"v1": text}`, the text being the milestones' JSON list deflated and
  base64-encoded; each milestone has an id, a title, a date or time, whether it is a whole day and whether it is done.
  The tools unpack it as the app does, to at most 1 MB.
- The approval lists answer 200 whatever happens, with `success` and `data`, or `success: false` and a message. Each
  approval has an id built from its author's username and period, its author's and approver's usernames, its period,
  its status (submitted, approved or returned), its comment, the seconds approved, and when it was submitted and last
  changed. `getMyApprovals` gives the caller's own, those overlapping the period when one is given;
  `getIncomingApprovals` gives those submitted to the caller, every one not yet approved and, with a period, the
  approved ones overlapping it.

The tools give each issue by key and summary with its planned dates; each part with its dates, planned minutes,
whether it is done and the display name of the person it is planned for; milestones by name with their dates, project
milestones in date order; and each approval with its period, status, approved seconds, comment and dates, its author
and approver by display name. Names and comments are cut to 300 and 2,000 characters with mail addresses replaced.

Left out: approval ids and every username and user key, part ids, the estimate and remaining time copied from Jira
(Jira's own fields hold them), the issue descriptions the app keeps in `planywayDescription`, people's rates and costs,
who may see the financial views and in which currency, people's settings, the settings the app stores, and the Jira
filters the probe lists.

Jira's issue property API answers 404 for an issue the caller may not browse, and its project property API checks that
they may browse the project. The approval lists give only the caller's own approvals and those submitted to them,
found by the app with their username. The tools check for themselves:
- Every tool about a project asks Jira whether the caller may browse it, then for the project, and asks nothing more
  about one they may not browse, which is answered as not found. The search goes in by the project's id as Jira gave it.
- Planned issues are found with Jira's search as the caller, so issues they may not see aren't listed, and an issue's
  plan is read only after Jira gives the issue to the caller; one they may not browse is answered as not found.
- People are named by display name only, as Jira's user API gives them to the caller; a person Jira doesn't show is
  left unnamed and flagged with `plannedForHidden`, `submittedByHidden` or `approverHidden`.
- At most 50 parts and 50 epic milestones of an issue, 200 project milestones and 100 approvals are given, and the rest
  counted in `partsNotListed`, `epicMilestonesNotListed`, `milestonesNotListed` and `approvalsNotListed`.

Project keys and issue keys must match Jira's patterns, dates must be YYYY-MM-DD, and a period needs both days in
order, before any request. Only Jira's project id and the checked dates go into the search's JQL. The app's error
answers are never passed on: the tools say what a 404, a 401, a 403 and its other failures mean, and treat an answer
without `success` as a failure.

**How they were checked.** Unit tests cover:
- the probe answered, and a 404 as missing;
- a project's planned issues found by its id, with and without a period, a period out of order refused before the
  search, and a project the caller may not browse answered as not found without searching;
- an issue's plan with its parts, one person named by display name and one Jira doesn't show flagged, an epic's
  milestones with mail addresses replaced, and an issue the caller may not browse answered as not found without its
  properties read;
- a project's milestones unpacked from the deflated base64 the app writes and sorted by date, a project with none, a
  corrupt value answered with a plain message, and a project the caller may not browse not read;
- approvals submitted to the caller and the caller's own, with and without a period, without ids or usernames, a
  person Jira doesn't show flagged, and half a period refused before any request;
- each failure, in the answer's body or as a status, explained without the app's message;
- only GET requests, Jira's search and the two approval lists sent, and mail addresses, usernames and user keys never
  given.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** issues the app shows from Jira's own start and due date fields when it is set to use them; its
capacity and workload views; rates, costs and the financial views; and every write: planning and moving issues and
parts, milestones, and submitting, approving and returning timesheets.

## Exporter for Jira (Export issues to Excel & CSV)

Exporter for Jira (Export issues to Excel & CSV), by DEISER, Marketplace key `com.deiser.jira.exporter`; its plugin
calls itself Exporter - Export Issues to Excel CSV PDF. It exports the issues a search finds to Excel, CSV or PDF, with
extra content such as comments, transitions and attachments, at once or on a schedule, and mails the scheduled files.
Its own tables hold its settings, the scheduled exports and the log of their runs. Added on 2027-01-01; see the
[roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **5.1.5** for Data Center (Marketplace build 74000003272), released 2026-12-16, for Jira 11.0.0 to 11.3.15 |
| API used | Two GET routes of the app's REST API at `/rest/exporter/1.0`, which its scheduled exports page calls, and Jira's own user API |
| Tools | 2, both read-only, in the toolset `exporter_schedules` |
| Detection | `GET /rest/exporter/1.0/license/isLicense` at startup, whether the app's licence is valid, which the app gives any signed-in user, reading its licence and saving nothing; the answer is not kept. Jira answers 404 when the app isn't installed. `JIRA_APPS` can name the apps to offer instead (`exporter` for this one) |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app is one jar. Its `atlassian-plugin.xml` declares a REST module at
`/rest/exporter` (version 1.0), three tables (settings, scheduled exports and their runs), the pages for exporting and
for scheduled exports, a servlet that serves exported files, and a filter on the REST module that cleans request
bodies. `javap` on its REST resources and the managers, services and table classes behind them gave the routes, what
each checks, the queries each runs and how each answers, and a call graph from each route used found no create, save
or delete on the way. The pages' scripts gave the shape of the JSON text the app keeps for a schedule's days, format
and extra content, and the English for its run errors. Each route takes the signed-in Jira user, so a personal access
token works. The routes were checked against the jar alone, not against vendor documentation. Only the two routes
below and the probe are called; the app's other routes save, delete and run scheduled exports, export issues, and read
and change its settings.

| Tool | Request |
|---|---|
| `exporter_listScheduledExports` | `GET /rest/exporter/1.0/schedule?start={startAt}&limit={maxResults + 1}`, then `GET /rest/api/2/user?key=` for each owner and recipient |
| `exporter_listScheduledExportRuns` | `GET /rest/exporter/1.0/schedule/log/{id}` |

The answers:
- The list gives scheduled exports that aren't deleted, sorted by name, each with its id, name, owner's user key, days
  as JSON text (`{"type": "monthdays" or "weekdays", "values": [...]}`, weekdays counted from 1 for Sunday), the cron
  expression worked out from them, whether it is active, its time zone, when it was created and last ran, the people it
  mails the file to as user keys separated by commas, and what it exports: the JQL, the filter id, which columns
  (`user`, `filter` or `default`), the format as JSON text (`{"type": "excel", "csv" or "pdf", "option": ...}`, the
  option a CSV delimiter or a PDF page's size and orientation) and the extra content as JSON text (`{"data": [...]}`).
  When it names no one, the app mails the owner. The app adds the owner's display name, mail address and avatar link,
  and each recipient's key, username, name, mail address, display name and avatar link. Dates are in milliseconds.
- The log gives a schedule's last 20 runs, newest first, each with when it was queued, started and ended, its time
  zone, whether it was started by hand, whether the file was made and mailed, the file's name, an error code, and the
  schedule itself, and a `lastSent` date. The error codes say the file couldn't be made, Jira's mail server isn't set
  up or its outgoing mail is off, there was no address to mail, the mail couldn't be queued, the licence wasn't valid,
  the run timed out, or an unknown error.

The tools give each scheduled export by id and name with whether it is active, its owner and recipients by display
name, the days it runs on as days of the month or named weekdays, its time zone, when it was created and last ran, the
JQL and filter id, the format with a CSV delimiter or a PDF page's size and orientation, the columns and the extra
content; and each run with its times and time zone, whether it was started by hand, whether the file was made and
mailed, and what went wrong in plain words. Names are cut to 300 characters and JQL to 4,000, with mail addresses
replaced, and values that don't have the shape the app writes are left out.

Left out: user keys, usernames, mail addresses and avatar links; each run's file name, which identifies the exported
file; the schedule each run repeats; the cron expression, which the days give; the `lastSent` date, which the runs'
own dates give; the excluded issues' keys, which the app also folds into the JQL; and the app's settings.

The list gives a person only their own scheduled exports and a Jira administrator everyone's: the app adds the
caller's user key to its query unless they have Jira's Administer permission. The log checks the same for the
schedule it is asked about and answers an empty object otherwise, so it reads only schedules the list would show. The
tools check for themselves:
- People are named by display name only, as Jira's user API gives them to the caller, looked up by user key and never
  as a username; an owner Jira doesn't show is flagged with `ownerHidden`, and recipients it doesn't show are counted in
  `recipientsHidden`.
- A log without its list of runs, the app's answer for a schedule the caller may not see or that doesn't exist, is
  answered as not found.
- A page gives at most 50 scheduled exports, and one more is read to say whether there are `more`.

The schedule id is a whole number and the paging numbers are bounded before any request; only those numbers go into
the paths and the query, and the app's queries bind them or take them as numbers, with a fixed order. The app's error
answers are never passed on: the tools say what a 404, a 401, a 403 and its other failures mean.

**How they were checked.** Unit tests cover:
- the probe answered, and a 404 as missing;
- scheduled exports with their days, format, columns and extra content, the owner and recipients by display name, a
  person Jira doesn't show flagged or counted, a schedule naming no one given its owner, mail addresses replaced, and
  values of the wrong shape left out;
- paging by the start and size given, with one more read, and paging out of range refused before any request;
- a schedule's runs with their problems in plain words, an unknown error code, and no file names or schedule;
- a log the app answers empty, as not found, and a schedule id that isn't a whole number refused before any request;
- a 500, a 401 and a 404 explained without the app's message;
- only GET requests sent, people looked up by key only, and mail addresses, user keys, usernames, avatar links and
  file names never given.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** the app's settings (the issue limit, the most active schedules, whether mail can be sent and who
may export); exports in progress; reading exported files; and every write: exporting, scheduling, running, pausing
and deleting.

## Versions Hierarchy: Cross-Project Release Tree for Jira

Versions Hierarchy: Cross-Project Release Tree for Jira, by Broken Build Labs, Marketplace key
`net.brokenbuild.subversions`. It nests a project's Jira versions under other versions and under folders of its own,
so that a release can bundle the versions below it, and adds the JQL functions `subversions()` and `vhSubfolder()` and
a project permission for managing the tree. Its own tables hold the folders and the tree's items. Added on 2027-01-01;
see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Version **2.5.4** for Data Center (Marketplace build 2050401), released 2026-08-11, for Jira 8.20.0 to 11.3.15 |
| API used | Two GET routes of the app's REST API at `/rest/net.brokenbuild.versions-hierarchy/1.0`, which its tree page calls, and Jira's own permission, project and version APIs |
| Tools | 2, both read-only, in the toolset `versionshierarchy_tree` |
| Detection | `GET /rest/net.brokenbuild.versions-hierarchy/1.0/license` at startup, whether the app's licence is valid, which the app gives anyone, reading its licence and saving nothing; the answer is not kept. Jira answers 404 when the app isn't installed. `JIRA_APPS` can name the apps to offer instead (`versionshierarchy` for this one) |
| Status | Beta, read-only: not yet run against a live instance of the app |

**How the tools were built.** The app is one jar. Its `atlassian-plugin.xml` declares a REST module at
`/rest/net.brokenbuild.versions-hierarchy` (version 1.0), three tables (the tree's items, the folders and an older one
from version 1), the project page with the tree, version pickers for issue screens and the customer portal, the two
JQL functions and the project permission. The jar also carries the vendor's OpenAPI description of its public routes.
`javap` on the REST resources and the services, managers and table classes behind them gave the routes, what each
checks, the queries each runs and how each answers, and the pages' scripts gave the requests the tree page makes. Each
route takes the signed-in Jira user, so a personal access token works. Only the two routes below and the probe are
called; the app's other routes add, move, remove and import items, create and change folders and versions, change its
settings, and check and repair the tree.

| Tool | Request |
|---|---|
| `versionshierarchy_getTree` | `GET /rest/api/2/mypermissions` and `GET /rest/api/2/project/{projectKey}` for the project's id, then `GET /rest/net.brokenbuild.versions-hierarchy/1.0/versions-hierarchy/{projectId}?view=list` and `GET .../folder/{projectId}`, then `GET /rest/api/2/version/{id}` for each version that can be shown |
| `versionshierarchy_listFolders` | the same two Jira requests, then `GET /rest/net.brokenbuild.versions-hierarchy/1.0/folder/{projectId}` |

The answers:
- The tree's list gives its items flat, in the order they were made, each with its id, the id of the version or folder
  it stands for (`refId`), whether that is a version (`refTypeId` 1) or a folder (2), its parent item's id (none at the
  top), its position among its siblings (`sequence`) and its project's id. It gives no names: the tree page, like the
  tools, takes them from the versions and from the folder list. The route's `tree` view instead nests the items with
  names and dates the app reads for itself.
- The folder list gives the project's folders sorted by name, each with its id, name, description and project id.

**Reading the tree runs the app's tidy-up.** Before it answers, the tree route checks the project's items and repairs
them: items for versions that no longer exist in Jira are removed, an item whose parent is gone moves to the top, a
loop of parents is broken, and siblings' positions are renumbered. The tree page and the version pickers call the same
route with `view=list` each time they open, so the same tidy-up runs whenever anyone opens them. `javap -c` on the
route and the checker behind it shows that the tidy-up doesn't depend on who asks: it looks each version up in Jira's
version manager rather than checking the caller's permissions, and changes only the app's own items. The tools call
the route as the page does, with the project's id in place of its key. The folder list and the probe save nothing.

The tools give each version with its name, Jira id, description, start and release dates and whether it is released
or archived, as Jira's version API gives them to the caller, with the project's id when it belongs to another project;
each folder with its name, id and description; and each item's children in the app's order. Names are cut to 255
characters and descriptions to 1,000, with mail addresses replaced, and rows that don't have the shape the app writes
are left out. With a version id, the tree tool gives just the branch under that version and the path above it.

Left out: the items' own ids and positions, which the order gives; the app's settings, licence and usage data; the JQL
functions, which Jira's issue search runs; and the number of issues in each version.

The app shows a project's tree and folders to anyone who may browse the project or is a Jira administrator. The tools
check for themselves:
- A project is read only when Jira gives the caller Browse projects in it; any other is answered as not found, before
  the app is asked.
- Every version in the tree is read from Jira's version API as the caller, which answers 404 for a version of a project
  they may not browse and for one that is gone. Such a version is counted in `versionsHidden`, a folder item whose
  folder isn't among the project's in `foldersNotFound`, and everything under either in `itemsUnderHidden`; nothing of
  them is given, and nothing under them is asked about. The app's add and import routes only put the project's own
  versions in its tree, so this matters most for versions that are gone.
- At most 200 versions are read for one tree, level by level from the top; the rest are counted in
  `versionsNotChecked`, with what is under them, and a branch can be read instead.
- A branch is given only when its version and everything above it can be shown; otherwise the caller is told that the
  version isn't in the tree or that it is under something that can't be shown to them.
- Items whose parents only lead to each other in a loop are never reached, and are left out.

The project key and version id are checked against strict patterns before any request; only the project's numeric id
goes into the app's paths, with `view=list` as the only query, and the app's queries bind the project id and use a
fixed order. The app's error answers are never passed on: the tools say what a 404, a 401, a 403 and its other
failures mean.

**How they were checked.** Unit tests cover:
- the probe answered, and a 404 as missing;
- a tree with versions nested under versions and folders in the app's order, each version as Jira gives it, another
  project's version with its project id, a version Jira doesn't show and one that is gone counted with what is under
  them and nothing below them asked about, another project's folder counted, an item whose parent is gone put at the
  top, items in a loop left out, and mail addresses replaced;
- a branch at the top and in a folder with the path above it, and no branch for a version Jira doesn't show, one not in
  the tree, or one under a version Jira doesn't show;
- at most 200 versions read, and the rest counted;
- the project's folders, leaving out another project's;
- a project the caller may not browse answered as not found without asking the app, and a project key or version id
  of the wrong shape refused before any request;
- a 500, a 401 and a 404 explained without the app's message;
- only GET requests sent.

Detection is tested with every Jira app installed, with only some of them, and with `JIRA_APPS`.

**Not covered yet:** the version properties the Marketplace listing describes, which no class of version 2.5.4 has;
the number of issues in each version; the JQL functions; the app's settings; and every write: adding, moving and
removing items, importing a tree, and creating and changing folders and versions.

## Timesheet Tracking

Timesheet Tracking for Jira by TouchDown Apps, Marketplace key `com.tda.timesheet.report`. Added in 0.48.0. It was the fifth app chosen from the Marketplace's most popular Data Center apps; see the
[roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Timesheet Tracking **9.3.8-jira-11** for Data Center (released 2026-09-17) |
| REST API used | `/rest/reportrest/1.0`, the API the app's own pages use. It isn't published |
| Tools | 3, all read-only, in the toolset `timesheettracking_work` |
| Detection | `GET /rest/reportrest/1.0/reportrestglobal/get-jira-settings` at startup, which reads Jira's time tracking settings for any signed-in user, unless `JIRA_APPS` names the apps to offer |
| Status | Beta: not yet run against a live Timesheet Tracking instance |

**How the tools were built.** The plugin declares three REST modules over one package; `javap` on the
`/rest/reportrest/1.0` resources gave 53 routes. The app's reports are drawn in the browser from Jira's worklogs,
which the Jira server already reads, so these tools cover what only the app holds: work plans, the time people plan
on issues, and timers.

| Tool | Request |
|---|---|
| `timesheettracking_getWorkPlans` | `POST /workplan/get-workplans` with `userKey`, `startedDate`, `endDate` and `jql` |
| `timesheettracking_getIssueWorkPlans` | `GET /workplan/get-issue-workplans?issueKey` |
| `timesheettracking_getTimers` | `GET /timer`, or `POST /timer/get-issue-timers` with `issueKey` for one issue |

`javap -c` on `WorkplanService` and `TimerService` shows what each answers:
- The work plan query takes its dates as `dd/MM/yyyy` and includes the whole last day. It lists only plans not yet
  completed, for the person's user key, and keeps those on issues the caller may manage. It calls `jql.isEmpty()`
  without a null check, so the tool always sends `jql`, empty when none is given. `timePlanned` is in seconds (the
  app's `reverseTimeFormatter` converts to seconds); the tools add hours and a total.
- `GET /timer` lists running timers: everyone's for Jira administrators, and the caller's own otherwise.
- The answers are the app's own objects, which Jackson writes field by field (`@JsonAutoDetect(fieldVisibility = ANY)`).

**Reading only reads.** The services' reads only fill in the objects they answer with. Some of the app's `GET`
routes delete: `saved-report/delete-report`, `timer/delete`, `timer/delete-all-timers`, `timer/delete-my-timers` and
`workplan/delete`. No tool calls them, and a test checks the timer tool stays on its reading routes.

**How they were checked.** Unit tests check each tool's request, the date format, the empty JQL, looking up the
caller's own user key, hours and totals, completed plans, stopped timers, the 403 message, and that dates in another
format are refused before any call. Detection is tested with all nine Jira apps installed, with only some of them, and
with `JIRA_APPS`.

**Not covered yet:** saved reports; creating, changing and deleting work plans; starting and stopping timers.

## Gliffy

Gliffy Diagrams for Confluence, Marketplace key `com.gliffy.integration.confluence`. Added in 0.48.0. It was the fourth app chosen from the Marketplace's most popular Data Center apps, and the first for
Confluence; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Gliffy **13.5.0** for Data Center (Marketplace build 9003001007931, released 2026-11-19) |
| Confluence | 10.0 to 10.2, as this build's Marketplace listing gives |
| REST API used | `/rest/gliffy/1.0`, the API Gliffy's own editor uses. Gliffy doesn't publish it, nor its file format |
| Tools | 4, all read-only, in the toolset `gliffy_diagrams` |
| Detection | `GET /rest/gliffy/1.0/transform/config` at startup, which lists Gliffy's file converters to any signed-in user, unless `CONFLUENCE_APPS` names the apps to offer |
| Status | Beta: not yet run against a live Gliffy instance |

**How the tools were built.** The plugin declares one REST module, `gliffy` version 1.0. `javap` on its Jakarta
resources gave 85 routes. These tools use three of them, and Confluence's own API for pages and attachments:

| Tool | Request |
|---|---|
| `gliffy_searchDiagrams` | `GET /diagrams?query&spaceKey&filterByUser&sort&order&results&index`. Gliffy sorts only when it is given both `sort` and `order`, so the tool sends both. `filterByUser` keeps the diagrams the user created |
| `gliffy_listPageDiagrams` | `GET /rest/api/content/{id}?expand=body.storage`, then the page's `gliffy` macros |
| `gliffy_getDiagram` | `GET /diagrams/{attachmentId}?version`, after `GET /rest/api/content/{id}/child/attachment?filename` when given a page and a name |
| `gliffy_getDiagramHistory` | `GET /diagrams/{attachmentId}/history?results&index` |

**Reading a diagram.** `GET /diagrams/{id}` answers with the diagram's details and its document as `gon`, Gliffy's
JSON format (`application/gliffy+json`). Its `/content` route answers with a stored HTML export instead, so the tool
doesn't use it. Gliffy documents neither, so the format comes from the Jackson annotations on Gliffy's own model in
its bundled `gliffy-transform` 2.38.3 (`com.gliffy.transform.gon.document.v1`):
- `stage.objects` holds the diagram's objects, each with `children`.
- An object's `graphic` names its `type` (`Shape`, `Line`, `Text`, `Svg`, `Image` and others) and holds the details
  under a key of that name.
- A `Text` child labels its shape or line, with the text as HTML in `Text.html`. In a group, text stands on its own.
- A line's ends are `constraints.startConstraint.StartPositionConstraint.nodeId` and
  `constraints.endConstraint.EndPositionConstraint.nodeId`.

The tool returns the shapes, each with its label, its type from the last part of its `uid` (such as `decision`) and
the group it is in, and the connections between them by label, up to 300 of each. `format: "json"` returns Gliffy's
document as it is.

**A page's diagrams.** Gliffy's own route for them, `GET /page/{pageId}/diagrams`, needs edit permission on the page
and lists draw.io files too, since the editor uses it to import. So the tool reads the page's `gliffy` macros, as the
draw.io tool does: `name` is the diagram's attachment name, on this page unless `pageid`, or `space` and `page` (a
title), name another, and `pagePin` or `version` pins a version. The parameter names come from the macro's definition
and `GliffyMacroBean`. The scanner that reads macros is now shared by the draw.io and Gliffy tools.

**Reading only reads.** `javap -c` on the handlers and on `ConfluenceDiagramManager` found no call that saves or changes
anything. Each checks that the user may view the attachment. Reading a diagram in Gliffy's older format converts it to
JSON and keeps the result in Gliffy's in-memory cache, without saving anything to Confluence.

**How they were checked.** Unit tests check each tool's requests, the diagram summary (labels from HTML, groups, free
text, connections and a loose end), the cap at 300, the page macros (pinned versions and diagrams from other pages),
finding a diagram by page and name, the history, and the 404 message. Detection is tested with draw.io and Gliffy
installed, with one of them, and with `CONFLUENCE_APPS`.

**Not covered yet:** creating and editing diagrams, which need an image Gliffy renders in the browser; drafts;
comments on a diagram.

## Comala Document Management

Comala Document Management, by Appfire, Marketplace key `com.comalatech.workflow`. Teams put Confluence pages through
review and approval workflows with it: a page moves through states such as Draft, In Review and Approved, approvers
approve or reject it, tasks are assigned on it, readers are asked to confirm they read the approved version, and
Comala records every action. Added on 2026-12-08; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Comala Document Management **10.2.0** for Data Center (Marketplace build 4005252, released 2026-12-07) |
| Confluence | 10.0.1 to 10.2.23, as this build's Marketplace listing gives |
| REST API used | `/rest/cw/1` and `/rest/cw/2`. Appfire documents the status route, the document activity routes and the CQL fields; the document report, read confirmation and space workflow routes are the ones Comala's own pages call |
| Tools | 5, all read-only, in the toolset `comala_workflows` |
| Detection | `GET /rest/cw/1/cql/hasWorkflow` at startup, the CQL helper behind `awphasworkflow`, which lists its one value to any signed-in user and changes nothing, unless `CONFLUENCE_APPS` names the apps to offer (`comala` for this one) |
| Status | Beta, read-only: not yet run against a live Comala instance |

**How the tools were built.** The plugin declares three REST modules: `adhocworkflows` version 1, and `cw` versions 1
and 2. `javap` on the Jakarta resources in `com.comalatech.confluence.workflow.rest.resources`,
`...workflow.cql`, `...workflow.restv2.resources`, `...readack.resources` and `...documentActivity.rest.resources`
gave the routes, and on their model classes the fields. No servlet filter stands in front of `/rest/cw`, and each
resource acts as the signed-in Confluence user, so a personal access token works. Appfire's REST API pages for Data
Center agree with them on the status route (from Comala 7.5.0), the document activity routes with their filters and
permissions, and the CQL fields. The tools use:

| Tool | Request |
|---|---|
| `comala_searchDocuments` | `GET /rest/cw/2/report/search` with `cql`, `start` and `limit`. The CQL is built from the space and Comala's own fields `state`, `workflowname` and `approvalassignee`, with `awphasworkflow = "true"` when none of those three narrows it; any CQL given is ANDed on, with its `ORDER BY` kept last |
| `comala_getDocumentStatus` | `GET /rest/cw/1/content/{pageId}/status?expand=state,states,approvals,actions,tasks` |
| `comala_getDocumentActivity` | `POST /rest/cw/2/documentactivity/pages` with `filters.scope.pageIds`, or `.../spaces` with `filters.scope.spaceKeys`, and `fromDate`, `toDate`, `stateNames`, `sorting`, `offset` and `limit` |
| `comala_getReadConfirmations` | `GET /rest/cw/2/readack/{pageId}?expand=true` |
| `comala_getSpaceWorkflows` | `GET /rest/cw/2/space/{spaceKey}` |

The answers:
- **The document report** (`DocumentReport`) holds a page of `WorkflowsReportData` rows from Confluence's CQL search,
  so it finds only pages the reader may see, with `totalSize`. Each row has the page, its workflow and state, when the
  state began and who moved the page there, whether the state is final, its due date, its pending, approved and
  rejected approvals and pending approvers, the last approved version and when, its tasks, and its read confirmation
  counts. Comala writes the final flag as the string `"true"` or `"false"`; the tools make it a boolean.
- **A page's status** (`ContentWorkflowResponse`) holds the workflow's name, the current state with its description,
  due date and transitions, the published state, each approval with its minimum and every approver's vote and comment,
  the tasks with their assignees and due dates, and the actions the reader may take now. The page's parameters come
  with the action that edits them. With `states` it also lists the workflow's states and where each goes on approval,
  rejection and Comala's other events. A page without a workflow answers 204, which the tool reports as no workflow.
- **Document activity** (`DocumentActivityResult`) lists actions newest first unless asked otherwise, each with its
  time, type and subtype (such as `approval` and `approved`), who did it, the page and version, and details with the
  people they name, and says whether there are more. Comala defaults to 100 entries; the tools ask for the server's
  page size. A page's activity needs permission to see its workflow, and a space's needs space administrator
  permission; Comala answers 400 naming the pages or spaces the reader lacks it for.
- **Read confirmations** (`ReadAckPageStatus`) hold the page's status (pending, acknowledged or overdue), the reader's
  own, the due date, how many have and haven't confirmed, and with `expand=true` each reader with their status, when
  they confirmed and the version they read. A page that asks no one answers 204. The tool lists up to 500 readers and
  counts the rest.
- **A space's workflows** (`RestWorkflow`) each have their key, name, description, whether they are active, the labels
  that start them, their parameters, and their states, each with its due date, transitions, approvals with their
  minimum, users and groups, tasks, and whether it asks for read confirmations. The route needs space administrator
  permission.

Dates are epoch milliseconds, which the tools give as ISO times. People come as a username beside a display name,
which the tools join. Avatars, colours, translations, links and the page banner's own flags are left out.

**What reading changes.** `javap -c` on the routes the tools call and the services behind them found two writes. The
read confirmation route sets up a page's read confirmations the first time it is read, when the page's workflow asks
for them on their own and none were set up yet: Comala saves the list of readers and tells them. The page itself calls
the same route whenever someone opens it, so the tool does no more than a visit would. The report route saves a report
macro's view options when given the macro's `pageId` and `macroId`, which the tool never sends. The status, activity
and space workflow routes only read.

**How they were checked.** Unit tests cover:
- the CQL a search builds, with values quoted, the default `awphasworkflow`, and extra CQL with its `ORDER BY`;
- a search's request and rows, with the final flag as a boolean and no colours, links or icons;
- a page's status with each approver's vote, tasks, parameters, the actions on offer and the workflow's states, and a
  page without a workflow;
- a page's and a space's activity with the filters, order and paging Comala takes, and a request with neither;
- read confirmations with each reader, and a page that asks no one;
- a space's workflows with their states, approvals and transitions;
- the messages for a 404 and a 403.

Detection is tested with draw.io, Gliffy and Comala installed, with only some of them, and with `CONFLUENCE_APPS`.

**Not covered yet:** the read confirmation report for a space, the workflow and state names the CQL helpers suggest,
e-signatures, and approving, rejecting, assigning, changing state, setting parameters and confirming a read, which
write.

## ScriptRunner for Confluence

ScriptRunner for Confluence, by Adaptavist, Marketplace key `com.onresolve.confluence.groovy.groovyrunner`.
Administrators automate Confluence with it: Groovy scripts in its script editor, built-in scripts for bulk work such as
copying a space or deleting old attachment versions, event listeners, scheduled jobs, custom REST endpoints, UI
fragments, script macros and CQL functions. Added on 2026-12-09; see the [roadmap](#roadmap) for why. The tools share
their shaping and their input checks with [ScriptRunner for Jira](#scriptrunner)'s, since the two apps are built on
the same core.

| | |
|---|---|
| Built from | ScriptRunner for Confluence **10.22.0** for Data Center (Marketplace build 400300108910, released 2026-12-03) |
| Confluence | 10.0.2 to 10.2.23, as this build's Marketplace listing gives |
| REST API used | `/rest/scriptrunner/latest`, the core shared with ScriptRunner for Jira, and `/rest/scriptrunner-confluence/latest`, Confluence's own features. These are the routes ScriptRunner's own admin pages call; Adaptavist documents only the custom endpoints under `/rest/scriptrunner/latest/custom/` |
| Tools | 10, all read-only, in the toolsets `scriptrunner_script_editor`, `scriptrunner_builtin_scripts` and `scriptrunner_features` |
| Detection | `GET /rest/scriptrunner-confluence/latest/cql-suggestions/functions` at startup, the list of ScriptRunner's CQL function names that the search box suggests to any signed-in user, which changes nothing, unless `CONFLUENCE_APPS` names the apps to offer (`scriptrunner` for this one) |
| Status | Beta, read-only: not yet run against a live ScriptRunner for Confluence instance |

**How the tools were built.** The plugin declares a "Common" REST module at `scriptrunner`, with the packages
`runner.rest.common`, `user.properties.rest` and `features.rest`, and a Confluence module at
`scriptrunner-confluence`, with `runner.rest.confluence` and its subpackages. `javap` on the Jakarta resources in those
packages gave the routes, their parameters and the resource filters ScriptRunner puts on each. The only servlet filters
in front of `/rest/scriptrunner*` check ScriptRunner's licence and record timings, so a personal access token works.
The tools use:

| Tool | Request |
|---|---|
| `scriptrunner_listScriptFiles` | `GET /rest/scriptrunner/latest/idea/scriptroots` with `showDirectories` and `groovyFilesOnly` |
| `scriptrunner_getScriptFile` | `GET /rest/scriptrunner/latest/idea/file` with `rootPath` and `filePath`; the file comes base64-encoded and the tool decodes it |
| `scriptrunner_listBuiltInScripts` | `GET /rest/scriptrunner/latest/canned/available`, or with `forSpaceAdmins` `GET /rest/scriptrunner-confluence/latest/space_administrator/canned/available` |
| `scriptrunner_getBuiltInScriptParams` | `POST /rest/scriptrunner/latest/canned/{className}/params` with the values chosen so far; ScriptRunner builds the form and runs nothing |
| `scriptrunner_getListeners` | `GET /rest/scriptrunner-confluence/latest/listeners`, or `.../listeners/{id}` |
| `scriptrunner_getScheduledJobs` | `GET /rest/scriptrunner/latest/scheduled-jobs`, or `.../scheduled-jobs/{id}` |
| `scriptrunner_getRestEndpoints` | `GET /rest/scriptrunner/latest/custom/customadmin`, or `.../customadmin/{id}` |
| `scriptrunner_getFragments` | `GET /rest/scriptrunner/latest/fragments`, or `.../fragments/{id}` |
| `scriptrunner_getScriptMacros` | `GET /rest/scriptrunner-confluence/latest/macros`, the configured script macros and ScriptRunner's built-in ones |
| `scriptrunner_getCqlFunctions` | `GET /rest/scriptrunner-confluence/latest/cql-functions` |

Links, expand hints and icons are left out of the answers. An id ScriptRunner doesn't know comes back empty, and the
tool says so and how to list the ids. A built-in script's class name and a script root must look like a Java class
name and a path before anything is sent.

**Who may use them.** ScriptRunner filters these routes itself: to Confluence administrators, or to the users its own
script edit settings allow. The space administrators' list of built-in scripts needs space administrator permission. A
user ScriptRunner doesn't allow gets a 403, and the tool says who ScriptRunner lets in. As with ScriptRunner for Jira,
the read tools aren't hidden from anyone, since ScriptRunner's own settings decide.

**How they were checked.** Unit tests cover:
- the script roots request and its shaping, with directories marked, and a file decoded;
- the built-in scripts with a search, the space administrators' list, and the parameters request with its values;
- a class name that isn't one, refused before anything is sent;
- listeners, script macros and CQL functions on the Confluence API, and scheduled jobs, REST endpoints and fragments
  on the core, with links left out;
- an id ScriptRunner doesn't know;
- the messages for a 404 and a 403.

Detection is tested with draw.io, Gliffy, Comala and ScriptRunner installed, with only some of them, and with
`CONFLUENCE_APPS`. ScriptRunner for Jira's tests run on the shared code too.

**Not covered yet:** running a script in the console, running, previewing or validating a built-in script, saving
script files, adding or deleting script macros and CQL functions, ScriptRunner's resources (database and other
connections, whose settings can hold passwords), the exception history, and the space administrators' run of a
built-in script. Running or saving anything will be destructive and off until its own setting turns it on, as in
ScriptRunner for Jira.

## Questions for Confluence

Questions for Confluence, by Atlassian, Marketplace key `com.atlassian.confluence.plugins.confluence-questions`. It
adds a questions and answers site to Confluence: people ask questions, file them under topics, answer them, comment,
vote, and accept the answer that solved it, and the people whose answers are voted up gain reputation. Added on
2026-12-09; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Questions for Confluence **9.0.0** for Data Center (Marketplace build 1099000099, released 2026-10-09) |
| Confluence | 11.0.0 to 11.0.1, as this build's Marketplace listing gives |
| REST API used | `/rest/questions/1.0`, the API Questions' own pages call |
| Tools | 7, all read-only, in the toolset `questions_qa` |
| Detection | `GET /rest/questions/1.0/info/version` at startup, the app's version, which changes nothing, unless `CONFLUENCE_APPS` names the apps to offer (`questions` for this one) |
| Status | Beta, read-only: not yet run against a live Questions for Confluence instance |

**How the tools were built.** `javap` on the plugin's Jakarta REST resources gave the routes, their parameters, the
beans they answer and the filters on each. No servlet filter stands in front of `/rest/questions`. Questions' own
request filters ask for a valid Questions licence and the signed-in user's permission to use Questions, so a personal
access token works. Questions, answers and comments are Confluence content in a space, so reading one also needs
permission to see its space; votes, accepted answers and bounties are kept in Questions' own tables. The tools use:

| Tool | Request |
|---|---|
| `questions_listQuestions` | `GET /rest/questions/1.0/questions` with `filter` (`recent`, `popular`, `unanswered`, `my`, `watched` or `answered_by`), `spaceKey`, `topicId`, `username`, `limit` and `start` |
| `questions_searchQuestions` | `GET /rest/questions/1.0/search?type=question` with `query`, `spaceKey`, `highlightMatches=false`, `limit` and `start` |
| `questions_getQuestion` | `GET /rest/questions/1.0/questions/{questionId}`, the question with its comments and every answer |
| `questions_getAnswers` | `GET /rest/questions/1.0/questions/{questionId}/answers`, or `GET /rest/questions/1.0/answers?username=` for one person's answers, with `limit` and `start` |
| `questions_getTopics` | `GET /rest/questions/1.0/topic` with `isFeatured`, `loadQuestionsCount` and `loadLatestQuestionTitle`, or `GET /rest/questions/1.0/topic/search?name=` for one topic by name |
| `questions_getTopic` | `GET /rest/questions/1.0/topic/{topicId}/stats` |
| `questions_getExperts` | `GET /rest/questions/1.0/experts/period/{alltime or weeks}?limit=`, or `GET /rest/questions/1.0/experts?topicId=` for one topic |

The answers:
- **Questions** come with their title, space, who asked and when, how many answers, the accepted answer's id, up and
  down votes, topics, and whether the question is in the trash. Read in full, a question adds its text, its comments
  and every answer.
- **Answers** come with who answered and when, whether and when the answer was accepted, its votes, its text and its
  comments. One person's answers also name the question each answers.
- **Topics** come with their description, whether an administrator featured them, how many questions they have and
  the latest one's title. A topic's statistics add its answer count and who watches it, up to 50 watchers.
- **Experts** come ranked by reputation. Over a period, the leader also comes with their answer and accepted answer
  counts, the topics they answer most and the latest questions they asked and answered.

Text comes as plain text, cut to a few thousand characters. People are given as their display name and username;
their email address, phone number, position, department, location and avatar are left out, as are Questions'
"friendly" dates and the ids it repeats as strings. Questions answers a page without a total, so a full page says more
may follow.

**How they were checked.** Unit tests cover:
- each tool's request, with its filters, paging and defaults;
- the shaping of questions, answers, comments, topics, topic statistics and experts, with email addresses and phone
  numbers left out;
- a user's answers with their questions, and `questions_getAnswers` refusing both or neither of a question and a user;
- the messages for a 404 and a 403.

Detection is tested with draw.io, Gliffy, Comala, ScriptRunner and Questions installed, with only some of them, and
with `CONFLUENCE_APPS`.

**Not covered yet:** asking, answering and commenting, voting, accepting an answer, watching questions and topics,
managing topics and experts, bounties, and Questions' administration, which write or need an administrator.

## Scroll Content Manager

Scroll Content Manager for Confluence, by K15t, formerly Scroll Documents, Marketplace key
`k15t-scroll-document-versions-for-confluence`. It turns a page tree into a document that is kept in versions, variants
and languages, each a page tree of its own; it can put a document's pages through a workflow, Draft, Under review and
Approved, with approvers; and it asks people to confirm they read a version of a document. It keeps documents, read
requests and read confirmations as Confluence content of its own types, with their versions, variants, languages,
owners and workflow in content properties, and each page's workflow state in a content property on the page. Added on
2026-12-12; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Scroll Content Manager **4.9.3** for Data Center (Marketplace build 20090002771, released 2026-11-26) |
| Confluence | 9.2.0 to 11.0.1, as this build's Marketplace listing gives |
| REST API used | `/plugins/servlet/scroll-documents/api`, the API the app's own pages call, which a plugin servlet serves outside `/rest`, and Confluence's own content API for a page's workflow state. K15t doesn't publish a REST API for Scroll Content Manager |
| Tools | 4, all read-only, in the toolset `scrollcontent_documents` |
| Detection | `GET /plugins/servlet/scroll-documents/api/settings/app-version` at startup, the app's version, which anyone may read and which changes nothing, unless `CONFLUENCE_APPS` names the apps to offer (`scrollcontent` for this one) |
| Status | Beta, read-only: not yet run against a live Scroll Content Manager instance |

**How the tools were built.** `javap` on the Jakarta REST resources in the plugin and its bundled
`scroll-documents-common` library gave the routes, their parameters and the beans they answer, and the plugin's
descriptor gave the servlet, its path and its filters. The servlet is a Jersey container with no filter that signs
anyone in; the plugin's one servlet filter only picks a variant on `viewpage.action`. Each resource acts as the
signed-in Confluence user, so a personal access token works. Listing a space's documents or read requests checks that
the user may see the space, and a read request's confirmations that they may see the request. Only the app's `GET`
routes are called: the others take a `type` in a `POST` body to create, move, copy, translate, publish or delete
documents and versions, and to send read requests. The tools use:

| Tool | Request |
|---|---|
| `scrollcontent_getDocuments` | `GET /plugins/servlet/scroll-documents/api/v2/documents` with `spaceKey`, `start` and `limit` |
| `scrollcontent_getPageStatus` | `GET /rest/api/content/{pageId}` with `expand=space,version,metadata.properties.K15tWorkflowInfo,metadata.properties.K15tDocsPage` |
| `scrollcontent_getReadRequests` | `GET /plugins/servlet/scroll-documents/api/readrequests` with `spaceKey`, `start` and `limit` |
| `scrollcontent_getReadConfirmations` | `GET /plugins/servlet/scroll-documents/api/readrequests/{readRequestId}/confirmations` with `start` and `limit` |

The answers:
- **Documents** (`JsonDocument`) come with their title, summary, labels, who created them and when, owners, workflow
  and approvers, and their versions, variants, languages and attributes. Each version names the versions it was based
  on and saved from, and its roles, such as the working version; each language its code and whether it is the
  original. The app ships two workflows, `simpleId` (Draft, Approved) and `approvalId` (Draft, Under review,
  Approved), which the tools name.
- **A page's status** comes from two content properties on the page: `K15tWorkflowInfo`, with the state's id and
  name and the approvers' user keys, and `K15tDocsPage`, with the Scroll page id that stays the same across a
  document's versions. A state stored without a name is named from the shipped workflows' states.
- **Read requests** (`JsonReadRequest`) come with their title, the document instance they ask about, who sent them and
  when, the message, the deadline, when they closed, the people and groups asked, and a first page of confirmations.
  When that page holds every confirmation, the tools also list the people asked who haven't confirmed yet; members of
  the groups asked aren't listed. The app marks what the reader may do with each request, and one they may not read
  is left out and counted.
- **Confirmations** (`JsonReadConfirmation`) come with who confirmed, when, and their message.

The app names people by their Confluence user key. The tools look each key up once with `GET /rest/api/user?key=`, at
most 50 a call, and give the display name and username; a key Confluence doesn't know stays as it is, and email
addresses are never read. Avatars, image and space URLs, the bean versions the app saves with, and what the reader may
do are left out. Each list says where the next page starts when the app says more follow.

**How they were checked.** Unit tests cover:
- each tool's request, with its paging and defaults;
- the shaping of documents with their versions, variants, languages, attributes, owners and workflow, with avatars and
  URLs left out;
- a page's workflow state from its properties, from a stored name or a shipped state id, and a page with none;
- read requests with who hasn't confirmed, worked out only when every confirmation came back, a request the reader
  may not read left out, and confirmations by a user Confluence doesn't know;
- the messages for a 404 and a 403.

Detection is tested with draw.io, Gliffy, Comala, ScriptRunner, Questions and Scroll Content Manager installed, with
only some of them, and with `CONFLUENCE_APPS`.

**Not covered yet:** the page trees of each version, variant and language, which the app keeps as Confluence content
of its own type and its pages read through Confluence's content API; a page's workflow history; translation status;
health checks; and the app's writes: creating, copying, moving, translating, publishing and deleting documents and
versions, setting workflow states, and sending read requests and reminders.

## Viewtracker

Viewtracker - Analytics for Confluence, by bitvoodoo, Marketplace key `ch.bitvoodoo.confluence.plugins.viewtracker`. It
records each view of a page, blog post and attachment, with when it happened and the time spent reading, and reports on
pages, spaces and the whole instance: views, unique viewers, edits, contributors, comments, likes and watches, and how a
space grows. It keeps the views, view times, searches and its reports' figures in tables of its own. Added on
2026-12-14; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Viewtracker **11.2.0** for Data Center (Marketplace build 500402470, released 2026-10-02) |
| Confluence | 10.0.1 to 10.2.23, as this build's Marketplace listing gives |
| REST API used | `/rest/viewtracker/1.0`, the API the app's own reports call, which bitvoodoo documents in the Swagger file the app ships and serves at `/rest/viewtracker/1.0/swagger/ui`, and Confluence's own content API to check that the reader may see a page and to read page titles |
| Tools | 4, all read-only, in the toolset `viewtracker_analytics` |
| Detection | `GET /rest/viewtracker/1.0/swagger/json` at startup, the app's REST documentation, which any signed-in user may read and which changes nothing, unless `CONFLUENCE_APPS` names the apps to offer (`viewtracker` for this one) |
| Status | Beta, read-only: not yet run against a live Viewtracker instance |

**How the tools were built.** `javap` on the Jakarta REST resources in the plugin gave the routes, their parameters, the
permission each checks and the beans they answer, and the plugin's descriptor gave the REST module and its filters. The
routes and beans match the Swagger 2.0 file bitvoodoo ships in the app, for version 11.2.0. No filter signs anyone in:
each resource acts as the signed-in Confluence user, so a personal access token works. A page's reports check that the
user may see the page, and its average view time also needs a valid licence. A space's status report checks
Viewtracker's space report permission, which the groups its administrators chose for space reports and the space's
analytics administrators have; an unknown space is 404. Before asking Viewtracker about a page, the tools read it
through Confluence's content API as the reader, so a page they may not see is refused first; the busiest pages' titles
are read the same way. Only `GET` routes that change nothing are called. The tools use:

| Tool | Request |
|---|---|
| `viewtracker_getPageAnalytics` | `GET /rest/api/content/{pageId}` with `expand=space`, then `GET /rest/viewtracker/1.0/report/contents/{pageId}/` `visits/total`, `unique-users/total`, `edits/total`, `contributors/total`, `comments/total`, `content-likes` and `watches/total`, and `GET /rest/viewtracker/1.0/report/view-time/contents/{pageId}/average`, each with `startDate` and `endDate` |
| `viewtracker_getSpaceStatus` | `GET /rest/viewtracker/1.0/report/space-status/{spaceKey}/totals/current-status`, and `.../totals/activity` with `startDate` and `endDate` |
| `viewtracker_getSpaceTopPages` | `GET /rest/viewtracker/1.0/report/space-status/{spaceKey}/top-contents-based-on` with `metric`, `startDate` and `endDate`, then `GET /rest/api/content/{pageId}` for each page |
| `viewtracker_getSpaceTimeline` | `GET /rest/viewtracker/1.0/report/space-status/{spaceKey}/timeline` with `metrics`, `timespan`, `startDate` and `endDate` |

The answers:
- **A page's counts** come as `TotalVisitResponseViewDto`, a `total` with the first view's date in epoch milliseconds,
  or `CountViewDto`, a `count`. Each is read on its own: one Viewtracker refuses or can't give, such as the average view
  time when time tracking is off, is listed as unavailable with the reason, and the tool fails only when none answers.
  The average view time is in seconds, which Viewtracker works out from the milliseconds it records.
- **A space's status** (`ResponseModel`, with a `result` map) gives its pages and blog posts, attachments and attachment
  storage in bytes now, and for the period its user accounts and active user accounts, its pages and blog posts and the
  active ones, and its attachments.
- **Busiest pages** (`TopContentBasedOnDto`) are a page id and a figure, at most ten. A page the reader may not see, or
  that is gone, is left out and counted.
- **Timeline points** (`TimelinePointDto`) have a date, as Viewtracker formats it or else in epoch milliseconds, and an
  amount.

Viewtracker answers `success: false` with an error on some failures, which the tools pass on. Dates are `yyyy-MM-dd`;
left out, Viewtracker reports on the last 90 days up to today. Who viewed what is personal data: Viewtracker can list a
page's visitors and a space's most active people where its privacy settings allow, but the tools give counts only and
call none of its people lists.

**How they were checked.** Unit tests cover:
- each tool's requests, with the period and its defaults;
- the check through Confluence before Viewtracker is asked about a page, and a page the reader may not see;
- counts Viewtracker refuses or fails to give, listed as unavailable, and a page for which it gives none;
- busiest pages with their titles, and those the reader may not see left out and counted;
- the messages for a 404 and a 403, and dates that aren't `yyyy-MM-dd`.

Detection is tested with draw.io, Gliffy, Comala, ScriptRunner, Questions, Scroll Content Manager and Viewtracker
installed, with only some of them, and with `CONFLUENCE_APPS`.

**Not covered yet:** who viewed a page, and a space's visitors, contributors and most engaged people, where
Viewtracker's privacy settings show them; instance reports, which need Viewtracker's global report permission;
attachment, search and URL analytics; view time sessions; exports; and Viewtracker's tracking, privacy and exclusion
settings, which its administrators change.

## Elements Spreadsheet

Elements Spreadsheet - tables for Data & Project Management, by Elements, Marketplace key `com.valiantys.spreadsheets`.
It adds a `spreadsheets` macro that shows a spreadsheet on a page or blog post, edited in Confluence with formulas,
lists, comments and mentions, and imported from or exported to Excel. It keeps each spreadsheet as a file attached to
the page its macro was added to, and the spreadsheets of page templates in a table of its own. Added on 2026-12-19; see
the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Elements Spreadsheet **5.0.9** for Data Center (Marketplace build 300601900, released 2026-11-18) |
| Confluence | 10.0.1 to 10.2.23, as this build's Marketplace listing gives |
| REST API used | `/rest/spreadsheets/internal/0`, the API the app's own editor and viewer call, which Elements doesn't document, and Confluence's own content, search and user APIs to find pages, read their macros, check that the reader may see a page and name the people a sheet mentions |
| Tools | 3, all read-only, in the toolset `elementsspreadsheet_sheets` |
| Detection | `GET /rest/spreadsheets/internal/0/license/valid` at startup, whether the app's licence is valid, which changes nothing, unless `CONFLUENCE_APPS` names the apps to offer (`elementsspreadsheet` for this one) |
| Status | Beta, read-only: not yet run against a live Elements Spreadsheet instance |

**How the tools were built.** `javap` on the Jakarta REST resources in the plugin gave the routes, their parameters and
the beans they answer, and the plugin's descriptor gave the REST module and the macro. The workbook route acts as the
signed-in Confluence user, so a personal access token works. It answers the spreadsheet kept in an attachment, found by
name or id among the attachments of the page the request names, to those who may view that page or blog post. So that
the tools never show more than Confluence shows the reader:
- a page is read first through Confluence's content API as the reader, so a page they may not see is refused before
  the app is asked;
- only the spreadsheets the page's own `spreadsheets` macros name are read, never a file the caller names;
- a macro copied from another page still keeps its file on that page; that page is read the same way, must be a
  current page or blog post, and is left unnamed when the reader may not see it;
- the app is told the page's type as Confluence gives it, and never asked for the spreadsheet of a page template or
  one not yet saved.

Only `GET` routes that change nothing are called. The tools use:

| Tool | Request |
|---|---|
| `elementsspreadsheet_findPages` | `GET /rest/api/search` with `cql=macro = "spreadsheets" AND type in (page, blogpost)`, the space and title when given, newest change first |
| `elementsspreadsheet_listPageSpreadsheets` | `GET /rest/api/content/{pageId}` with `expand=body.storage,space`, then `GET /rest/api/content/{id}` for each other page a spreadsheet is kept on |
| `elementsspreadsheet_getSpreadsheet` | the same for the spreadsheet asked for, then `GET /rest/spreadsheets/internal/0/workbook/{pageId}/{documentId}` with `containerType` and `isNew=false`, and `GET /rest/api/user` with `key` for each person the rows mention, at most 50 |

The macro names its file with `documentId`, and the page it is kept on with `containerId` and `containerType`; older
macros name the file with `storageId` and keep it on their own page. `tableDisplayMode=SELECTED-SHEETS` with
`visibleSheetsIds` shows only some sheets, and `displayMode=ICON` shows an icon that opens the spreadsheet. The answers:
- **The workbook** (`SpreadsheetContentModel`) holds whether the licence is valid, messages, and the spreadsheet
  (`SpreadsheetDataModel`): its title, sheets, lists, and `htmlContent`, each sheet's HTML table as the editor saved it.
- **The displayed view** is that table, read a cell at a time with the common tag scanner: formulas worked out and
  values formatted as of the last save, and hidden rows left out. A merged cell's other columns are empty. When the
  workbook holds no table for a sheet, its stored cells are given instead, and the tool says so.
- **Stored cells** (`Cell`) sit at a 0-based row and column, given as a reference such as `B3`. Rich text is a Slate
  document kept as JSON; numbers and booleans are kept as they are; a date is kept as `dd/MM/yyyy` and given as
  `yyyy-MM-dd`; a list cell names an option of one of the workbook's lists, or a cell of a range; an error is its code,
  such as `#DIV/0!`. A formula's result isn't stored, since the editor works it out in the browser, so a formula cell
  is given as `{formula}`. A cell's link is given beside its row.
- **People** are mentioned by user key. Each is named by the display name Confluence gives the reader, or
  `@someone`; keys, usernames, email addresses and avatars are never given. A sheet's comments are counted, not read.

**How they were checked.** Unit tests cover:
- the search's CQL, with a space and a title that need escaping;
- a page's macros: a spreadsheet kept on the page, an older one, one copied from a page the reader may see and from
  one they may not, one in a page template, and one that names no file;
- the checks through Confluence before the app is asked: a page the reader may not see, content that isn't a page, the
  page a copied spreadsheet is kept on, and the type sent to the app;
- both views, the sheet chosen by default, by name and by id, row paging, mentions, merged cells and nested tables;
- the messages for a 404 and a 403, a page without spreadsheets, and a workbook that comes without sheets.

Detection is tested with draw.io, Gliffy, Comala, ScriptRunner, Questions, Scroll Content Manager, Viewtracker and
Elements Spreadsheet installed, with only some of them, and with `CONFLUENCE_APPS`.

**Not covered yet:** spreadsheets in page templates and blueprints; comments' text; cell styles, number formats,
filters, headers and footers; Excel exports; and the app's writes: saving cells and sheets, and importing Excel files.

## Handy Macros for Confluence

Handy Macros for Confluence (Status, Dropdown & Formatting), by Stiltsoft, Marketplace key
`com.stiltsoft.confluence.handy.macros`. It adds a status to the top of a page or blog post, and macros: Handy Status,
whose value readers change on the page as they view it, Handy Tip, Handy Reminder, Handy Button, Handy Carousel,
Handy Timestamp and Handy Post Organizer. It keeps each page's status, each Handy Status macro's value and the history
of both in its own tables, with the status sets they choose from, kept for everyone, for a space or for one person.
Added on 2026-12-19; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Handy Macros for Confluence **6.0.3** for Data Center (Marketplace build 1004091, released 2026-12-10) |
| Confluence | 11.0.0 to 11.1.0, as this build's Marketplace listing gives |
| REST API used | `/rest/handy-macros/2.0`, the API the app's own macros and pages call, which Stiltsoft doesn't document, and Confluence's own content, search and space APIs to find pages, read their macros and check that the reader may see a page or space |
| Tools | 4, all read-only, in the toolset `handymacros_statuses` |
| Detection | `GET /rest/handy-macros/2.0/settings/license` at startup, whether the app's licence is valid, for anyone who may use Confluence, which changes nothing, unless `CONFLUENCE_APPS` names the apps to offer (`handymacros` for this one) |
| Status | Beta, read-only: not yet run against a live Handy Macros instance |

**How the tools were built.** `javap` on the Jakarta REST resources in the plugin gave the routes, their parameters and
the beans they answer, and the plugin's descriptor gave the REST module, the macros and the CQL fields. The routes act
as the signed-in Confluence user, so a personal access token works. A page's status, a Handy Status macro and their
history are answered to those who may view the page; status sets and their statuses to anyone who may use
Confluence. So that the tools never show more than Confluence shows the reader:
- a page is read first through Confluence's content API as the reader, so a page they may not see is refused before
  the app is asked;
- only the Handy Status macros the page's own storage format holds are read, by the id each macro gives and with the
  page's id, so an id the caller names that the page doesn't hold is refused;
- a space's status sets are listed only once Confluence's space API shows the reader the space, which the app doesn't
  check, and only sets kept for everyone, for the space named, or for the reader by the user key Confluence's
  current-user API gives are listed; any other set the app answers with is counted as `setsHidden`, not named;
- pages are found by Confluence's own search, as the reader, through the CQL fields the app adds.

Reading a page status's history can write once: when the app's tables hold no history for the page and the page's
properties hold history in the app's older format, the app copies it into its tables, as opening the history on the
page does. Otherwise only `GET` routes that change nothing are called. The tools use:

| Tool | Request |
|---|---|
| `handymacros_findPages` | `GET /rest/api/search` with `cql=type in (page, blogpost)`, `handy_page_status ~` the page status and `status ~` the Handy Status value when given, and the space, newest change first |
| `handymacros_getPageStatuses` | `GET /rest/api/content/{pageId}` with `expand=body.storage,space`, then `GET /rest/handy-macros/2.0/page/{pageId}/status`, `GET /rest/handy-macros/2.0/status-macro/{macroId}` with `contentId` for each Handy Status macro on the page, at most 50, and `GET /rest/handy-macros/2.0/status-macro/settings/statuses/{statusId}` for each fixed status it shows |
| `handymacros_getStatusHistory` | `GET /rest/api/content/{pageId}` with `expand=space`, then `GET /rest/handy-macros/2.0/page/{pageId}/status/history`; for a macro, `expand=body.storage,space` instead, then `GET /rest/handy-macros/2.0/status-macro/{macroId}/history` with `contentId` |
| `handymacros_listStatusSets` | `GET /rest/api/space/{spaceKey}` when a space is named, then `GET /rest/handy-macros/2.0/status-macro/settings/sets` with `spaceKey`, `GET /rest/api/user/current` when a set is kept for one person, and `GET /rest/handy-macros/2.0/status-macro/settings/sets/{id}/statuses` for each set, at most 50 |

The `status-handy` macro names the value the app keeps by its `id`; the hidden `handy-status-macro` shows a fixed
status, named by `statusId` and `statusSetId`. The page status is also kept in the page's `handy-macros_page-status`
property, which Confluence indexes for CQL as `handy_page_status`; the app adds the CQL field `status` for Handy Status
values. The answers:
- **A page's status** (`PageStatusRestEntity`) holds the status, its width and whether the app's licence is valid.
- **A Handy Status macro** (`StatusMacroRestEntity`) holds its status, the status set it chooses from, the text shown
  before it, whether it is outlined and labelled, and whether the licence is valid.
- **Statuses** (`StatusRestEntity`) have an id, a name and colours; the tools give the name.
- **History** (`PageStatusHistoryRestEntity` for a page, `StatusHistoryChangeRestEntity` for a macro) gives each
  change's old and new status, the person and the date as the app formats it.
- **Status sets** (`StatusSetRestEntity`) have an id, a name, an owner, a parent and how they are shown. The owner is
  `global`, `space:KEY` or `user:` with a user key; the app lists only the caller's own, so the tools say `yours`.
- **People** are named by user key, username, full name and avatar; the tools give the full name only.

**How they were checked.** Unit tests cover:
- the search's CQL, with a page status and a Handy Status value that needs escaping, and the refusal to search by
  neither;
- a page's statuses: its page status, macros read by the ids the page gives and with its id, fixed statuses read once,
  a macro the app doesn't find, and a macro id that isn't a number;
- the checks through Confluence before the app is asked: a page the reader may not see, content that isn't a page,
  a macro id the page doesn't hold, and a space the reader may not see;
- history for a page status and for a macro, with people named by display name and no user key or avatar;
- status sets with their statuses and owners, sets for another space or person left out and counted, and the message
  for a refusal from the app.

Detection is tested with draw.io, Gliffy, Comala, ScriptRunner, Questions, Scroll Content Manager, Viewtracker,
Elements Spreadsheet and Handy Macros installed, with only some of them, and with `CONFLUENCE_APPS`.

**Not covered yet:** Handy Reminder macros, whose recipients are people; the changes between page versions and the
page contributors the app keeps; the other Handy macros; the status sets of other people and of spaces the reader may
not see; and the app's writes: setting a page's status and a Handy Status value, and changing status sets.

## ConfiForms for Confluence

ConfiForms - Data Forms & Workflows for Confluence, by Vertuna, Marketplace key
`com.vertuna.confluence.plugins.confiforms`. It adds a `confiform` macro that defines a form on a page or blog post,
with a field definition macro for each field, and views that show, filter, edit and count a form's entries on that
page or another: tables, cards, lists, calendars and more, and rules that run when an entry is saved. It keeps each
form's entries in its own storage, for the page that defines the form. Added on 2026-12-22; see the
[roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | ConfiForms **3.25.17** for Data Center (Marketplace build 300251030, released 2026-12-18) |
| Confluence | 11.0.0 to 11.1.0, as this build's Marketplace listing gives |
| REST API used | `/rest/confiforms/1.0`, the app's REST API, and Confluence's own content, search and user APIs to find pages, read their macros, check that the reader may see a page and name people |
| Tools | 5, all read-only, in the toolset `confiforms_forms` |
| Detection | `GET /rest/confiforms/1.0/disabledFieldTypes` at startup, the field types an administrator turned off, for anyone, which changes nothing, unless `CONFLUENCE_APPS` names the apps to offer (`confiforms` for this one) |
| Status | Beta, read-only: not yet run against a live ConfiForms instance |

**How the tools were built.** `javap` on the Jakarta REST resource in the plugin, `ConfiFormsRestAPIService`, gave the
routes, their parameters and what they check, and the plugin's descriptor gave the REST module and the macros. Vertuna
publishes a page on this API, but its wiki answered automated requests with a browser check, so the routes were read
from the plugin alone. The resource leaves Confluence's own access check aside and checks the signed-in user itself,
so a personal access token works. From the bytecode, the read routes apply the form's own rules for that user:
- a form's fields (`definition`) are answered to its form admins and to those who may view the page; its entries
  (`search` and `get`) to its form admins, and to those who may view the page only when the form's `export` setting is
  on, with 403 otherwise. Form admins are those who may edit the page, Confluence administrators, and the people and
  groups the form's `additionalFormAdmins` and `formSuperUsers` name;
- when the form's `showOnlyOwnRecords` is on, those who aren't form admins get only the entries whose owners
  (`ownedBy`) include their username; the entry's creator isn't taken as an owner;
- a field whose view restrictions leave the reader out is removed from the fields and from every entry;
- a form whose `allowReads` setting is on answers those who may not view the page, unless a Confluence administrator
  turned that off for the whole instance.

The tools rely on the app for the form's admins, its `export` setting and its field restrictions, and add their own
checks, so that they never show more than Confluence shows the reader:
- a page is read first through Confluence's content API as the reader, so a page they may not see is refused before
  the app is asked, whatever the form's `allowReads` says;
- only the forms the page's own `confiform` macros define are read; a view names a form, possibly on another page, and
  isn't followed;
- when a form's `showOnlyOwnRecords` is on, the tools don't rely on the app alone: they ask Confluence who the reader
  is (`GET /rest/api/user/current`) and keep only the entries whose `ownedBy` names the reader's username or user key.
  The others are counted as `entriesHidden` without naming them, and one read by id reads as not found. The tools
  can't tell a form's admins from others, so with this setting on they show only the reader's own entries even to
  form admins. They ask who the reader is only for a form with this setting on;
- passwords, files, attachments, drawings, IP addresses, comments, fields whose name, label or validation says email,
  and fields that refer to Jira issues, Assets objects, spaces or other forms' entries are left out of entries, and
  `confiforms_getFormFields` says which and why;
- a field whose options come from a form on another page is kept only when Confluence shows the reader that page;
  otherwise it is left out, and its options aren't listed;
- a field that names other pages gives the title of each page the reader may see; the rest are counted as
  `pagesHidden`;
- people are named by the display name Confluence's user API gives the reader; usernames are never given, and anyone
  not found is counted as `peopleNotNamed`;
- the app matches a filter against the stored entry, so a filter is taken only as `field:value` terms joined by `AND`,
  `OR` and `NOT`, on the fields the tools read and the entry fields every entry has, without field paths such as
  `ref.name`, placeholders in brackets, or slashes;
- a sort orders entries by a field's value, which paging through them would show, so it is taken only on the same
  fields as a filter.

Reading a form whose entries are still in an older storage format of the app moves them into its current one, as
viewing the page does. Otherwise only `GET` routes that change nothing are called. The tools use:

| Tool | Request |
|---|---|
| `confiforms_findPages` | `GET /rest/api/search` with `cql=macro = "confiform" AND type in (page, blogpost)`, the space and title when given, newest change first |
| `confiforms_listPageForms` | `GET /rest/api/content/{pageId}` with `expand=body.storage,space` |
| `confiforms_getFormFields` | the same, then `GET /rest/confiforms/1.0/definition/{pageId}/{formName}`, and `GET /rest/api/content/{id}` for each other page a field takes its options from |
| `confiforms_searchEntries` | the same as `confiforms_getFormFields`, and `GET /rest/api/user/current` when the form shows people only their own entries, then `GET /rest/confiforms/1.0/search/{pageId}/{formName}`, or `/search/{pageId}/{formName}/{filter}` with a filter, with `limit`, `startAt` and `sort`, then `GET /rest/api/user` with `username` for each person and `GET /rest/api/content/{id}` for each page the entries name, at most 50 of each |
| `confiforms_getEntry` | the same, with `GET /rest/confiforms/1.0/get/{pageId}/{formName}/{id}` instead of the search |

The answers:
- **Fields** (`RegEntryDef.toJSON`) give a field's name, title, type, description, placeholder, validation, style,
  whether it is required, read-only, a formula or filled in automatically, its options by id, the page, form and field
  a smart field takes its options from, the address of a web service field, the connection and SQL of a database
  field, and its view and edit restrictions. The tools give the name, label, type, description, whether it is
  required, read-only or calculated, the options' labels, and whether view restrictions apply, without naming who
  they let in.
- **Entries** come as `list.entry`, the app's own XML for entries turned into JSON, which gives a single entry as an
  object rather than a list: each entry's `id`, `recordId`, its owners (`ownedBy`, usernames separated by commas), its
  creator (`createdBy`), when it was created (`created`, epoch milliseconds), and its `fields` by name. A value is kept
  as entered: an option by its id, a date in epoch milliseconds, a person by username; a field that holds several values
  comes as JSON text listing each one's `id` and `label`. The tools give options by label, dates in ISO 8601, people by
  display name, rich text as plain text, and only the fields `confiforms_getFormFields` lists and doesn't leave out.
- **The count** `total` counts the entries answered, not all that match, so the tools ask for one more than the page
  they return to say whether there are more.

**How they were checked.** Unit tests cover:
- the search's CQL, with a title that needs escaping;
- a page's forms with their settings, without the people and groups they name, and a view of another page's form left
  out;
- the checks before the app is asked: a page the reader may not see, content that isn't a page, and a form the page
  doesn't define;
- a form's fields: options, view restrictions, the fields left out and why, a field whose options come from a page the
  reader may see and one from a page they may not, and no SQL, service address or restricted names;
- entries: people by display name and those not found counted, pages the reader may see by title and the others
  counted, options by label, dates, rich text, values left out and values of fields the list doesn't give, and paging;
- filters sent in the path, and refused on fields left out, with field paths, placeholders and slashes;
- sorts refused on a password field, an email field and a field the reader can't see, before entries are asked for;
- a form that shows people only their own entries: only the reader's own, matched by username or user key, with the
  others and an entry that has no owner counted and not named, and another person's entry read by id as not found;
- a form that shows everyone's entries, for which the reader isn't asked for;
- one entry by id, answered as a single object, an id that isn't one, a missing entry and a refusal from the app.

Detection is tested with draw.io, Gliffy, Comala, ScriptRunner, Questions, Scroll Content Manager, Viewtracker,
Elements Spreadsheet, Handy Macros and ConfiForms installed, with only some of them, and with `CONFLUENCE_APPS`.

**Not covered yet:** comment fields, files and attachments, and the Jira issues, Assets objects, spaces and other
forms' entries fields refer to; filters with placeholders or field paths; a form's views and their own filters; the
rules that run when an entry is saved; and the app's writes: creating, changing, validating and deleting entries,
changing a field's value across entries, and uploading files.

## Open API Documentation for Confluence

Open API Documentation for Confluence, by O'Hara Group, Marketplace key
`net.oharagroup.confluence.plugins.confluence-open-api`. It adds an `open-api` macro that shows an OpenAPI or Swagger
description with Swagger UI: written as JSON or YAML into the macro's body, or fetched by the reader's browser from a
URL the macro names, with a user name and password or a GitHub, GitLab or Bitbucket token when the URL needs one. The
app keeps no descriptions of its own: each one is the page's own content. Added on 2026-12-23, reading descriptions;
replacing one, so a company can keep the page in step with its API from a scheduled job, was added the same day. See
the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Open API Documentation for Confluence **5.4.4** for Data Center (Marketplace build 1005370, released 2026-12-02) |
| Confluence | 10.0.2 to 11.1.0, as this build's Marketplace listing gives |
| REST API used | None of the app's: Confluence's own content and search APIs, to find pages, read their `open-api` macros and save a page with a new description |
| Tools | 6: 5 that read, in the toolset `openapidocs_specs`, and 1 that writes, in the toolset `openapidocs_edit` |
| Detection | `GET /download/resources/net.oharagroup.confluence.plugins.confluence-open-api/images/open-api-icon.png` at startup, the macro's icon, which Confluence serves to anyone, which is 404 when the app isn't installed, and which changes nothing, unless `CONFLUENCE_APPS` names the apps to offer (`openapidocs` for this one). The app's own REST API answers only system administrators |
| Status | Beta: not yet run against a live instance of the app |

**How the tools were built.** The plugin's descriptor gave the macro and its parameters, and `javap` on `OpenAPIMacro`
gave how it shows a description: its plain-text body is the description, and the `url` parameter, when it is set,
takes the body's place and is fetched by the reader's browser, with the user name, password and tokens passed to the
browser in the page. `javap` on the plugin's REST resources gave its whole REST API, at
`/rest/open-api-documentation/1.0`: `GET` and `PUT /config`, the sources and hosts an administrator allows, for system
administrators only, and `POST /encode` and `/decode`, which encrypt and decrypt a macro's credentials. None of them
holds a description, so the tools don't call the app. O'Hara Group's public documentation, read on 2026-12-23, agrees:
a description is typed or pasted into the macro's body as JSON or YAML, or fetched by the browser from a URL, and the
credentials for a URL are stored with the page.

The tools never show more than Confluence shows the reader:
- a page is read through Confluence's content API as the reader, so a page they may not see is refused, and only pages
  and blog posts are read;
- only the descriptions the page's own `open-api` macros hold are read, by their place on the page, counted from 1,
  including those inside other macros such as an expand; another macro holding JSON, such as a code block, isn't one;
- a URL a macro names is never fetched: the reader's browser may reach hosts this server can't or shouldn't, and the
  URL can carry a token. The tools give only its host, or that it is on this site, and never read the user name,
  password or tokens the macro keeps;
- servers are given by host, without their path, query or any user name and password in them. Contact details,
  examples, extensions, and security schemes' URLs, flows and the header or parameter a key is sent in are left out,
  and a default is given only when it is a number, a boolean or one of the schema's own enum values, as a default or
  an example can be a sample token;
- an operation is read only by a path and method the description has, and a schema only by a name the description
  itself gives it, so a name such as `__proto__` or `constructor` reads as missing;
- references are followed only within the description (`#/...`); one to another file is named, not fetched.

**Replacing a description.** `openapidocs_updateSpec` is in its own toolset, `openapidocs_edit`, off by default, left
out in read-only mode, and offered by the tool search, like Confluence's own `confluence_updateContent`, whose
conventions it follows: the page is saved through Confluence's content API as the caller, as its next version, with
its title, type, space and status kept and an optional version message. Confluence decides who may edit the page, so
the tool adds no check of its own, and its 403 is explained as not being allowed to edit the page. It changes only
the named page, and on it only the text of one macro's body:
- the macro is the `open-api` macro at that place on the page, counted as the read tools count them;
- the new description is checked first, as the read tools read one: JSON or YAML, an OpenAPI 3 or Swagger 2
  description, at most 10,000,000 characters, and without characters a page can't keep. Nothing is read or saved
  when it fails;
- a macro that names a URL is refused, as readers would still see the description fetched from the URL;
- the page's storage format is changed at the offsets the tag scanner gives for the macro's `<ac:plain-text-body>`:
  every other byte, the macro's parameters and the user name, password and tokens it may keep included, is sent back
  as it was read, and those parameters are never read or changed. A macro with no body gets one, just before its
  closing tag. The description is written as a CDATA section, split in two wherever it holds `]]>`;
- given `pageVersion`, a page that has moved on is refused before anything is saved, and Confluence's own 409, when
  the page changes between the read and the save, is explained as having to read it again.

The answer gives the page, its new version, the description's place, and its title, version and number of operations,
never the description itself.

The tools use only these requests:

| Tool | Request |
|---|---|
| `openapidocs_findPages` | `GET /rest/api/search` with `cql=macro = "open-api" AND type in (page, blogpost)`, the space and title when given, newest change first |
| `openapidocs_listPageSpecs` | `GET /rest/api/content/{pageId}` with `expand=body.storage,space` |
| `openapidocs_getSpec` | the same |
| `openapidocs_getOperation` | the same |
| `openapidocs_getSchema` | the same |
| `openapidocs_updateSpec` | `GET /rest/api/content/{pageId}` with `expand=body.storage,space,version`, then `PUT /rest/api/content/{pageId}` with the page's next version |

How a description is read:
- **The macro's body** comes in the storage format as a CDATA section, split in two wherever the description holds
  `]]>`; the tools join the parts. A body that starts with `{` is read as JSON, and any other as YAML 1.2 with the
  core schema, so a tag such as `!!js/function` stays text, and with at most 100 aliases, so a short body can't
  expand into a huge one.
- **OpenAPI 3 and Swagger 2** are both read. Swagger 2's `host`, `body` parameters, `consumes` and `produces`, and
  `definitions` are read as OpenAPI 3's servers, request bodies, media types and schemas.
- **Types** are given short, such as `string (date-time)`, `Pet[]`, `map<string, integer>` or `oneOf(Cat | Dog)`,
  naming the schemas they refer to, so a large or recursive description stays readable; `openapidocs_getSchema` reads
  a named schema with its properties, those its `allOf` parts add included.
- **An operation's parameters** include its path's, the operation's own taking their place, and those defined once in
  the description and referred to.

**How they were checked.** Unit tests cover:
- the search's CQL, with a title that needs escaping;
- a page's descriptions in page order: one in a macro's body with its title, version and number of operations, one
  fetched from a URL given by host only, one in YAML read in full, one inside an expand macro on this site, and a code
  block left out, with only the page read and no user name, password, token or URL query in the answer;
- a description's summary with its servers' hosts, tags, security schemes by name and type, and schemas, without
  contact details or scheme URLs, and its operations a page at a time, by tag and by text in their path;
- operations: path parameters, references to parameters, request bodies and responses followed, an operation that asks
  for no security, array types, and no examples;
- schemas: what one extends and the properties its `allOf` adds, enums, a default that is one of them, a string default
  left out, maps, nullable references, and a name the description doesn't give, `__proto__` and `constructor` included;
- a Swagger 2 description: its host, its body parameter as the request body in the operation's own media types, and
  responses in each media type it produces;
- a description in YAML: an operation with its parameters and responses, and a schema with its properties;
- YAML that can't be read, YAML whose aliases would expand it far past its length, and YAML that isn't an OpenAPI
  description, each said to be unreadable;
- a page the reader may not see, content that isn't a page, a description the page doesn't have, and one fetched from
  a URL, each refused without any request but the page's;
- replacing a description on a page with several, one inside an expand macro, one fetched from a URL with credentials,
  a code block and text around them: the page saved is the page read with only that macro's body changed, at the next
  version, with the version message, title, space and status kept;
- a description holding `]]>`, written as two CDATA sections and read back whole by `openapidocs_getSpec`;
- a description in YAML replacing one inside an expand macro, and a macro without a body given one;
- JSON or YAML that can't be read, a document that isn't an OpenAPI description, control characters, a macro that
  shows a URL, a place the page doesn't have, a page the caller may not see and a `pageVersion` the page has moved on
  from, each refused before anything is saved;
- Confluence's 409 and 403 explained, without the macro's credentials in the answer;
- the tool marked as writing, in a toolset off by default, and left out in read-only mode.

Detection is tested with draw.io, Gliffy, Comala, ScriptRunner, Questions, Scroll Content Manager, Viewtracker,
Elements Spreadsheet, Handy Macros, ConfiForms and Open API Documentation installed, with only some of them, and with
`CONFLUENCE_APPS`.

**Not covered yet:** descriptions attached to a page that a macro names by URL; webhooks, callbacks and links; and
examples, which the tools leave out.

## Easy Dropdown Menu

Easy Dropdown Menu (Drop down selection), by EPS Software Engineering, Marketplace key `eps.focuspro.EasyDropdownMenu`.
It adds dropdown and status menus to pages: a reader picks one or more options in a dropdown, or one status, and the
choice is saved in the page. Each menu chooses from an option set the app keeps in its own tables, for everyone or for
one space, with a history of the changes made to the set's options. The app adds CQL fields that find pages by the
options chosen on them. Added on 2026-12-24; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Easy Dropdown Menu **8.1.1** for Data Center (Marketplace build 1001942, released 2026-11-06) |
| Confluence | 11.0.0 to 11.0.1, as this build's Marketplace listing gives |
| REST API used | `/rest/edm/1.0`, the API the app's own macros and pages call, which EPS doesn't document, and Confluence's own search, space and user APIs to find pages, check that the reader may see a space and name people |
| Tools | 4, all read-only, in the toolset `easydropdown_menus` |
| Detection | `GET /download/resources/eps.focuspro.EasyDropdownMenu/images/pluginIcon.png` at startup, the app's icon, which Confluence serves to anyone, which is 404 when the app isn't installed, and which changes nothing, unless `CONFLUENCE_APPS` names the apps to offer (`easydropdown` for this one). The app's licence check answers 403 once its licence lapses, while its option sets are still read |
| Status | Beta, read-only: not yet run against a live Easy Dropdown Menu instance |

**How the tools were built.** `javap` on the Jakarta REST resources in the plugin gave the routes, their parameters and
the beans they answer, and the plugin's descriptor gave the REST module, the macros and the CQL fields. The routes act
as the signed-in Confluence user, so a personal access token works. They check only that the caller is signed in, or
that the app's settings allow anonymous readers; none checks that the caller may see the space a set is kept for. So
that the tools never show more than Confluence shows the reader:
- a space's sets are listed, and a set kept for a space is read, only once Confluence's space API shows the reader the
  space;
- a set's options are read with the space it is kept for, which the app checks, so a set kept for another space is
  answered as empty;
- a set's history, which the app gives for any set id, is read only after the app lists the set for the space named
  or for everyone, so an id the caller names that isn't listed there is refused;
- pages are found by Confluence's own search, as the reader, through the CQL fields the app adds.

Every call reads; the `POST` routes the tools call take their arguments in the body and change nothing. The tools use:

| Tool | Request |
|---|---|
| `easydropdown_findPages` | `GET /rest/api/search` with `cql=type = page`, `EdmDropdown =` the dropdown option and `EdmStatus =` the status option when given, and the space, newest change first |
| `easydropdown_listSets` | `GET /rest/api/space/{spaceKey}` when a space is named, then `POST /rest/edm/1.0/edm/text/get-set-names` and `POST /rest/edm/1.0/edm/status/get-set-names`, each with an empty `spaceKey` for the sets kept for everyone and, when a space is named, with its key |
| `easydropdown_getSet` | `GET /rest/api/space/{spaceKey}` when a space is named, `POST /rest/edm/1.0/edm/{text or status}/get-set-names` to find the set, then `POST /rest/edm/1.0/edm/{text or status}/get-options-from-set` with `setId` and `spaceKey` |
| `easydropdown_getSetHistory` | the same check and `get-set-names`, then `GET /rest/edm/1.0/history/{text or status}` with `setId`, and `GET /rest/api/user` with `username` for each person who changed it, at most 50 |

Dropdown sets are the app's text sets and status sets its lozenge sets. The answers:
- **Set names** are an id, a UUID for sets made since version 8, and a name. Given a space key, the app lists the sets
  kept for that space and for everyone; given none, only those kept for everyone, which tells the two apart.
- **Options** (`TextOption`, `LozengeOption`) have an id and a name, and a status option a colour and whether it is
  drawn subtle or with coloured text; the tools give the id, name and colour.
- **History** (`SetHistory`) lists each change (`OptionHistoryChange`): the option before and after, the event (`NEW`,
  `CHANGED`, `DELETED` or `RESTORED`), the username of whoever made it, and the time as `MM/dd/yyyy HH:mm:ss` in the
  server's time zone. The tools give the event, the names and any change of colour, the person by display name only,
  and the time year first.
- **The CQL fields** `EdmDropdown` and `EdmStatus` match a page whose menus have that option chosen, by its exact name.
  The app indexes the menus of pages only, not blog posts, and reads " and " or "&&" in a name as joining names that
  must all be chosen.

**How they were checked.** Unit tests cover:
- the search's CQL, with options that need escaping, and the refusal to search by neither;
- sets listed for everyone and for a space, said to be kept for which, and of one kind when asked;
- a space the reader may not see, refused by each tool before the app is asked;
- a set's options read with the space it is kept for, and a set kept for everyone read without one, with status
  colours but not how they are drawn;
- options and history refused for a set the app doesn't list for the space named or for everyone, and a set id that
  isn't one refused before any request;
- history with events, colour changes, people named by display name only and none for a username Confluence doesn't
  know, times given year first, and an empty history;
- the message for a refusal from the app.

Detection is tested with draw.io, Gliffy, Comala, ScriptRunner, Questions, Scroll Content Manager, Viewtracker,
Elements Spreadsheet, Handy Macros, ConfiForms, Open API Documentation and Easy Dropdown Menu installed, with only some
of them, and with `CONFLUENCE_APPS`.

**Not covered yet:** the pages that use a set, which the app lists by title without checking the reader may see them;
the app's settings, permitted groups and CSS classes, for administrators; the long-running migration and reindex tasks;
and the app's writes: choosing options on a page, and creating, changing, copying, restoring and deleting sets.

## Requirement Yogi for Confluence

Requirement Yogi - Requirements Management for Confluence, by Requirement Yogi, Marketplace key
`com.playsql.requirementyogi`. Authors write requirements on pages with its macro, or import them from Excel or Word
files attached to a page; the app indexes each requirement in its own tables, with its key, description, properties,
the pages that refer to it, the Jira issues linked to it and the requirements it depends on, and freezes a space's
requirements in numbered baselines. It has its own search syntax over all of these. Added on 2026-12-27; see the
[roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Requirement Yogi **4.7.3** for Data Center (Marketplace build 4002730, released 2026-12-18) |
| Confluence | 10.2.0 to 11.1.0, as this build's Marketplace listing gives |
| REST API used | `/rest/reqs/1`, the REST API Requirement Yogi [documents](https://docs.requirementyogi.com/data-center/rest-api) and ships an OpenAPI description of, and Confluence's own search and space APIs to check that the reader may see a space and the pages a requirement is on |
| Tools | 3, all read-only, in the toolset `requirementyogi_requirements` |
| Detection | `GET /rest/reqs/1/info` at startup, the app's version and where its REST documentation is, which it answers anyone, which is 404 when the app isn't installed, and which changes nothing, unless `CONFLUENCE_APPS` names the apps to offer (`requirementyogi` for this one) |
| Status | Beta, read-only: not yet run against a live Requirement Yogi instance |

**How the tools were built.** `javap` on the Jakarta REST resources in the plugin gave the routes, their parameters,
the beans they answer and the permission checks they make, and the plugin's descriptor gave the REST module; the
OpenAPI description the plugin ships, which matches the vendor's REST documentation, confirmed the public routes. The
routes act as the signed-in Confluence user, so a personal access token works. Each checks only that the caller may
view the space of the requirement or baseline it answers, and for a search, the spaces it searches. None checks a
page's own restrictions, so a requirement defined on a page the caller may not see, and the pages that refer to it,
are answered all the same. So that the tools never show more than Confluence shows the reader:
- every tool asks Confluence's space API, as the reader, for the space before asking the app about it;
- a requirement is named only when Confluence's search, as the reader, finds the page it is defined on, or the
  attachment it was imported from; the others a search finds are counted as hidden, and reading one answers as for a
  requirement that isn't there;
- the pages that refer to a requirement are named only when Confluence's search finds them for the reader, and the
  rest are counted;
- a requirement it depends on, or that depends on it, which may be in any space, is named only when Confluence shows
  the reader its space and the page it is defined on. For each space, one search of the app, by keys it quotes, finds
  where they are defined; keys that hold anything but letters, digits, dots, dashes and underscores, space keys that
  aren't one, and those past the first 50, are counted as hidden without being looked up;
- Jira issues linked to a requirement can't be checked against Jira from Confluence, so the tools give only the issue
  key and relationship the app stores, and fetch nothing from Jira. The issue summary and status the app keeps for
  each are left out;
- a baseline's page is named only when Confluence's search finds it for the reader.

Every call reads. The tools use:

| Tool | Request |
|---|---|
| `requirementyogi_searchRequirements` | `GET /rest/api/space/{spaceKey}`, then `GET /rest/reqs/1/requirement2/{spaceKey}` with `q` (the query, or empty for every requirement), `spaceKey`, `offset`, `limit`, `expand=description,origin,properties`, `includeArchived` and, for a baseline, `baselineCondition=<space key>-<number>`; then `GET /rest/api/search` with `cql=id in (…)` for the pages the requirements are on |
| `requirementyogi_getRequirement` | `GET /rest/api/space/{spaceKey}`, then `GET /rest/reqs/1/requirement2/{spaceKey}/{key}` with `expand=description,origin,references,properties,dependencies` and `v` for a baseline; `GET /rest/api/search` with `cql=id in (…)` for its pages; and for its dependencies, `GET /rest/api/space/{spaceKey}` for each space they are in, `GET /rest/reqs/1/requirement2/{spaceKey}` with `q=key = '…' OR …` for each space Confluence shows, and one more `GET /rest/api/search` for the pages they are defined on |
| `requirementyogi_listBaselines` | `GET /rest/api/space/{spaceKey}`, then `GET /rest/reqs/1/baseline/{spaceKey}` with `expand=details`, and `GET /rest/api/search` with `cql=id in (…)` for the baselines' pages |

The answers:
- **Requirements** (`Requirement`) have a key, a space, a baseline number, a status, the description as HTML, the
  origin (a page, or an imported Excel or Word file attached to a page), the pages that refer to it, test results,
  the Jira issues linked to it, properties and dependencies each way. The tools give the key, space, baseline,
  status, the description as plain text, the page by the title Confluence gives, properties by name with their
  values as plain text, the referring pages, the Jira issue keys and the dependencies they may see. The app's URLs,
  CSS and storage format are left out.
- **Search** takes the app's own syntax: fields such as `key`, `text`, `jira`, `page`, `baseline` and `@<property>`,
  with `=`, `~`, `IN`, `IS NULL` and `WAS`, joined with `AND`, `OR` and `NOT`; plain words search the text. An empty
  query finds every requirement of the space. The space's key and the baseline go in their own parameters, so a
  search keeps to the space named; anything the app finds in another space is counted as hidden.
- **Baselines** (`Baseline`) have a number, a name, a status (`PREVIEW`, `IN_CREATION`, `DONE` or `ERROR`), how many
  requirements and pages they hold, when they were frozen, a comment, the query that chose their requirements, the
  baseline they were made from and the page they were frozen from. The app lists a space's latest 100. Its record of
  who changed a baseline names people by user key, so it is left out.

**How they were checked.** Unit tests cover:
- a search's request, with the query, page and expand flags, and a baseline as the app expects it;
- requirements named only when the reader may see the page or attachment they are on, the rest counted, including
  one the app found in another space;
- a space the reader may not see, refused by each tool before the app is asked, and a baseline of a space whose key
  holds a dash, which the app's parameter can't take, refused before any request;
- a requirement read with its description and properties as plain text, its referring pages, Jira issue keys without
  their summaries, statuses or links, and its dependencies, each named only when the reader may see its space and
  page;
- dependency look-ups only in spaces the reader may see, with keys quoted, and keys that can't be quoted safely
  counted without a look-up;
- the same answer for a requirement that isn't there, one on a page the reader may not see, and one in another space,
  and a key that isn't one refused before any request;
- baselines with their pages named only when the reader may see them, and no user keys;
- the messages for a refusal from the app and for a missing app.

Detection is tested with draw.io, Gliffy, Comala, ScriptRunner, Questions, Scroll Content Manager, Viewtracker,
Elements Spreadsheet, Handy Macros, ConfiForms, Open API Documentation, Easy Dropdown Menu and Requirement Yogi
installed, with only some of them, and with `CONFLUENCE_APPS`.

**Not covered yet:** test results, which name pages of the Requirement Yogi Test Compliance add-on; a requirement's
history and the comparison of two baselines; the traceability matrices and reports; the property names and
requirement types of a space; the app's settings, for administrators; and the app's writes: creating, changing and
deleting requirements, freezing baselines and reindexing spaces.

## Excel-like Tables for Confluence

Excel-like Tables for Confluence (Spreadsheet & Chart), by Ricksoft, Marketplace key
`com.ricksoft-inc.plugins.excel-like-tables-for-confluence`. It adds an `excel-like-tables` macro that shows a
spreadsheet built with SpreadJS on a page or blog post, edited in Confluence with formulas, charts and several sheets,
and imported from or exported to Excel, and `excel-like-tables-read-only`, which shows a read-only copy of one. Its
editor saves each table as a JSON file attached to the page its macro is on, and the table's title as a property of that
page; it keeps the tables of page templates in tables of its own. Added on 2026-12-28; see the [roadmap](#roadmap) for
why.

| | |
|---|---|
| Built from | Excel-like Tables for Confluence **2.1.0** for Data Center (Marketplace build 100100700460, released 2026-11-16) |
| Confluence | 10.0.1 to 11.0.1, as this build's Marketplace listing gives |
| REST API used | None of the app's own: Confluence's content, search, attachment and content property APIs and its attachment download, as the reader, which is where the app's editor keeps what it saves |
| Tools | 3, all read-only, in the toolset `excelliketables_tables` |
| Detection | `GET /download/resources/com.ricksoft-inc.plugins.excel-like-tables-for-confluence/logo.png` at startup, the app's logo, which Confluence serves anyone, which is 404 when the app isn't installed, and which changes nothing, unless `CONFLUENCE_APPS` names the apps to offer (`excelliketables` for this one) |
| Status | Beta, read-only: not yet run against a live Excel-like Tables instance |

**How the tools were built.** The plugin's descriptor gave the macros, their parameters, the REST module at
`/rest/excel-like-tables/1.0` and the app's own tables; `javap` on the REST resources and the macro classes gave the
routes and what they read; and the editor's and viewer's scripts, read as text, showed where a table is kept. Each
macro names its table with `name`, which the editor makes `table-` and a UUID. The viewer looks for the attachment
`<name>.json`, with media type `application/json`, on the page that shows the macro, downloads it, and loads it as
SpreadJS's workbook JSON; it finds the title in the content property `excel-like-tables-meta_<name>` of the same page.
Only when a page has no such file yet, as when it was just made from a template, does the viewer load the template's
table from the app's own storage, by name. The app's REST API serves that storage, its settings and an attachment
clean-up page, so the tools don't call it. So that the tools never show more than Confluence shows the reader:
- a page is read first through Confluence's content API as the reader, so a page they may not see is refused;
- only the files the page's own macros name are read, on that page, never the `attachmentId` a macro may also name, and
  a name with anything but letters, digits, `-` and `_` isn't read;
- the file's details, its contents and the title are read through Confluence's attachment, download and content
  property APIs as the reader, which answer only for a page they may see;
- the app's own storage of template tables isn't read.

Only `GET` requests that change nothing are sent. The tools use:

| Tool | Request |
|---|---|
| `excelliketables_findPages` | `GET /rest/api/search` with `cql=macro in ("excel-like-tables", "excel-like-tables-read-only") AND type in (page, blogpost)`, the space and title when given, newest change first |
| `excelliketables_listPageTables` | `GET /rest/api/content/{pageId}` with `expand=body.storage,space`, then, for each of the first 50 tables, `GET /rest/api/content/{pageId}/child/attachment` with `filename=<name>.json`, `mediaType=application/json` and `expand=version`, and `GET /rest/api/content/{pageId}/property/excel-like-tables-meta_<name>` |
| `excelliketables_getTable` | the same for the table asked for, then `GET /download/attachments/{pageId}/<name>.json` with the file's current `version` |

The answers:
- **The file** is given by its version, its size in bytes, and when and by whom it was last saved, by the display name
  Confluence gives; usernames, user keys and avatars are never given. A file over 10 MB isn't read.
- **The workbook** is SpreadJS's JSON: sheets by name, each with its place among them, its size, whether it is hidden,
  its hidden rows and columns, its merged ranges and comments, and its cells in `data.dataTable` by 0-based row and
  column. The sheet given by default is the one the table opens at, `activeSheetIndex`.
- **Cells** are given by reference such as `B3`, only those that hold a value, a formula or a link. A formula is given
  as written, with `=`, beside the value SpreadJS last worked out for it; a date kept as `/OADate(n)/` is given as an
  ISO date, with its time when it has one; rich text as its plain text; an error as `{error}`; and a link as its URL.
  Text is cut at 2,000 characters.
- Styles, pictures, charts, shapes, sparklines and the text of comments are left out; comments are counted.

**How they were checked.** Unit tests cover:
- the search's CQL for both macros, with a title that needs escaping;
- a page's macros: a table with a title and a file, a read-only copy, a table with no file yet, one whose name isn't
  read and one with no name, with every look-up kept to that page and nothing downloaded;
- the sheet given by default and by name, row paging, formulas, dates and times, rich text, errors, links, hidden rows,
  columns and sheets, merged ranges and comment counts, with no usernames, user keys, avatars, comments' text or styles;
- a page the reader may not see and content that isn't a page, with nothing else asked;
- a table with no file, a name that isn't read and a table number past the page's tables, with nothing downloaded and
  the app's own storage never asked;
- a file Confluence serves as text, one that isn't a workbook, and one too large to read.

Detection is tested with draw.io, Gliffy, Comala, ScriptRunner, Questions, Scroll Content Manager, Viewtracker,
Elements Spreadsheet, Handy Macros, ConfiForms, Open API Documentation, Easy Dropdown Menu, Requirement Yogi and
Excel-like Tables installed, with only some of them, and with `CONFLUENCE_APPS`.

**Not covered yet:** tables in page templates and blueprints, which the app keeps in its own storage; earlier versions
of a table; a table's view settings; pictures, charts, shapes, styles and comments' text; the app's settings and its
attachment clean-up; and the app's writes: saving, importing and exporting tables.

## Comala Publishing

Comala Publishing, by Appfire, Marketplace key `com.comalatech.publishing`. Teams write and review pages in a draft
space and publish them to a public space that readers see: the app links the two spaces, copies pages, blog posts and
attachments across, with labels, content properties and restrictions when set to, records which draft each published
page came from, and can publish one page or the whole space. Before publishing a space, its own report shows what the
next publish would copy, change or delete. Added on 2027-01-02; see the [roadmap](#roadmap) for why.

| | |
|---|---|
| Built from | Comala Publishing **5.0.5** for Data Center (Marketplace build 20145050, released 2026-12-14) |
| Confluence | 10.0.1 to 11.1.0, as this build's Marketplace listing gives |
| REST API used | `/rest/adhocpublishing/1` for a space's and a page's publishing details and `/rest/publishingreport/1` for the change reports. The page banner calls the page route, and the space publishing page the settings route and both reports |
| Tools | 4, all read-only, in the toolset `comalapublishing_spaces` |
| Detection | `GET /download/resources/com.comalatech.publishing/images2/publishing_icon_48.png` at startup, the app's icon, which Confluence serves anyone, which is 404 when the app isn't installed, and which changes nothing, unless `CONFLUENCE_APPS` names the apps to offer (`comalapublishing` for this one) |
| Status | Beta, read-only: not yet run against a live Comala Publishing instance |

**How the tools were built.** The plugin ships as an OBR holding `publishing-5.0.5.jar`. Its descriptor declares two
REST modules, `adhocpublishing` version 1 on `com.comalatech.confluence.publishing.rest` and `publishingreport`
version 1 on `...publishing.reports.rest` and a cloud migration report; `javap` on their Jakarta resources gave the
routes, on their model classes the fields and their Jackson names, and `javap -c` on the routes and the services
behind them what each checks and whether it writes. The banner's script and the space publishing page's bundle, read
as text, showed which routes the app's pages call and with what. No servlet filter stands in front of either module and
no route is annotated to change who may call it, so each acts as the signed-in Confluence user and a personal access
token works. Only `GET` requests that change nothing are sent. The tools use:

| Tool | Request |
|---|---|
| `comalapublishing_getSpacePublishing` | `GET /rest/api/space/{spaceKey}` first, then `GET /rest/adhocpublishing/1/publishing/space/{spaceKey}`; for a draft space also `GET /rest/adhocpublishing/1/publishing/publish/space/{spaceKey}` and `GET /rest/api/space/{publicSpace}` |
| `comalapublishing_getPagePublishing` | `GET /rest/api/search` with `cql=id in (<pageId>)` first, then `GET /rest/adhocpublishing/1/publishing/{pageId}`, then `GET /rest/api/space/{key}` and the search for the other side of the link |
| `comalapublishing_listDraftChanges` | the two space checks and the settings route, to learn the public space, then `GET /rest/publishingreport/1/space/{spaceKey}/draft` with `index` and `limit`, then Confluence's search for the pages it names |
| `comalapublishing_listPublicSpaceChanges` | the same checks, then `GET /rest/publishingreport/1/space/{spaceKey}/public`, then Confluence's search for the pages it names |

The answers:
- **A space's details** (`SpaceInfo`) say whether it is a draft space, which is whether it has a public space, and
  whether its pages show the draft watermark.
- **A draft space's settings** (`PublishSpaceResponse`) hold the public space, when the whole space was last published,
  the sync label, the content properties it copies, and its 22 options, which the tools name as the app's settings
  page does and give as the lists of those on and off. The spaces the caller could publish to and whether Scaffolding
  and Comala Document Management are installed are left out.
- **A page's details** (`PagePublishingInfo`) hold, for a draft, whether it is in sync with its published copy, never
  published or changed since, the public space and its name, the published copy's id, and whether the caller may
  publish it; for a published copy, whether it is in sync, the draft space and the draft's id.
- **The draft report** (`OutOfSyncPagesBatchResponse`) checks the draft space's pages and blog posts in title order, up
  to 200 from `index` at a time, found with Confluence's search as the caller, and lists those the next publish would
  copy or change, stopping once it has `limit` of them, with `nextIndex` and the number of pages to check. Each names
  the page by title and link, its version, and its changes: new, content, content properties, labels, restrictions,
  restored in the public space, or held back for having no Comala Document Management final state version, and the
  attachments added, changed, relabelled or deleted, each with the last editor's username, display name and profile
  picture and the date. The tools keep the display name only, and ask for at most 50 pages a call.
- **The public report** lists the public space's pages the caller may view that are out of sync with the draft space,
  or that the next publish would delete when the space is set to delete public content that isn't in the draft space.
  It isn't paged, so the tools give 50 at a time at most, and it answers 204 when there are none.

**Gating.** Every route checks that the caller may view the space or page asked about, and the two reports and the
settings route also need permission to publish the space: Confluence administrator permission, or space administrator
permission in the draft space and in its public space, with membership of the group allowed to publish when one is
set. So that the tools never show more than Confluence shows the reader:
- a space is asked about only once Confluence's space API, as the reader, shows it, and a page only once Confluence's
  search finds it for them;
- the page route names the other side of the link, the public space and published copy of a draft or the draft space
  and draft of a published copy, without checking the reader may see them, so the tools ask Confluence for that space
  and page first and otherwise leave the link out, in sync state included;
- the settings route names the public space without checking the reader may see it, so the tools name it only once
  Confluence shows it, and read a report only once Confluence shows the reader both the draft space and its public
  space;
- the reports name pages by title and link, not id. The tools find each page with Confluence's search as the reader:
  by the id a link gives when it has one, or by its exact title in the space, among pages or blog posts as the link's
  shape says. A page the search doesn't find is counted, not named.
- space keys the app gives are checked against Confluence's key pattern, and ids against digits only, before they go
  into a path or CQL.

**What reading changes.** `javap -c` on the five routes the tools call and on everything they reach in the app found no
write: they read the app's settings and the manifest it keeps in a content property of each published page, and
compare pages, labels, restrictions, attachments and content properties. To compare content properties as the draft's
last editor would see them, the draft report briefly runs as that editor on the request's thread and switches back;
nothing is saved.

**How they were checked.** Unit tests cover:
- a draft space's public space, settings by name and last publish, with the spaces the caller could publish to left
  out;
- a public space Confluence doesn't show, settings the app refuses, a space that isn't a draft space, and a space the
  reader may not see, with nothing asked of the app;
- a draft page, its published copy, a page never published and a page with no link, and links to a page or space the
  reader may not see, which are left out, and a page the reader may not see, which is refused;
- the draft report's request, pages found by title, by a blog post's title and by a link's id, a title that needs
  escaping, hidden pages counted, changes by display name only, and the end of the space;
- no report when the public space is hidden;
- the public report a page at a time, with hidden pages counted, an empty report, and long titles split over several
  searches;
- plain messages for the app's 400 and 500, without its error bodies.

Detection is tested with draw.io, Gliffy, Comala, ScriptRunner, Questions, Scroll Content Manager, Viewtracker,
Elements Spreadsheet, Handy Macros, ConfiForms, Open API Documentation, Easy Dropdown Menu, Requirement Yogi,
Excel-like Tables and Comala Publishing installed, with only some of them, and with `CONFLUENCE_APPS`.

**Not covered yet:** the page restrictions report the app builds before a cloud migration, which its own routes start
and cancel; the spaces a draft space could publish to; and the app's writes: publishing a page or a space and saving a
space's publishing settings.

## Jira Service Management

Atlassian's service desk app. Its tools are the `jira_service_desk` toolset, for desks, queues, request types and
raising requests, and the `jira_service_desk_requests` toolset, for working requests. Both are off until `TOOLSETS`
names them.

| | |
|---|---|
| Built from | Adapted from [sooperset/mcp-atlassian](https://github.com/sooperset/mcp-atlassian); the app version wasn't recorded |
| Run against | Jira Service Management **11.3.13** on Jira Software Data Center **11.3.13**, on 2026-11-26, as a Jira administrator with a personal access token |
| REST API used | `/rest/servicedeskapi` |
| Tools | 17: 6 in `jira_service_desk` and 11 in `jira_service_desk_requests` |
| Detection | None: a toolset is listed when you turn it on, and a call explains a 404 when the app isn't installed |
| Status | Stable for the 6 `jira_service_desk` tools, run against a live instance. The 11 request tools are beta |

Raising a customer request uses an endpoint Jira Service Management marks experimental, so the tool sends the
`X-ExperimentalApi: opt-in` header that endpoint requires.

**What was run.** The bundled server was started over stdio against a service desk made from the IT service
management template, and each tool was called the way an MCP client calls it:

- `jira_getServiceDeskForProject` found the desk by its project key in any case, and answered `serviceDesk: null` for
  a project that isn't a service desk.
- `jira_getServiceDeskQueues` listed the template's 15 queues with their JQL, columns and issue counts, and paged
  with `start` and `limit`.
- `jira_getQueueIssues` returned a queue's issues with the queue's columns, SLA fields included.
- `jira_getRequestTypes` and `jira_getRequestTypeFields` listed the request types, and each type's fields with their
  required flags, schemas and valid values.
- `jira_createCustomerRequest` raised requests with select, priority and component values given by label, and with
  request participants; the values were read back from the issues. A missing required field and an unknown option
  label were refused before anything was created, and an unknown customer in `raiseOnBehalfOf` gave JSM's own error.
- An unknown service desk, queue or request type gave the tool's 404 message.

**Fixed by the run.** Priority and component names were sent as plain strings, which JSM refuses
([#68](https://github.com/tekthar/atlassian-data-center-mcp/issues/68)). They are now mapped to ids like select
options. JSM 11 doesn't return a desk `name`, a request type's `issueTypeId` or a field's `visible` flag, so the
tools leave those out.

### Working requests

The `jira_service_desk_requests` toolset was added on 2026-11-29 for
[#83](https://github.com/tekthar/atlassian-data-center-mcp/issues/83), from Atlassian's Data Center reference for the
JSM REST API (version 5.17). It works requests the way agents and customers do in the portal:

| Tool | Route under `/rest/servicedeskapi` |
|---|---|
| `jira_searchCustomerRequests` | `GET /request`, by search text, open or closed, owned or participated, service desk and request type |
| `jira_getRequestSlas` | `GET /request/{key}/sla`: each goal's ongoing and completed cycles, breached or paused, with goal, elapsed and remaining time. JSM answers agents only |
| `jira_getRequestComments` | `GET /request/{key}/comment`, each comment marked public or internal |
| `jira_addRequestComment` | `POST /request/{key}/comment`. `public` is required, so an internal note never reaches the customer by default |
| `jira_getRequestApprovals`, `jira_answerApproval` | `GET /request/{key}/approval` and `POST /request/{key}/approval/{id}` with `approve` or `decline` |
| `jira_getRequestParticipants`, `jira_updateRequestParticipants` | `GET`, `POST` and `DELETE /request/{key}/participant`, by username |
| `jira_getCustomerTransitions`, `jira_performCustomerTransition` | `GET` and `POST /request/{key}/transition`, with an optional comment the customer sees |
| `jira_getOrganizations` | `GET /organization`, `/servicedesk/{id}/organization` and `/organization/{id}/user` |

Approvals, customer transitions and organizations are experimental in that reference, so those calls send
`X-ExperimentalApi: opt-in`. The writes aren't hidden by Jira permissions, because JSM decides them by the caller's
role on the request: an agent, an approver, a participant or the customer who raised it.

**How they were checked.** Unit tests check each tool's request, the filter names JSM expects, the SLA and comment
shapes, the experimental header, that a comment's visibility is never assumed, and the 404 and 403 messages. They have
not been run against a live instance yet.

## Checking newer builds

Apps release often, so each app's tools are checked against newer Data Center builds, the same way they were built:
the newest build is downloaded from the Marketplace, its REST routes are listed with `javap` from its JAX-RS
annotations, and the list is compared with the build the tools came from. The app's code is never run.

| App | Built from | Newest build checked | What changed |
|---|---|---|---|
| Xray | 8.6.0-j11 | 8.6.1-j11 (2026-11-09) | Nine routes added to `/rest/raven/1.0`: a JQL search for issue keys, adding tests by JQL to requirements, test plans, test sets and test executions, and moving tests between repository folders. They are outside Xray's public `/api`, and the tools don't use them. Nothing removed or changed |
| ScriptRunner | 9.46.0 | 10.20.0 (2026-11-11) | ScriptRunner 10 is the line for Jira 11 and moves its REST resources from `javax.ws.rs` to `jakarta.ws.rs`. The 138 routes of the three REST modules the tools use are the same, with the same parameters and permission filters, and `javap -p` on the 12 resource and request classes they reach shows the same methods apart from the package rename |
| draw.io for Confluence | 16.1.12 | 16.1.13 (2026-11-12) | The same 66 routes |
| draw.io for Jira | 11.2.1 | 11.2.1 | No newer build |
| Zephyr | 12.12.1-jira11 | 12.12.1-jira11 | No newer build |
| BigPicture | 8.70.11.6 | 8.70.11.6 | No newer build |
| Tempo Timesheets | 20.0.1 | 20.0.1 | No newer build |
| JMWE | 10.1.3 | 10.1.3 | No newer build |
| Structure | 9.14.1 | 9.14.1 | No newer build |
| Gliffy | 13.5.0 | 13.5.0 | No newer build |
| Timesheet Tracking | 9.3.8-jira-11 | 9.3.8-jira-11 | No newer build |
| Zephyr Essential | 11.1.0 | 11.1.0 | No newer build |

A route list says nothing about what a resource returns, so a change inside a response body would still need a live
instance to find. Please [open an issue](https://github.com/tekthar/atlassian-data-center-mcp/issues) if a tool stops
working after an app update.

## Roadmap

Apps are added in this order, each step in its own release-ready change.

1. **ScriptRunner for Jira**
   - [x] Read: script editor files, built-in scripts and the parameters they ask for, listeners, JQL functions,
     behaviours
   - [x] Opt-in, off by default: run Groovy in the script console, run a built-in script, create and save script
     editor files. Each is destructive, has its own setting, and is never offered by the tool search or
     `jira_runCode`
   - [x] More to read: scripted fields, scheduled jobs, REST endpoints, fragments, workflow functions
   - [x] Changing behaviours: create or replace one, switch it on or off, and add or remove its mappings (opt-in)
2. **draw.io for Confluence** (`com.mxgraph.confluence.plugins.diagramly`)
   - [x] App support in the Confluence server: detection, `CONFLUENCE_APPS`, and app toolsets reached through the tool
     search
   - [x] Read: find diagrams, list a page's diagrams, and read one as shapes and connections or as XML
   - [ ] Write: **blocked, needs a decision.** draw.io's save routes require a PNG preview, which this server can't
     render (see [draw.io for Confluence](#drawio-for-confluence)). The options are to send a placeholder preview that
     the editor replaces on its next save, but which shows in exports until then, or to render previews in the
     server, which means a heavy dependency. Until then, diagrams are read-only.
3. **draw.io for Jira** (`com.mxgraph.jira.plugins.drawio`)
   - [x] Read: list an issue's diagrams, and read one as shapes and connections or as XML
   - [ ] Write: blocked in the same way
4. **Zephyr** by SmartBear, formerly Zephyr Scale (`com.kanoah.test-manager`)
   - [x] Read: test cases, test cycles and their results, test plans, environments, and the test cases covering an
     issue
   - [x] Write: record a test result, and create test cases, test cycles and test plans
5. **BigPicture** by Appfire (`eu.softwareplant.bigpicture`)
   - [x] Read: the box hierarchy, boxes, box types and statuses, a Jira issue's boxes and BigPicture fields, teams and
     their members
   - [x] Write: set an issue's BigPicture fields, add boxes, and add, change and remove team members
   - [x] Read resource planning: skills, people's skills and absences, holiday and workload plans and who they apply
     to, and capacity
6. **Review** of the apps above for bugs and gaps
   - [x] Check each app against its newest Data Center build (2026-11-15). Xray, ScriptRunner and draw.io for
     Confluence had newer builds; none changed a route the tools call. See
     [Checking newer builds](#checking-newer-builds)
   - [x] Xray: the add tools now report the keys Xray left out, and `xray_getTests` takes a saved filter. See
     [Xray](#xray)
   - [x] ScriptRunner: no bug found against 10.20.0; built-in scripts can be validated and previewed before a run,
     behind the run setting. See [ScriptRunner](#scriptrunner)
   - [x] draw.io: reading a Confluence diagram's earlier revision could save a backup attachment; it never does now.
     draw.io for Jira had no bug. See [draw.io for Confluence](#drawio-for-confluence)
   - [x] Zephyr: no bug found; many results can be recorded in one call. See [Zephyr](#zephyr)
   - [x] BigPicture: no bug found; the issues a box plans can be listed. See [BigPicture](#bigpicture)
7. Then the most popular Data Center apps for Jira, Confluence and Bitbucket, one at a time, each with the reason it
   was chosen.
   - **Tempo Timesheets** (`is.origo.jira.tempo-plugin`), chosen on 2026-11-18. The Marketplace API's popular Data Center
     apps for Jira, by installs, were ScriptRunner (33,864), Microsoft Teams for Jira (26,205), Tempo Timesheets
     (25,855), Xray, JMWE (16,166) and Zephyr. ScriptRunner and Xray are supported already, and Microsoft Teams for
     Jira connects to Teams rather than holding project data an agent reads. Tempo holds data agents are asked about
     every day, logged time and timesheets, and documents a REST API for Data Center. For Confluence, draw.io (59,375)
     is supported and the next two are diagram apps, Lucidchart (25,240) and Gliffy (15,355); Bitbucket's most popular
     app has 1,857 installs.
     - [x] Read: worklogs, with total hours, timesheet periods, and approval statuses for a person, a team or a
       reviewer
     - [x] Write: log, change and delete time; submit, approve, reject and reopen timesheets
     - [x] Read Tempo accounts and teams
   - **JMWE** (`com.innovalog.jmwe.jira-misc-workflow-extensions`), chosen on 2026-11-20. It is the next most installed
     Jira app on the Marketplace's popular list (16,166) after the ones already supported and Microsoft Teams for Jira.
     Like ScriptRunner it holds workflow automation that administrators debug, and its execution logs answer why a
     post-function did or didn't run on an issue. Its REST API is the one its own admin pages use, not a published one.
     - [x] Read: workflow extensions, shared items, event-based and scheduled actions with their run status, and
       execution logs
     - [x] Opt-in: run a scheduled action, under ScriptRunner's rule (destructive, its own setting, never offered by the
       tool search or `jira_runCode`)
   - **Structure by Tempo** (`com.almworks.jira.structure`), chosen on 2026-11-21. On the Marketplace's popular Data
     Center apps for Jira, by installs, the most installed ones not yet supported were Microsoft Teams for Jira (26,193),
     Zendesk Support for Jira (12,806) and Structure (12,463). Like Microsoft Teams for Jira, Zendesk Support for Jira
     connects Jira to another service, and its tickets stay in Zendesk. Structure holds the hierarchies teams plan in,
     epics, stories and folders across projects, which agents are asked to read and summarize, and Tempo documents its
     REST API for Data Center.
     - [x] Read: find structures, one structure, a structure's rows with issue values, and the structures an issue is in
     - [x] Read: a structure's change history
     - [x] Write: add issues, and move and remove rows
     - [x] Write: create structures and folders
   - **Gliffy Diagrams for Confluence** (`com.gliffy.integration.confluence`), chosen on 2026-11-23. On the
     Marketplace's popular Data Center lists, after the apps already supported, the most installed were Microsoft Teams
     for Jira (26,187), Lucidchart Diagrams Connector (25,266), Gliffy (15,529) and Zendesk Support for Jira (12,798).
     Microsoft Teams, Lucidchart and Zendesk connect to another service and keep their data there. Gliffy keeps its
     diagrams in Confluence as page attachments, which agents are asked to read and explain, like draw.io's. It is the
     first app chosen for Confluence; the next for Jira, Timesheet Tracking for Jira (12,419), reports on worklogs the
     Jira server already reads.
     - [x] Read: find diagrams, list a page's diagrams, read one as shapes and connections or as Gliffy JSON, and its
       versions
   - **Timesheet Tracking for Jira** (`com.tda.timesheet.report`), chosen on 2026-11-23. The most installed apps not
     yet supported were then Table Filter, Charts & Spreadsheets for Confluence (14,830), Timesheet Tracking (12,419)
     and JSU Automation Suite (11,917). Table Filter filters and charts tables that are already page content, which the
     Confluence server reads. JSU serves three small REST resources, and its rules live in workflow definitions.
     Timesheet Tracking keeps its own data in Jira: the work people plan on issues, and their running timers, which
     agents are asked about when planning a week.
     - [x] Read: a person's work plans for a period, the work planned on an issue, and running timers
   - **Zephyr Essential** (`com.thed.zephyr.je`), formerly Zephyr Squad, chosen on 2026-11-24. Next on the popular
     Data Center list for Jira came Easy Reports Free (11,598), eazyBI (10,654), Status Time Reports Free (10,503),
     TestRail's Jira integration (10,218) and Zephyr Essential (9,753). Easy Reports keeps chart definitions over Jira
     data, and Status Time Reports works out time in status from Jira's own history; the Jira server reads both. eazyBI
     serves its API from a JRuby servlet rather than JAX-RS resources, so its routes can't be checked as the others
     were, and TestRail's app connects to TestRail. Zephyr Essential keeps test cycles, executions and step results in
     Jira, which agents are asked about at every release, and SmartBear documents its ZAPI.
     - [x] Read: test executions found with ZQL, a test's steps, and an execution's step results
     - [x] Read: cycles and folders, and test coverage of requirements
     - [x] Write: record execution and step results, with comments and defects
     - [x] Write: create cycles and add tests to them
   - **Tempo Capacity Planner** (`com.tempoplugin.tempo-planner`), formerly Tempo Planner, chosen on 2026-11-26. On the
     Marketplace's popular Data Center apps for Jira, the most installed ones not yet supported were then Microsoft
     Teams for Jira (26,164), Zendesk Support for Jira (12,772), JSU (11,934), Easy Reports Free (11,600), eazyBI
     (10,672), Status Time Reports Free (10,485), TestRail's integration (10,223), Rich Filters for Jira Dashboards
     (9,398), Time Tracker for Jira (9,387) and Capacity Planner (9,165). The first seven were passed over earlier for
     the reasons given above. Rich Filters builds dashboard gadgets over Jira filters, whose issues the Jira server
     already reads with JQL, and Time Tracker is Tempo's reporting over worklogs, which the Jira and Tempo Timesheets
     tools already read. Capacity Planner keeps its own data, the plans that allocate people's and teams' time to
     issues and projects, which agents are asked about when planning work, and Tempo publishes its API. On Confluence
     the next were Lucidchart (an external service), Table Filter (page content) and Scroll PDF Exporter (8,605),
     which exports pages rather than keeping data.
     - [x] Read: plans by person, team, issue or project, one plan, and plans awaiting your review
     - [x] Read: capacity, and planned against available time by person and team
     - [x] Write: change and delete plans
     - [ ] Write: create plans, once the scope a new plan needs is confirmed on a live instance
     - [x] Write: ask for, approve and reject plan approvals
   - **Git Integration for Jira** (`com.xiplink.jira.git.jira_git_plugin`), by GitKraken, chosen on 2026-11-28. After
     Capacity Planner (9,123), the most installed Data Center apps for Jira were draw.io for Jira (8,383), supported
     already, Power BI Connector for Jira (8,338) and Git Integration for Jira (8,130); on Confluence, Scroll PDF
     Exporter (8,605). Power BI Connector sends Jira data to Power BI and keeps none of its own, and Scroll PDF
     Exporter turns pages into files rather than keeping data. Git Integration indexes the commits, branches and pull
     requests that mention each issue, across GitHub, GitLab, Bitbucket, Azure DevOps and other Git servers, which
     agents are asked about whenever they check what was done for an issue. GitKraken documents its REST API.
     - [x] Read: an issue's commits, branches and pull requests, and the connected repositories
     - [x] Read: one commit's changed files, a repository's branches and tags, and an issue's tags
     - [x] Read: an issue's builds and deployments
     - [ ] Write: create a branch or pull request for an issue, and link a commit to issues
   - **Gantt Charts for Structure** (`com.almworks.structure.gantt`), by Tempo, chosen on 2026-11-29. On the
     Marketplace's popular Data Center apps for Jira, after the apps already supported and those passed over above,
     the most installed were Cloud companion (7,788), Lucidchart Diagrams Connector (7,688), Custom Charts for Jira
     (7,686) and Gantt Charts for Structure (6,312). Cloud companion helps move to Cloud and keeps no project data,
     Lucidchart keeps its diagrams in Lucid, and Custom Charts draws charts over Jira data the Jira server already
     reads, as Easy Reports does. Gantt keeps the schedules teams plan releases with in Jira: dates, the critical path,
     slack, baselines and resource leveling, which agents are asked about whenever a date slips. Its public API covers
     charts, baselines and leveling, and its schedule is read through Structure's own value API.
     - [x] Read: charts, each row's schedule with the critical path, slack and scheduling errors, baselines and how
       the schedule moved against one, and resource leveling runs
     - [ ] Read: dependencies between rows, with their type and lag
     - [ ] Write: create baselines, and run resource leveling
   - **Email This Issue** (`com.metainf.jira.plugin.emailissue`), by Meta-Inf, chosen on 2026-11-30. After Gantt
     Charts for Structure, the most installed Data Center app for Jira not yet supported or passed over was Email This
     Issue (5,595), ahead of BigGantt (5,431), WBS Gantt-Chart for Jira (5,372), Microsoft 365 for Jira (5,319),
     Extension for Jira Service Management (5,294) and Worklogs (5,254). Teams email customers and partners from
     issues with it and turn replies into comments, so whether someone was emailed and what they answered is in its
     email log, not in Jira's own data. Meta-Inf documents the email routes for personal access tokens.
     - [x] Read: an issue's emails sent and received, how many there are, and the templates and sender addresses
       that apply to it
     - [ ] Write: send an email from an issue, which reaches people outside Jira, so only as an opt-in
   - **WBS Gantt-Chart for Jira** (`jp.ricksoft.plugins.wbsgantt-for-jira`), by Ricksoft, chosen on 2026-11-30. After
     Email This Issue, the most installed Data Center apps for Jira not yet supported were BigGantt (5,431) and WBS
     Gantt-Chart for Jira (5,372). BigGantt is SoftwarePlant's, behind the same JWT filter that refuses a personal
     access token on BigPicture ([#114](https://github.com/tekthar/atlassian-data-center-mcp/issues/114)) and BigTemplate
     (#88), so it waits for the token exchange that fixes BigPicture. WBS Gantt-Chart builds a schedule over Jira's
     issues from data it keeps itself: the task order, dependency kinds and lags, working calendars and holidays, and
     which fields and links make up the plan, so a plan's dates, alerts and dependencies can't be read from Jira's own
     data alone. Agents are asked when a project will finish and what is late or blocking it. Its REST API has no
     filter that refuses a personal access token.
     - [x] Read: a chart's work breakdown with dates, baselines, progress, alerts and dependencies, one issue's
       dependencies, the working calendar, and the link types the chart uses
     - [ ] Read: WBS Gantt boards, which no REST route lists
     - [ ] Write: change dates and progress, and add and remove dependencies
   - **BigGantt** (`eu.softwareplant.biggantt`), by Appfire, formerly SoftwarePlant, chosen on 2026-12-01. It was the
     next most installed Data Center app for Jira not yet supported (5,431), passed over on 2026-11-30 only because
     SoftwarePlant's JWT filter refused a personal access token. The BigPicture fix for
     [#114](https://github.com/tekthar/atlassian-data-center-mcp/issues/114) and the shared SoftwarePlant client now get
     each app its own token. BigGantt turned out to serve BigPicture's whole public API from BigPicture's own code, so its
     tools are BigPicture's reads made against BigGantt. Agents are asked what a plan has scheduled and when, and what
     slipped from the baseline.
     - [x] Read: boxes, the issues a box plans with their dates, the issues scheduled in a date range, and an issue's
       Gantt fields
     - [ ] Read: dependencies and the critical path, which only internal Gantt routes serve
     - [ ] Write: change dates, as BigPicture's field write does (opt-in)
   - **Extension for Jira Service Management** (`com.intenso.jira.plugins.jsd-extender`), by Deviniti, chosen on
     2026-12-02. After BigGantt, the most installed Data Center apps for Jira not yet supported were Microsoft 365 for
     Jira & JSM (5,307) and Extension for Jira Service Management (5,279). Microsoft 365 for Jira connects Jira to Teams
     and Outlook and keeps its data there. Extension for JSM keeps the portal's visibility rules, field rules, dynamic
     forms and SLA visibility in its own tables, which answer why a customer can't find a request type or a field,
     and its REST API takes a personal access token.
     - [x] Read: who sees each portal and request type, the fields shown only to some groups, dynamic forms, and the
       SLAs customers see
     - [ ] Read: the activity log and bundled fields
     - [ ] Write: change portal and field rules (opt-in)
   - **Jira Workflow Toolbox** (`com.fca.jira.plugins.workflowToolbox.workflow-toolbox`), by Decadis, chosen on
     2026-12-02. After Extension for JSM (5,265), the most installed Data Center apps for Jira not yet supported were
     Worklogs (5,226), Time in Status (5,129), Jira Calendar Plugin (4,821) and Jira Workflow Toolbox (4,777).
     Worklogs reports on Jira's own worklogs, which the Jira server already reads; its only tables of its own hold its
     roles, working days and holidays. Time in Status works out time in each status from issue history, and the
     Jira Calendar Plugin shows Jira's own dates on a calendar. Jira Workflow Toolbox keeps an audit log of what its
     post-functions, conditions and validators did, automation rules and web service connections in its own tables.
     Like JMWE's, its log answers why a workflow function did or didn't work on an issue.
     - [x] Read: the audit log, automation rules, connections and remote actions
     - [ ] Read: which transitions use which functions, and calculated field settings
     - [ ] Write: run a manual rule, or switch a rule on or off (opt-in)
   - **Smart Checklists for Jira** (`rw-smart-checklist-biz`), by Railsware, chosen on 2026-12-03. After Jira Workflow
     Toolbox (4,777), the most installed Data Center app for Jira not yet supported or passed over was Smart
     Checklists (4,712), ahead of JXL (4,615), Zeplin for Jira (4,602) and Checklists for Jira by HeroCoders (4,582).
     It keeps checklists in its own tables, with each item's status, assignees and mandatory flag, several checklists
     per issue and templates, which Jira's own data doesn't have; agents are asked whether an issue's checklist is
     done and who owns what's left.
     - [x] Read: an issue's checklists, their history, items assigned to someone, statuses and templates
     - [ ] Write: check and uncheck items, add and change items, apply a template (opt-in)
   - **Issue Templates for Jira** (`com.intenso.jira.issue-templates`), by Intenso, chosen on 2026-12-03. After Smart
     Checklists (4,723), the most installed Data Center apps for Jira not yet supported were JXL (4,603), Zeplin for
     Jira (4,602), Checklists for Jira by HeroCoders (4,576), Charting for Jira (4,398) and Issue Templates (4,340). JXL
     shows Jira's own fields as sheets, with sums and hierarchies; its only data of its own, the sheet layouts, sit in
     Jira project properties, and its REST API only writes them. Zeplin keeps its designs in Zeplin's service. HeroCoders
     Checklists keeps items in a Jira custom field whose structured value Jira's own issue API already gives and takes
     (`RestAwareCustomFieldType`), so the Jira tools read it. Charting for Jira charts Jira's own data. Issue Templates
     keeps which issues are templates, where they are offered, the defaults and the transitions they run in its own
     tables; agents are asked which template to use when creating an issue.
     - [x] Read: templates by category, project or issue type, the templates offered for a project and issue type,
       default templates and categories
     - [ ] Write: create an issue from a template, or apply one to an issue (opt-in)
   - **Configuration Manager for Jira** (`com.botronsoft.jira.configurationmanager`), by Appfire, formerly Botron,
     chosen on 2026-12-04. After Issue Templates (4,340), the most installed Data Center apps for Jira not yet supported
     were Timepiece (4,265) and Configuration Manager (4,244). Timepiece works out time in status from issue history,
     which the Jira server already reads. CMJ keeps the configuration snapshots administrators move between instances,
     and an audit log of every snapshot created and deployed with what each deployment changed; agents are asked what
     was deployed, when and by whom, and why a deployment warned. Appfire documents its public API for scripts. The
     next were Better Excel Exporter (4,124) and Better PDF Exporter (4,089), which turn Jira data into files, Toolkit
     for Jira (3,943), JQL Search Extensions (3,822), Xporter (3,719), Exalate (3,639) and Planning Poker (3,497).
     - [x] Read: snapshots, the audit log of snapshot creations and deployments with each one's details, and a
       deployment's status
     - [ ] Read: a snapshot's contents, a deployment's analysis and conflicts, and Integrity Check results
     - [ ] Write: create snapshots and run deployments (opt-in, destructive)
   - **Exalate** (`com.exalate.jiranode`), by Exalate, chosen on 2026-12-04. After Configuration Manager
     (4,247) and Timepiece (4,227), the most installed Data Center apps for Jira not yet supported were Better
     Excel Exporter (4,109), Better PDF Exporter (4,070), Toolkit for Jira (3,921), JQL Search Extensions (3,783),
     Xporter (3,707) and Exalate (3,639). Better Excel Exporter, Better PDF Exporter and Xporter turn Jira's own issues
     into Excel, PDF and Word files from templates; the data is what the Jira tools already read. Toolkit for Jira adds
     custom fields worked out from Jira's own data, such as participants and the last commenter, which Jira's issue API
     already gives. JQL Search Extensions adds JQL keywords, which the Jira tools' JQL search already runs. Exalate
     keeps its connections, sync errors, sync queue, triggers and each issue's sync status in its own tables; agents
     are asked whether an issue is synced, where its twin is, and why a change didn't arrive. Its REST API has no
     filter that refuses a personal access token. The next is Planning Poker (3,488).
     - [x] Read: connections and their health, sync errors, the outgoing and incoming sync queue, triggers, and an
       issue's sync status with its twin
     - [ ] Read: a connection's sync rules, and the issues a trigger selects
     - [ ] Write: sync or unsync an issue, and retry or skip an error (opt-in)
   - **Planning Poker** (`agile.estimation.3.0_private`), listed by Appfire, chosen on 2026-12-05. It was the most
     installed Data Center app for Jira not yet supported after Exalate (3,639), with 3,488 installs. Its estimation
     games, rounds and votes are its own data, kept in its own tables; agents are asked how an issue was estimated,
     who voted what, and which issues a game still has to estimate. Its REST API has no filter that refuses a personal
     access token. The next are BigTemplate (3,471) and Time to SLA (3,329), already supported; Activity Timeline
     (3,405), whose listing is a Connect app; then AIO Tests (3,381), Easy Agile TeamRhythm (3,317), Connector for
     Salesforce & Jira (3,224) and Jira Misc Custom Fields (3,161).
     - [x] Read: games, a game's issues still to estimate and its current round, finished rounds with every vote and
       the accepted estimate, and how an issue was estimated across games
     - [ ] Write: create a game, start rounds and accept estimates (opt-in)
   - **AIO Tests** (`com.kaanha.jira.tcms`), by Navarambh Software, chosen on 2026-12-05. After Planning Poker
     (3,481), the most installed Data Center apps for Jira not yet supported were Activity Timeline (3,403) and AIO
     Tests (3,375); BigTemplate (3,456) and Time to SLA (3,338) are supported already. Activity Timeline's listing key
     names a Connect app, but it has a Data Center build (13.9.0-jira11): an embedded app behind its own proxy
     servlet, whose REST API takes only Activity Timeline's own API key, one for the whole instance that an
     administrator turns on, so a Jira personal access token is refused. AIO Tests keeps test cases, cycles, runs and
     their links to Jira issues in its own tables; agents are asked which tests cover a story, how a cycle is going
     and why a case failed. Its public API takes the signed-in Jira user, so a personal access token works. The next
     are Easy Agile TeamRhythm (3,313), Connector for Salesforce & Jira (3,221) and Jira Misc Custom Fields (3,158).
     - [x] Read: test cases with their steps, cycles with run status totals, a cycle's runs, and the cases covering a
       Jira issue with their latest results
     - [ ] Read: test sets, folders, and a run's step-by-step detail
     - [ ] Write: create and change cases, cycles and runs, and import automation results (opt-in)
   - **Easy Agile TeamRhythm** (`com.kretar.jira.plugin.user-story-map`), by Easy Agile, chosen on 2026-12-06. After
     AIO Tests (3,375), the most installed Data Center app for Jira not yet supported was Easy Agile TeamRhythm
     (3,313); Time to SLA (3,338) is supported already. TeamRhythm keeps retrospectives with their cards, votes,
     comments and mood, the action items they raise, retro templates, and story map views and settings in its own
     tables; agents are asked what a team's last retro raised and which action items are still open. Its REST API
     takes the signed-in Jira user, so a personal access token works. The next are Connector for Salesforce & Jira
     (3,221), Jira Misc Custom Fields (3,158) and Dashboard Hub Pro (2,943).
     - [x] Read: a board's retros with their cards, votes, comments and mood, the action items they raised, retro
       templates, and how its story map is set up
     - [ ] Read: the planning poker TeamRhythm adds to issues
     - [ ] Write: create and run retros, add cards, votes and action items, and save story map views (opt-in)
   - **The Scheduler** (`pl.com.tt.jira.plugin.theschedulerpro`), by Transition Technologies PSC, chosen on
     2026-12-07. After Easy Agile TeamRhythm (3,311), the most installed Data Center apps for Jira not yet supported
     were Connector for Salesforce & Jira (3,216), Jira Misc Custom Fields (3,143), Dashboard Hub Pro (2,938), Issue
     History for Jira (2,935) and The Scheduler (2,903). Connector for Salesforce & Jira keeps its records in
     Salesforce, as Zendesk's tickets stay in Zendesk; what it keeps in Jira is which records each issue is linked to,
     which it also writes to an issue property (`com.servicerocket.jira.cloud.issue.salesforce.associations`) that
     Jira's issue API and JQL already read, and the bindings between projects and Salesforce. JMCF works out custom
     field values from Jira's own data, such as transition dates and formulas, and Jira's issue API already gives
     them. Dashboard Hub Pro draws dashboards and charts over Jira data the Jira server already reads, as Easy Reports
     and Custom Charts do; its own tables hold only dashboard layouts and gadget settings. Issue History reports on
     Jira's own change history; its tables hold report views and filters. The Scheduler keeps the issues Jira creates
     on a schedule in its own tables, with their triggers, calendars and field values, and a history of every run
     with what it created or why it failed; agents are asked why a recurring issue wasn't created and when the next
     one is due. Its REST API takes the signed-in Jira user, so a personal access token works. The next are Project
     Management, Resource Planning & Gantt Chart for Jira (2,853), Easy Reports (2,787) and Backbone Work Sync
     (2,754).
     - [x] Read: scheduled issues with their triggers, calendars and field values, upcoming runs, and the run
       history with its failures
     - [ ] Read: calendars on their own, and The Scheduler's project and global settings
     - [ ] Write: run a scheduled issue now, and pause and resume it (opt-in)
   - **Comala Document Management** (`com.comalatech.workflow`), by Appfire, chosen on 2026-12-08. Since Git
     Integration for Jira, each choice compared Jira's list only; this one checked Confluence's and Bitbucket's too. On
     Confluence, after draw.io and Gliffy, supported already, and Lucidchart (25,038) and Table Filter (14,911), passed
     over earlier, the most installed Data Center apps were Scroll PDF Exporter (8,578), Cloud companion (8,055), Just
     Add+ (7,874), Mermaid Diagrams for Confluence (6,020) and Comala Document Management (5,877), all above the next
     Jira app, Project Management, Resource Planning & Gantt Chart for Jira (2,849); Bitbucket's most installed app has
     1,975 installs. Scroll PDF Exporter turns pages into files and Cloud companion helps move to Cloud; neither keeps
     data of its own. Just Add+ renders Markdown, diagrams and code from a page's macros or from Git, and Mermaid keeps
     each diagram as text in its macro's body, which the Confluence server already reads in a page's storage format.
     Comala keeps its own data on every page it governs: the workflow state, each approval with every approver's vote
     and comment, tasks, read confirmations, and a record of who did what and when; agents are asked whether a page is
     approved, who still has to approve it and who hasn't read it. Appfire documents its status and document activity
     REST APIs, which act as the signed-in user, so a personal access token works. The next on Confluence are PlantUML
     Diagrams for Confluence (5,122) and Numbered Headings (5,078), page content and formatting, then ScriptRunner for
     Confluence (4,794), which keeps its own scripts, jobs and listeners; Scroll Word Exporter (4,491), Mosaic (4,263),
     AURA (4,027), PlantUML for Confluence (3,978) and Refined Macro Toolkit (3,302) export or format pages again, and
     Questions for Confluence (3,531) keeps its own questions and answers. For Jira the next are the DevSamurai app
     (2,849), Easy Reports (2,779) and Backbone Work Sync (2,743).
     - [x] Read: find pages by workflow state, workflow or approver; a page's state with every approver's vote, its
       tasks and parameters, its activity and its read confirmations; and a space's workflows
     - [ ] Read: a space's read confirmation report
     - [ ] Write: approve, reject, assign approvers, change state and confirm a read (opt-in)
   - **ScriptRunner for Confluence** (`com.onresolve.confluence.groovy.groovyrunner`), by Adaptavist, chosen on
     2026-12-09. After Comala, the most installed Data Center apps for Confluence were PlantUML Diagrams for Confluence
     (5,122), Numbered Headings (5,078) and ScriptRunner for Confluence (4,799). The first two render and number a
     page's own content, which the Confluence server already reads. ScriptRunner keeps its own scripts, listeners,
     scheduled jobs, REST endpoints, fragments, script macros and CQL functions, which agents are asked to explain and
     debug, and its core is the one ScriptRunner for Jira's tools already read, so the two share their code. Its REST
     API takes the signed-in user, so a personal access token works. The next on Confluence is Questions for Confluence
     (3,531), which keeps its own questions and answers; Scroll Word Exporter, Mosaic, AURA, PlantUML for Confluence
     and Refined Macro Toolkit export or format pages. For Jira the next are the DevSamurai app (2,849), Easy Reports
     (2,779) and Backbone Work Sync (2,743).
     - [x] Read: the script editor's roots and files, built-in scripts with their parameters, including those for space
       administrators, event listeners, scheduled jobs, REST endpoints, fragments, script macros and CQL functions
     - [ ] Read: the exception history, and ScriptRunner's resources without their passwords
     - [ ] Write: run console scripts and built-in scripts, and save script files, under ScriptRunner for Jira's rule
       (destructive, its own setting, never offered by the tool search or `confluence_runCode`) (opt-in)
   - **Questions for Confluence** (`com.atlassian.confluence.plugins.confluence-questions`), by Atlassian, chosen on
     2026-12-09. After ScriptRunner, the most installed Data Center apps for Confluence were Scroll Word Exporter
     (4,487), Mosaic (4,263), AURA (4,026), PlantUML for Confluence (3,981), Advanced Tables for Confluence (3,644),
     MultiExcerpt (3,560) and Questions for Confluence (3,536). The first six export, format, draw or reuse a page's own
     content, which the Confluence server already reads. Questions keeps its own data: questions, answers and comments
     as Confluence content of its own types, and votes, accepted answers and bounties in its own tables, which agents
     are asked to search and summarise. Its REST API takes the signed-in user, so a personal access token works.
     The next on Confluence are Refined Macro Toolkit (3,293), Scroll Sites (3,091), LaTeX Math (3,079) and Table
     Library (2,979), which format, render or publish pages; Scroll Sites publishes spaces as sites from settings of its
     own, which haven't been checked. For Jira the next are the DevSamurai app (2,849), Easy Reports (2,779) and
     Backbone Work Sync (2,743).
     - [x] Read: list and search questions, read one with its answers and comments, a question's or a person's answers,
       topics with their statistics and watchers, and the experts over a period or in a topic
     - [ ] Write: ask, answer, comment, vote, accept an answer and watch (opt-in)
   - **DevSamurai Resource Planning** (`com.devsamurai.plugin.jira.team-board`), Project Management, Resource Planning
     & Gantt Chart for Jira, by DevSamurai, chosen on 2026-12-10. After Questions for Confluence, the most installed
     Data Center apps not yet supported were Refined Macro Toolkit (3,302), Scroll Sites (3,093), LaTeX Math (3,075)
     and Table Library (2,974) on Confluence, then this app (2,849) on Jira. Refined Macro Toolkit, LaTeX Math and
     Table Library format or render a page's own content, which the Confluence server already reads. Scroll Sites
     2.25.10 was checked: its own tables hold only site, theme and redirect settings, and the pages it publishes are
     Confluence's own, so it was passed over. It isn't Ricksoft's WBS Gantt-Chart, supported already. It keeps its own
     data: who is planned on which issue, on which days and for how many hours, each issue's planning history, teams,
     time off, holiday calendars and capacity profiles, which agents are asked about when they look for who is free or
     why work moved. Its REST API takes the signed-in Jira user, so a personal access token works. The next on Jira
     are Easy Reports (2,779) and Backbone Work Sync (2,743); on Confluence, Open API (Swagger) Integration (2,814) and
     Google Drive & Docs for Confluence (2,718), not yet checked.
     - [x] Read: teams, the work planned for projects, people and issues, an issue's plan with its history, task
       notes, time off, holiday calendars and capacity profiles
     - [ ] Read: programs, baselines and generic resources
     - [ ] Write: plan, move and remove work, and record time off (opt-in)
   - **Backbone Work Sync** (`com.k15t.backbone.backbone-issue-sync`), by K15t, chosen on 2026-12-10. After
     DevSamurai Resource Planning, the next on Jira's list were Easy Reports (2,780), Integrity Check for Jira (2,764)
     and Backbone Work Sync (2,745). Easy Reports, now listed as `io.bloompeak.jira-reports-pro`, is the chart app
     passed over on 2026-11-24: its own tables hold chart and report definitions over Jira data the Jira server
     already reads. Integrity Check moved above Backbone since the last choice and wasn't checked this time. Backbone
     keeps its own data: synchronizations between Jira projects with their settings, each side's status and error
     count, and, for every synced issue, its twin on the other side, which agents are asked about when a change didn't
     arrive or they need an issue's twin. Its REST API, which K15t documents, takes the signed-in Jira user, so a
     personal access token works. It sits on a plugin servlet outside `/rest`, which app requests can now reach. The
     next on Jira are Integrity Check for Jira (2,764) and Qase for Jira Test Management (2,731); on Confluence, Open
     API (Swagger) Integration (2,814) and Google Drive & Docs for Confluence (2,718), not yet checked.
     - [x] Read: synchronizations with their status, settings and configuration conflicts, an issue's twin, and a
       synchronization's issue pairs
     - [ ] Read: the sync errors behind the error counts, workflow mappings, and drafts
     - [ ] Write: start, stop and resync a synchronization (opt-in)
   - **Calendar for Jira** (`doitbetter.calendar`), by Doitbetter, chosen on 2026-12-11. After Backbone Work Sync, the
     most installed Data Center apps not yet supported were Open API (Swagger) Integration (2,813) on Confluence,
     Integrity Check for Jira (2,764) and Qase for Jira Test Management (2,731) on Jira, Google Drive & Docs for
     Confluence (2,708), then ESU Lite (2,700) and this app (2,652) on Jira. Integrity Check 9.2.0 was checked: its
     results exist only for a check someone starts, which scans the whole configuration as a system administrator, and
     it keeps no history to read, so running it belongs in a later opt-in phase, with Configuration Manager's Integrity
     Check item. Open API (Swagger) Integration 2.0.6 and Google Drive & Docs 180 were checked: both are page macros
     with no tables of their own, one showing an OpenAPI description with Swagger UI or from SwaggerHub, the other
     files that stay in Google Drive. Qase for Jira links issues to Qase's cloud test management, which keeps the test
     cases and runs. ESU Lite 4.9.0 was checked: it adds up an epic's time, statuses and resolved issues in an issue
     panel page, and its REST API holds only its settings and usage counters. Calendar for Jira keeps its own data:
     calendars, who they are shared with, and the team's own events with their participants and linked issues, which
     agents are asked about when they look for what is planned when. Its REST API takes the signed-in Jira user, so a
     personal access token works. The next on Jira are OKR in Jira (2,647) and Agile Velocity Chart Gadget (2,622); on
     Confluence, Scroll Content Manager (2,491) and HTML for Confluence (2,373), not yet checked.
     - [x] Read: the calendars you may see, a calendar with your role on it, its events between two days, and an
       issue's events
     - [ ] Read: quick filters, colour conditions, event types, a calendar's change log, and the issues waiting to be
       scheduled
     - [ ] Write: create, change, move and delete events (opt-in)
   - **OKR in Jira** (`okrplugin_prod`), by Oboard, chosen on 2026-12-11. After Calendar for Jira, the most installed
     Data Center app not yet supported was this one (2,647) on Jira. It keeps its own data: workspaces, intervals,
     objectives and key results with their owners, values, progress and status, and the check-ins and comments on
     them, which agents are asked about when they report on goals or prepare a check-in. The REST API its pages call
     takes the signed-in Jira user, so a personal access token works; the public API Oboard documents takes a token of
     the app's own instead. The next on Jira are Agile Velocity Chart Gadget (2,622) and Elements Connect (2,576); on
     Confluence, Scroll Content Manager (2,491) and HTML for Confluence (2,373), not yet checked.
     - [x] Read: workspaces, intervals, objectives and key results, and their check-ins and comments
     - [ ] Read: progress history, custom fields, dashboards and reports
     - [ ] Write: check in on a key result, and create and change objectives (opt-in)
   - **Elements Connect** (`com.valiantys.jira.plugins.SQLFeed`), by Elements, chosen on 2026-12-12. After OKR in
     Jira, the next on Jira's list were Agile Velocity Chart Gadget (2,622) and Elements Connect (2,590). Agile
     Velocity Chart Gadget 7.4.0 was checked: it draws velocity and sprint charts in the browser from Jira's own boards,
     sprints and issues, which the Jira server already reads, and its one table holds gadget and global settings.
     Elements Connect adds custom fields whose values come from an external database, REST API, LDAP directory,
     Salesforce or Zendesk. Jira stores only each field's keys; the app keeps the data sources and each field's query,
     templates and dependencies in its own tables, which administrators are asked about when a connected field is
     empty, and its REST API renders a field's values as people see them and lists the options it offers. Unlike the
     Zendesk and Salesforce connectors passed over earlier, it reads the organization's own systems, which often only
     the app reaches. Its REST API takes the signed-in Jira user, so a personal access token works. The next on Jira
     are sumUp for Jira (2,563), Power Admin for Jira (2,557) and Slack Integration+ for Jira (2,508); on Confluence,
     Scroll Content Manager (2,491) and HTML for Confluence (2,373), not yet checked.
     - [x] Read: the connected fields, a field's values on an issue and the options it offers, and, for administrators,
       each field's state, data source, query, templates and dependencies, and the data sources
     - [ ] Read: the data source explorer, and the system page's audits
     - [ ] Opt-in: test a field's query, and change fields and data sources
   - **Scroll Content Manager** (`k15t-scroll-document-versions-for-confluence`), by K15t, formerly Scroll Documents,
     chosen on 2026-12-12. After Elements Connect, the next on Jira's list were sumUp for Jira (2,570), Power Admin for
     Jira (2,567) and Slack Integration+ for Jira (2,502), then Scroll Content Manager (2,491) on Confluence. sumUp 3.8.9
     was checked: it adds up Jira's own field values in gadgets, boards and the issue navigator, and its tables hold
     only the sum rows and settings each view shows. Power Admin 4.1.2 was checked: it keeps no data of its own; each
     answer, such as where a custom field or scheme is used, is an analysis of Jira's configuration that an
     administrator starts and then polls, like Integrity Check's, so running them belongs with Integrity Check's
     opt-in phase. Slack Integration+ 6.0.3 was checked: it has no tables, and its servlets and REST resources only
     connect Jira to its vendor's service, which keeps the Slack side. Scroll Content Manager keeps documentation as
     documents in versions, variants and languages, with page workflows and read requests, as Confluence content of its
     own types; agents are asked which versions of a manual exist, where a page stands in review, and who hasn't read
     the latest version. The API its pages call takes the signed-in Confluence user, so a personal access token works.
     The next on Confluence are HTML for Confluence (2,373), Viewtracker (2,222) and Markdown for Confluence (2,169); on
     Jira, Power BI Connector by Kaanha (2,376), Default Values for 'Create Issue' screen (2,373) and Dynamic Forms for
     Jira (2,356), not yet checked.
     - [x] Read: a space's documents with their versions, variants, languages, owners and workflow, a page's workflow
       state, and read requests with who confirmed and who hasn't
     - [ ] Read: the page trees of each version, variant and language, a page's workflow history, and translation
       status
     - [ ] Write: set workflow states, send read requests, and create, copy and publish versions and translations
       (opt-in)
   - **Default Values for 'Create Issue' screen** (`com.gebsun.plugins.jira.defaultvalues`), by Big Fig Tree, chosen on
     2026-12-13. After Scroll Content Manager, the most installed Data Center apps not yet supported were Power BI
     Connector by Kaanha (2,376), then Default Values (2,373) on Jira and HTML for Confluence (2,373). Power BI
     Connector 5.5.9 was checked: it keeps its own data, the data sources people define with their JQL and fields and
     the history of each refresh, but its REST routes read the signed-in user from an HTTP session that only the app's
     own page sets up, so a personal access token alone is refused. HTML for Confluence 5.8.24 was checked: it renders
     HTML and XSLT in a page's macros, which the Confluence server already reads, and its one table holds the
     connection profiles administrators set up for fetching remote content, settings with credentials. Default Values
     keeps the templates and schemes that fill in the create screen in its own tables; agents are asked why a new
     issue's field was pre-filled and what a project's create screen will fill in. Its REST resource and configuration
     export take the signed-in Jira user, so a personal access token works. The next on Jira are Dynamic Forms for
     Jira (2,356), Elements Copy & Sync (2,290) and BigPicture Enterprise (2,212); on Confluence, Viewtracker (2,222)
     and Markdown for Confluence (2,169), not yet checked.
     - [x] Read: what the create screen fills in for a project and issue type, and, for system administrators, the
       schemes and templates behind it
     - [ ] Write: create and change templates and schemes (opt-in), which the app does only in its admin pages
   - **Dynamic Forms for Jira** (`com.intenso.jira.plugin.dynamic-forms`), by Deviniti, chosen on 2026-12-13. After
     Default Values, the most installed Data Center app not yet supported was Dynamic Forms (2,343) on Jira, ahead of
     Elements Copy & Sync (2,290) and, on Confluence, Viewtracker (2,229). Dynamic Forms keeps its own data: for each
     context of its select lists, checkboxes and radio buttons, which fields each option shows and makes required, and
     which tabs of the issue screen each option of a linked field shows. Agents are asked why a field appeared,
     disappeared or became required on a screen. Its REST API takes the signed-in Jira user, so a personal access token
     works; the rules are for Jira administrators, as on the app's administration pages. The next on Jira are Elements
     Copy & Sync (2,290) and BigPicture Enterprise (2,212); on Confluence, Viewtracker (2,229) and Markdown for
     Confluence (2,169), not yet checked.
     - [x] Read: the app's fields, and, for administrators, which fields and tabs each option shows and requires, how
       the rules chain, and the rules the app's own check finds broken
     - [ ] Read: the options mapper's rules, and the secured select lists' and hidden fields' settings
     - [ ] Write: change rules (opt-in), which the app does only in its administration pages
   - **Elements Copy & Sync** (`com.valiantys.jira.plugins.exocet.jira-plugin-exocet-pro`), by Elements, chosen on
     2026-12-14. After Dynamic Forms, the most installed Data Center app not yet supported was Elements Copy & Sync
     (2,290) on Jira, ahead of Viewtracker (2,229) on Confluence. It keeps its own data: the operations that copy an
     issue into another issue, in this Jira or another, or into a Confluence page, with who may run them and where, the
     synchronisations that keep linked issues alike, their field and page mappings, and the data panels. Agents are
     asked why an issue was copied where it was, or why a field or comment changed on a linked issue, which Jira's own
     data can't say. Its REST API takes the signed-in Jira user, so a personal access token works; the configuration
     is for Jira administrators, as on the app's administration pages. The next on Confluence are Viewtracker (2,229)
     and Markdown for Confluence (2,169); on Jira, BigPicture Enterprise (2,212) and Risk Register (2,147), not yet
     checked.
     - [x] Read: for administrators, the operations with their targets, activation and mappings, the synchronisations,
       the field and page mappings, and the data panels
     - [ ] Read: the global operations settings, and the issues and pages a data panel lists on an issue
     - [ ] Write: run an operation, link issues from a data panel, and change the configuration (opt-in)
   - **Viewtracker** (`ch.bitvoodoo.confluence.plugins.viewtracker`), by bitvoodoo, chosen on 2026-12-14. After Elements
     Copy & Sync, the most installed Data Center app not yet supported was Viewtracker (2,224) on Confluence, ahead of
     BigPicture Enterprise (2,196) on Jira. It keeps its own data: each view of a page, blog post and attachment with
     the time spent reading, searches, and the figures its reports are built from, which agents are asked about when
     they check whether a page is read, which pages of a space are busiest, or how a space has grown. Its REST API,
     which bitvoodoo documents in a Swagger file shipped with the app, takes the signed-in Confluence user, so a
     personal access token works. Who viewed what is personal data, so the first phase gives counts only. The next on
     Jira are BigPicture Enterprise (2,196) and Risk Register (2,148); on Confluence, Markdown for Confluence (2,173),
     not yet checked.
     - [x] Read: a page's views, unique viewers, edits, contributors, comments, likes, watches and average view time,
       and a space's status, activity, busiest pages and timeline
     - [ ] Read: who viewed a page, where the app's privacy settings allow it
     - [ ] Read: instance reports, for those with Viewtracker's global report permission, and attachment and search
       analytics
     - [ ] Write: none planned: Viewtracker's tracking, privacy and exclusion settings stay with its administrators
   - **Risk Register** (`com.projectbalm.riskregister.riskregister-jira`), by ProjectBalm, chosen on 2026-12-15. After
     Viewtracker, the most installed Data Center apps not yet supported were BigPicture Enterprise (2,196) on Jira and
     Markdown for Confluence (2,173) on Confluence, then Risk Register (2,148) on Jira. BigPicture Enterprise 8.70.11.7
     was checked: it is a separate plugin, `softwareplant.bigpictureenterprise`, that adds licensing, diagnostics,
     snapshots and other platform services to BigPicture, and its own tables hold only those settings; the portfolio
     data it shows is BigPicture's, which BigPicture's tools already read. Markdown for Confluence 3.8.14 was checked:
     its macros render Markdown from the page, an attachment or a URL, and its only REST resource sets up the profiles
     that let a macro reach a URL, so it keeps no data an agent would read. Risk Register keeps its own data: the risk
     models that score risks, with their probability and impact scales, levels of risk, matrix and the projects they
     apply to. Agents are asked which risks in a project are high and why, which Jira's own data can't say, as it holds
     only the options picked on each issue. Its REST API takes the signed-in Jira user, so a personal access token
     works. The next on Jira are Timetracker (2,137) and Reports and Timesheets (2,102); on Confluence, Mermaid Charts
     & Diagrams (2,122) and Optics (2,099), not yet checked.
     - [x] Read: the risk models with their scales, levels and matrix, and a project's or issue's risks with their
       inherent and residual level of risk, treatment and plans
     - [ ] Read: the risk registers' per-project settings, and a model's health report
     - [ ] Write: assess a risk and change models (opt-in)
   - **Timetracker** (`org.everit.jira.timetracker.plugin`), by STAGIL by catworkx, chosen on 2026-12-15. After Risk
     Register, the most installed Data Center app not yet supported was Timetracker (2,134) on Jira, ahead of Mermaid
     Charts & Diagrams (2,122) on Confluence. It keeps its own data beside Jira's worklogs: the worklog attributes people
     pick for each worklog, saved report filters, cost rates and its permission settings. Agents are asked how much time
     went where, by person, project or attribute such as Billable, and Jira's own API has no attributes to give.
     Its REST API takes the signed-in Jira user, so a personal access token works. Another person's time is personal,
     so the tools return only the worklogs both the app's reports and Jira show the caller. The next are Mermaid Charts
     & Diagrams (2,122) and Optics (2,098) on Confluence, and Reports and Timesheets (2,104) and Capture for Jira (2,083)
     on Jira, not yet checked.
     - [x] Read: the work logged in a date range with its attributes, one worklog by id, and the attributes people may
       pick
     - [ ] Read: saved report filters, and the summary and cost reports, where the app's own permissions allow them
     - [ ] Write: log and change work with attributes (opt-in)
   - **Reports and Timesheets for Jira** (`com.kaanha.reports`), by Appfire (formerly Kaanha), chosen on 2026-12-16.
     After Timetracker, the most installed Data Center app not yet supported was Mermaid Charts & Diagrams (2,122) on
     Confluence, then Reports and Timesheets (2,104) on Jira. Mermaid Charts & Diagrams 1.2.15 was checked: its macro
     keeps each diagram's Mermaid text in its body, in the page's storage format that the Confluence server already
     reads, and its only REST route renders the editor's preview, so it keeps no data of its own. Reports and Timesheets
     keeps its own data: saved and shared reports, teams, and timesheets with their approval status. Agents are asked
     which reports someone has and which timesheets wait for their approval, which Jira's own API can't say. Its REST
     API takes the signed-in Jira user, so a personal access token works; it doesn't check the groups the app's settings
     open it to, so the tools do. The next are Optics (2,098) on Confluence and Capture for Jira (2,083), not yet
     checked.
     - [x] Read: the caller's saved and shared reports, their teams, and the timesheets waiting for their approval or
       already decided
     - [ ] Read: a report's results, the caller's own timesheets, timers and non-project time
     - [ ] Write: submit, approve and reject timesheets, and save and share reports (opt-in)
   - **Capture for Jira** (`com.atlassian.bonfire.plugin`), by Atlassian, chosen on 2026-12-16. After Reports and
     Timesheets, the most installed Data Center app not yet supported was Optics (2,097) on Confluence, then Capture for
     Jira (2,083) on Jira. Optics 1.0.18.1, by Caelor, was checked: its three macros, cards, buttons and panels, keep
     their content in the page's storage format that the Confluence server already reads, and its only REST resource
     looks up icons, so it keeps no data of its own. Capture for Jira keeps its own data: exploratory test sessions with
     their notes, participants and the issues raised in them. Agents are asked what a test session found and which
     sessions are still open, which Jira's own API can't say, as it holds only the raised issues. Its REST API takes the
     signed-in Jira user, so a personal access token works. The next are Gantt Chart Planner for Confluence (2,068) and
     Navitabs (2,055) on Confluence, and Event Calendar for Jira (2,007) and QMetry Test Management (2,006) on Jira, not
     yet checked.
     - [x] Read: test sessions by project, assignee, status or name, and one session with its notes, participants, the
       issues it tests and the issues raised in it
     - [ ] Read: session templates and the caller's variables
     - [ ] Write: create, start, pause and complete sessions, and add notes (opt-in)
   - **Event Calendar for Jira** (`aldeva.app.jira.team.calendar`), by Aldeva Digital, chosen on 2026-12-17. After
     Capture for Jira, the most installed Data Center apps not yet supported were Gantt Chart Planner for Confluence
     (2,068) and Navitabs (2,055) on Confluence, then Event Calendar for Jira (2,007) on Jira. Gantt Chart Planner 1.3.2,
     by Ricksoft, was checked: it saves each chart as an attachment on its page, which the Confluence server already
     reads, and its REST resources only save that attachment, list application links, pass requests on to Jira and
     convert Microsoft Project files, so it keeps no tables and has no route that reads a chart. Navitabs 6.2.0, by
     bitvoodoo, was checked: its tab macros keep their content in the page's storage format, and it has no REST module
     and no tables, so it keeps no data of its own. Event Calendar for Jira keeps its own data: personal and team
     calendars, their events and who takes part. Agents are asked who is out of office and what is planned for a team,
     which Jira's own API can't say. It has no REST API, but the Jira web actions its page calls answer JSON and take
     the signed-in Jira user, so a personal access token should work (not yet checked live); the ones that read events
     check nothing, so the tools keep to the calendars the app lists for the caller. The next is QMetry Test
     Management (2,006) on Jira, not yet checked.
     - [x] Read: the calendars the caller can see, their events between two days by type or title, and one event with
       its participants
     - [ ] Read: the calendars the caller subscribed to
     - [ ] Write: create, move and delete events, and answer invitations (opt-in)
   - **QMetry Test Management for Jira** (`com.infostretch.QmetryTestManager`), by QMetry, chosen on 2026-12-17. After
     Event Calendar for Jira, it was the most installed Data Center app not yet supported or passed over (2,001
     installs). It keeps its own data: versioned test cases with their steps, test cycles with each test case's
     latest execution, and test plans. Agents are asked which test cases cover a feature, what a test case's steps are
     and how a test cycle is going, which Jira's own API can't say. Its documented Open API also needs an API key that
     QMetry issues, which a Jira token can't replace, but the same resources are served to its own pages under another
     path that takes the signed-in Jira user, so a personal access token works there. It checks its own permissions
     only in projects where they're switched on, so the tools check Browse projects in Jira themselves. The next are
     Copy Page Tree (1,999) on Confluence, then Easy Templates for Jira (1,973), SIL Engine (1,964) and Elements
     Spreadsheet (1,960), not yet checked.
     - [x] Read: the projects QMetry is on for, test cases by text with their steps, and test cycles by text with
       their test cases' latest results
     - [ ] Read: test plans, folders, executions with their step results, and linked requirements and defects
     - [ ] Write: create and change test cases and cycles, and record execution results (opt-in)
   - **Easy Templates for Jira** (`com.appliger.jira.templates`), by AppLiger, chosen on 2026-12-18. After QMetry Test
     Management, the most installed Data Center apps not yet supported or passed over were Copy Page Tree (1,999) on
     Confluence and Easy Templates for Jira (1,974). Copy Page Tree 2.6.76, by Appfire, was checked: its REST resource
     copies and deletes a page with its descendants, and its only reads report the progress of a copy or delete the
     caller started, by the task id the copy returns. It keeps those tasks and its settings in its own tables but has no
     route that lists or reads them, so it has nothing to read that Confluence's own API doesn't, and what it does is
     write. Easy Templates keeps its own data: issue templates that create a tree of issues with the values each one
     fills in, and the variables they ask for. Agents are asked which template to use for an onboarding or a release
     and what it will create, which Jira's own API can't say. Its storage API takes the signed-in Jira user, so a
     personal access token works, and checks nothing else, so the tools keep to the templates the app offers in
     projects the caller may browse. The next are SIL Engine (1,964) and Elements Spreadsheet (1,960) on Jira, not yet
     checked.
     - [x] Read: the templates, optionally those offered in a project, and one template with its variables and the
       tree of issues it creates with their values
     - [ ] Write: create issues from a template, filling in its variables (opt-in)
     - [ ] Write: create, change and delete templates (opt-in)
   - **SIL Engine** (`com.keplerrominfo.jira.plugins.commons`), by Appfire, chosen on 2026-12-18. After Easy Templates,
     it was the most installed Data Center app not yet supported or passed over (1,948 installs). It keeps its own
     data: the SIL Manager's script files, the documentation of the SIL language's routines, custom field aliases, and
     an index of where its scripts use each field. Agents are asked what a SIL script does, how a routine is called and
     which scripts use a custom field before it is changed, which Jira's own API can't say. Its REST routes take the
     signed-in Jira user, so a personal access token works, and answer only Jira administrators, which the app checks
     itself. Power Scripts' listeners and scheduled jobs are kept by Power Scripts, a separate app. The next is Elements
     Spreadsheet (1,960) on Jira, not yet checked.
     - [x] Read: the SIL Manager's script files, the documentation of each routine, custom field aliases, and where
       scripts use a field
     - [x] Read: Power Scripts' listeners, scheduled jobs and other integration points, by Power Scripts' own tools,
       added on 2026-12-25 (see its entry below)
     - [ ] Write: save, move and delete script files, and run scripts, off unless their own setting turns them on
       (opt-in)
   - **Elements Spreadsheet** (`com.valiantys.spreadsheets`), by Elements, chosen on 2026-12-19. After SIL Engine, it
     was the most installed Data Center app not yet supported or passed over (1,957 installs). It is a Confluence app,
     not a Jira one as the entries above said. It keeps its own data: spreadsheets with formulas, lists, comments and
     mentions, each kept as a file attached to the page that shows it, in the app's own format. Agents are asked what
     a budget, tracker or plan kept in a spreadsheet on a page says, which Confluence's own API can't say: the page
     holds only the macro. Its REST routes take the signed-in Confluence user, so a personal access token works, and
     the tools check with Confluence that the reader may see each page before asking the app. The next are Agile
     Reports & Gadgets (1,949) on Jira and Handy Macros for Confluence (1,935), not yet checked.
     - [x] Read: the pages that show a spreadsheet, a page's spreadsheets, and a sheet's rows as the page shows them
       or as stored cells and formulas
     - [ ] Read: comments, and the spreadsheets of page templates
     - [ ] Write: save cells and sheets, and import Excel files (opt-in)
   - **Handy Macros for Confluence** (`com.stiltsoft.confluence.handy.macros`), by Stiltsoft, chosen on 2026-12-19.
     After Elements Spreadsheet, the most installed Data Center apps not yet supported or passed over were Agile
     Reports & Gadgets (1,939) on Jira, Auto Unapprove for Bitbucket Data Center (1,929) and Handy Macros for
     Confluence (1,928). Agile Reports & Gadgets 9.8.0, by Broken Build, was checked: its tables keep only saved
     reports' settings, who may see them and sets of boards, and it works out every metric in the browser from Jira's
     own data, as Agile Velocity Chart Gadget, by the same vendor, does, so it has nothing to read that Jira's own API
     doesn't. Auto Unapprove 8.0.0, by Atlassian, marks reviewers as unapproved when a pull request is updated, and
     keeps only whether that is on for a repository, a project or every repository, which it adds to Bitbucket's own
     pull request settings. Handy Macros keeps its own data: each page's status, the value of each Handy Status macro,
     which readers change on the page as they view it, and the history of both, with who changed what and when.
     Agents are asked which pages are approved or still in review and who changed a status, which Confluence's own API
     can't say: a page holds only the macro's id. Its REST routes take the signed-in Confluence user, so a personal
     access token works, and the tools check with Confluence that the reader may see each page, and a space they name,
     before asking the app. The next are Source Editor for Confluence (1,927) and Requirements & Test Management for
     Jira (1,925), not yet checked.
     - [x] Read: pages by their page status or a Handy Status value, a page's statuses, the history of each, and the
       status sets
     - [ ] Read: Handy Reminder macros, and the changes between page versions the app keeps
     - [ ] Write: set a page's status and a Handy Status value (opt-in)
   - **Requirements & Test Management for Jira** (`com.deviniti.atlassian.apps.rtm`), by Deviniti, chosen on
     2026-12-20. After Handy Macros, the most installed Data Center apps not yet supported or passed over were Source
     Editor for Confluence (1,927) and Requirements & Test Management (1,925). Source Editor 5.1.0, by Appfire, was
     checked: it keeps no data of its own, and its REST routes only convert a page's body between the storage format
     and the editor's, both POSTs, while Confluence's own API already gives the storage format, so it has nothing to
     read. Requirements & Test Management keeps its own data: which test cases cover a requirement, test steps, test
     plans, and test case executions with their results, steps' results and defects, filed in folder trees by
     project. Agents are asked which requirements are covered and what a test run found, which Jira's own API can't
     say. Its automation API takes the signed-in Jira user, so a personal access token should work, and the tools
     check with Jira what the app doesn't: the project of a tree, the issues it links, and a test case execution's
     test case and test execution. The next are Canned Responses Pro Templates for Jira (1,920) and Countdown Timer for
     Confluence (1,896), not yet checked.
     - [x] Read: a project's folder trees, requirements with the test cases covering them, test cases with their
       steps, test plans, and test executions and test case executions with their results
     - [ ] Read: defects on their own, a test case's executions, and comments on test case executions
     - [ ] Write: create test cases and executions, and save results (opt-in)
   - **Canned Responses Pro Templates for Jira** (`com.spartez.jira.plugins.commenttemplates`), by Appfire, chosen on
     2026-12-20. After Requirements & Test Management, it was the most installed Data Center app not yet supported or
     passed over (1,920 installs). It keeps its own data: reply templates, personal, global and kept to projects, which
     agents are asked to find and use when they answer on an issue, and which Jira's own API can't give. Its REST
     routes take the signed-in Jira user, so a personal access token works. The tools ask Jira whether the caller may
     browse a project before asking the app about it, and read a template's text only when the app lists that template
     for the caller. The next is Countdown Timer for Confluence (1,896), not yet checked.
     - [x] Read: the templates offered to you, your own, the global ones and a project's, and a template's text
     - [ ] Read: a template filled in for an issue, and who may use templates in a project
     - [ ] Write: create, change and delete templates (opt-in)
   - **ESU - Progress Bars, Budget & Hierarchy Sum-Up** (`aptis.plugins.epicSumUp`), by APTIS, chosen on 2026-12-21.
     After Canned Responses, the most installed Data Center apps not yet supported or passed over were Countdown Timer
     for Confluence (1,896) and ESU (1,895). Countdown Timer for Confluence 2.0.2, by Akeles Consulting, was checked:
     it keeps no data of its own worth reading, only a macro whose settings are in the page's storage format, which
     Confluence's own API already gives, and four global settings of its admin screen. ESU computes on the server what
     agents are asked about an epic or initiative: how much time is spent and left, how many story points are done,
     how the budget stands, and which issues its hierarchy covers, which Jira's own API can't sum. Its REST routes take
     the signed-in Jira user, so a personal access token works. The tools ask Jira whether the caller may see the issue
     before asking the app about it, and name an issue of the hierarchy only when Jira's search finds it. The next are
     Composition Tabs for Confluence (1,891) and Agile User Story Map, Portfolio Roadmaps & Persona for Jira (1,861),
     not yet checked.
     - [x] Read: an issue's sums up its hierarchy, and the issues the hierarchy covers
     - [ ] Read: sums for chosen fields only, and the app's settings for a project
     - [ ] Write: change values and log work from the hierarchy (opt-in)
   - **Agile User Story Map, Portfolio Roadmaps & Persona for Jira** (`com.devsamurai.plugin.jira.story-mapping`), by
     DevSamurai, chosen on 2026-12-21. After ESU, the most installed Data Center apps not yet supported or passed over
     were Composition Tabs for Confluence (1,890) and Agile User Story Map (1,856). Composition Tabs 7.0.3, by Appfire,
     was checked: it keeps no data of its own worth reading, only macros for tabs, cards, toggles and banners whose
     content is in the page's storage format, which Confluence's own API already gives, and it serves no REST routes.
     Agile User Story Map keeps its own data: a project's story map goals, the personas they serve, milestones and
     notes, and which epics and stories sit on each goal, which agents are asked to summarize when planning a release
     and which Jira's own API can't give. Its plugin servlets take the signed-in Jira user, so a personal access token
     works. The tools ask Jira whether the caller may browse a project before asking the app about it, and find a
     goal's issues with Jira's search as the caller. The next are ConfiForms for Confluence (1,816) and easeRequirements
     for Jira (1,802), not yet checked.
     - [x] Read: a project's goals and the issues on each, its personas, milestones and notes
     - [ ] Read: story maps of agile boards, finding goals across projects, and portfolio boards and their roadmaps
     - [ ] Write: create and rank goals, place issues on them, and add personas, milestones and notes (opt-in)
   - **ConfiForms for Confluence** (`com.vertuna.confluence.plugins.confiforms`), by Vertuna, chosen on 2026-12-22.
     After Agile User Story Map, it was the most installed Data Center app not yet supported or passed over (1,816
     installs). It keeps its own data: the entries of forms defined on pages, such as requests, registrations,
     inventories and small databases, with who owns each, which agents are asked to search, count and summarize, and
     which Confluence's own API can't give: the page holds only the form's definition. Its REST routes take the
     signed-in Confluence user, so a personal access token works, and apply the form's own rules: who its admins are,
     whether others may read its entries, whether people see only their own, and which fields each person sees. The
     tools check with Confluence that the reader may see the page before asking the app, read only the forms a page
     defines, and leave out passwords, files and references they can't check. The next are easeRequirements for Jira
     (1,802) and Jira Command Line Interface (CLI) (1,776), not yet checked.
     - [x] Read: the pages that define a form, a page's forms and who may read their entries, a form's fields, and its
       entries, searched, filtered and sorted, or one by id
     - [ ] Read: comment fields, files and attachments, and a form's views with their own filters
     - [ ] Write: create, change and delete entries (opt-in)
   - **easeRequirements - Requirements Management for Jira** (`com.easesolutions.jira.plugins.requirements`), by ease
     solutions, chosen on 2026-12-22. After ConfiForms, it was the most installed Data Center app not yet supported or
     passed over (1,798 installs). It keeps its own data: a project's requirements tree of folders, which can file
     issues of other projects, the child requirements nested below issues, and baselines that freeze the tree's issues
     with their fields, which agents are asked to walk, trace and compare, and which Jira's own API can't give. Its
     documented REST API takes the signed-in Jira user, so a personal access token works. The tools ask Jira whether
     the caller may browse a project before asking the app about it, and name an issue only when Jira's search finds
     it for them. The next are Jira Command Line Interface (CLI) (1,779) and Open API Documentation for Confluence
     (1,764), not yet checked.
     - [x] Read: the projects it is on for, a project's tree or a folder of it, child requirements, where an issue
       sits in the trees, and baselines with the issues they froze
     - [ ] Read: coverage views and their data, suspect links, an issue's revisions, and comparing baselines
     - [ ] Write: create and move folders, file issues and child requirements, and take baselines (opt-in)
   - **Open API Documentation for Confluence** (`net.oharagroup.confluence.plugins.confluence-open-api`), by O'Hara
     Group, chosen on 2026-12-23. After easeRequirements, the most installed Data Center apps not yet supported or
     passed over were Jira Command Line Interface (CLI) (1,779) and Open API Documentation for Confluence (1,763). Jira
     Command Line Interface 13.0.0, by Appfire, was checked: its plugin keeps no data of its own worth reading, only
     licence checks for Appfire's command-line client and one setting, and the client works through Jira's own REST
     API. Open API Documentation keeps no data of its own either: each description is written into its macro's body on
     the page, or fetched by the reader's browser from a URL, as with Open API (Swagger) Integration, passed over on
     2026-12-11. It was taken all the same, as draw.io and Gliffy were, whose diagrams are page attachments the
     Confluence server can already download: a description is often thousands of lines of JSON in one macro, which an
     agent can only use when the tools summarize it, page through its operations and read one operation or schema at a
     time, and agents are asked what an endpoint takes and returns. The tools read the page through Confluence as the
     caller and never fetch a URL. The next are ikuTeam Files (1,738), Easy Dropdown Menu (1,727) and Agile Poker for
     Jira (1,723), not yet checked.
     - [x] Read: the pages that show a description, a page's descriptions, one's summary and operations, an operation
       with its parameters, request body and responses, and a schema
     - [x] Read: descriptions written in YAML, with the `yaml` package, added on 2026-12-23
     - [x] Write: replace the description a page's macro holds, saving a new version of the page, off by default like
       the other writes. The user asked for it on 2026-12-23, so a company can keep the description on its page in
       step with its API from a scheduled job; added the same day. The next are ikuTeam Files (1,738), then Easy
       Dropdown Menu (1,727) and Agile Poker for Jira (1,723), not yet checked
     - [ ] Read: descriptions attached to a page that a macro names by URL
   - **Easy Dropdown Menu** (`eps.focuspro.EasyDropdownMenu`), by EPS Software Engineering, chosen on 2026-12-24.
     After Open API Documentation, the most installed Data Center apps not yet supported or passed over were ikuTeam
     Files (1,738) and Easy Dropdown Menu (1,727). ikuTeam Files 5.0.5 for Confluence and 3.0.2 for Jira, by ikuTeam,
     were checked: the files live in Dropbox, Box, SharePoint, OneDrive, Google Drive or Egnyte, and the app's own
     routes refuse any call without a token its pages issue to the browser, so a personal access token can't use them.
     Easy Dropdown Menu keeps its own data: the option sets its menus choose from, kept for everyone or for a space,
     and the history of their changes, which agents are asked to list and explain, and the options chosen on pages,
     which agents are asked to find pages by and which the app indexes for CQL. Its REST routes take the signed-in
     Confluence user, so a personal access token works, but check only that the caller is signed in. The tools ask
     Confluence whether the reader may see a space before asking the app about it, read a set's history only once the
     app lists the set there, and find pages with Confluence's own search. The next are Agile Poker for Jira (1,723)
     and the apps after it, not yet checked.
     - [x] Read: pages by the options chosen in their menus, the option sets kept for everyone or for a space, a set's
       options, and its history with people by display name
     - [ ] Read: the pages that use a set, once each can be checked with Confluence
     - [ ] Write: choose options on a page, and change sets (opt-in)
   - **Agile Poker for Jira - Planning & Estimation** (`com.spartez.jira.plugins.jiraplanningpoker`), by Appfire
     (formerly Spartez), chosen on 2026-12-24. After Easy Dropdown Menu, it was the most installed Data Center app not
     yet supported or passed over (1,712 installs). It keeps its own data: estimation sessions on a board's issues,
     interactive, scoped and asynchronous, with their participants and scrum masters, every vote and comment in each
     round, the reference issues a session compares against, and each board's deck, which agents are asked to sum up
     after a refinement and to explain an estimate by. It isn't Planning Poker, the other Appfire estimation app
     supported above. Versions 6, for Jira 11, and 5, for Jira 10, have the same routes, and each takes the signed-in
     Jira user, so a personal access token works. The tools ask Jira Software whether the caller may see a session's
     board first, rely on the app's own check for private sessions, name an issue only when Jira's search finds it, and
     give votes and comments only once a round has ended. The next are Power Scripts - Jira Workflow Automation
     (1,709), whose listeners and scheduled jobs the SIL Engine entry above leaves open, Tricentis qTest Integration for
     Jira (1,672) and Slack for Jira Data Center (1,657), not yet checked.
     - [x] Read: a board's sessions and settings, a session's participants and reference issues, and its rounds with
       how many voted and, once each has ended, every vote and comment by display name
     - [ ] Read: the live state of an interactive or scoped session, once it can be read without a GET that writes
     - [ ] Write: create, close and reopen sessions, and vote (opt-in)
   - **Power Scripts - Jira Workflow Automation** (`com.keplerrominfo.jira.plugins.jjupin`), by Appfire, formerly
     cPrime, chosen on 2026-12-25. After Agile Poker, it was the most installed Data Center app not yet supported or
     passed over (1,709 installs). SIL Engine, supported above, is the language and the SIL Manager's files; Power
     Scripts keeps its own data on top: where each script runs, in listeners on Jira events, scheduled jobs, issue
     panels, Live Fields, the startup and shutdown scripts and workflow functions. Agents are asked what runs when an
     issue is created or moved, which job touched an issue overnight, and which scripts a workflow runs before it is
     changed, which neither Jira's own API nor SIL Engine's tools can say. Its REST routes take the signed-in Jira user,
     so a personal access token works, and answer only Jira administrators, which the app checks itself, so the tools
     are offered to administrators only. The tools never call the four GETs that reorder listeners, never ask the
     workflow report to load or check a script, and count a job's arguments without giving them. The next are Tricentis
     qTest Integration for Jira (1,672) and Slack for Jira Data Center (1,657), not yet checked.
     - [x] Read: an overview, the listeners, the scheduled jobs with one job's cron expression or interval, the issue
       panels, the Live Fields, and a project's workflow for an issue type with the SIL scripts its transitions run
     - [ ] Read: the SIL JQL limits per group, and version 7 for Jira 10, once checked
     - [ ] Write: create, change, reorder and delete listeners, jobs, panels and Live Fields (opt-in)
   - **Slack for Jira Data Center** (`com.atlassian.jira.plugins.jira-slack-server-integration-plugin`), by
     Atlassian, chosen on 2026-12-25. After Power Scripts, the most installed Data Center apps not yet supported or
     passed over were Tricentis qTest Integration for Jira (1,671) and Slack for Jira Data Center (1,646). Tricentis
     qTest Integration for Jira 2026.2.0 was checked: its plugin keeps no data of its own worth reading, only the
     connection to qTest Manager, whose test runs it shows in an issue panel framed from qTest with a token signed by
     the plugin, and a read-only field Jira's own API already reads; the test data lives in qTest. Slack for Jira keeps
     its own data: every Slack message that mentions an issue, with its channel and author, and the channel dedicated to
     each issue, which agents are asked about when they catch up on an issue or look for where it was discussed, and
     which Jira's own API can't give. Its REST routes take the signed-in Jira user, so a personal access token works,
     check that the caller may browse the issue, and read each mention's channel from Slack with the caller's own linked
     Slack account. The tools read the issue through Jira first, and give a private dedicated channel's name only when
     the caller's Slack account can open it. The next are Enterprise Mail Handler for Jira (JEMH) (1,657), Automated
     Release Notes & Reports for Jira (1,641) and Project Configurator for Jira (1,638), not yet checked.
     - [x] Read: the Slack messages that mention an issue, in the channels Slack shows the caller, an issue's dedicated
       channel, and the linked workspaces
     - [ ] Read: the channels each project notifies, once the app serves them other than as its settings page's HTML
     - [ ] Write: assign an issue's channel and change notifications (opt-in)
   - **Enterprise Mail Handler for Jira (JEMH)** (`com.javahollic.jira.jemh-ui`), by The Plugin People, chosen on
     2026-12-26. After Slack for Jira, it was the most installed Data Center app not yet supported or passed over
     (1,645 installs). It keeps its own data: an audit of every mail it turned into issues and comments, with what it
     did with each and why it held or rejected one, and the profiles that decide it, which agents are asked about when
     a customer's mail never became an issue, and which Jira's own API can't give. Its REST routes take the signed-in
     Jira user, so a personal access token works. Its status and profiles answer system administrators and the Jira
     administrators it allows, so those tools are offered to administrators only; its project audit also answers the
     project's administrators, and the tool names only the issues the caller may browse. Senders, subjects and the mail
     itself are never given. The next are Automated Release Notes & Reports for Jira (1,641) and Project Configurator
     for Jira (1,638), not yet checked.
     - [x] Read: the processing status, the profiles, and a project's audited mail with its outcome and issues
     - [ ] Read: each profile's project mappings and rules, and the audit of all projects' mail at once, once JEMH's
       routes for them are confirmed to answer a personal access token
     - [ ] Read: the mail JEMH sent and its notification history
     - [ ] Write: reprocess held or rejected mail, and change profiles (opt-in)
   - **Automated Release Notes & Reports for Jira** (`amoeboids.releasenotes`), by Amoeboids, chosen on 2026-12-26.
     After JEMH, it was the next app on this roadmap (1,636 installs). It keeps its own data: each project's rules for
     building and sending release notes, the templates they use, and a log of what each run built, sent or failed to
     send, which agents are asked about when release notes didn't go out or went to the wrong place, and which Jira's
     own API can't give. Its REST routes take the signed-in Jira user, so a personal access token works, and check the
     project themselves: the caller must be able to browse it and hold the app's project permission or Administer
     Projects. The tools ask Jira first whether the caller may browse the project, keep to that project, and name a
     highlighted issue only when the caller may browse it. Mail addresses, endpoints, tokens, webhook URLs and channel
     ids are never given, and nothing is built, sent or run. The next are Requirement Yogi for Confluence (1,638) and
     Project Configurator for Jira (1,613), then Google Drive Connector in Jira (1,592), not yet checked.
     - [x] Read: a project's rules with their triggers and actions, the templates it can use, and the log of its
       rules' runs
     - [ ] Read: cross-project rules and templates, and the custom variables and release page
     - [ ] Write: change, copy and delete rules and templates (opt-in). Building, running and sending release notes
       stay out
   - **Requirement Yogi - Requirements Management for Confluence** (`com.playsql.requirementyogi`), by Requirement
     Yogi, chosen on 2026-12-27. After Automated Release Notes, it was the next app on this roadmap (1,638 installs).
     It keeps its own data: the requirements written on pages or imported from attached files, indexed with their
     properties, the pages that refer to them, the Jira issues linked to them and their dependencies, and baselines
     that freeze a space's requirements, which agents are asked to find, trace and compare, and which Confluence's own
     API can't give. Its documented REST API takes the signed-in Confluence user, so a personal access token works, and
     checks that the caller may view the space, but not a page's own restrictions. The tools ask Confluence whether
     the reader may see the space before asking the app about it, and name a requirement, a page that refers to it or
     a dependency only when Confluence's search finds its page for them; Jira issues are given by key only. The next
     are Project Configurator for Jira (1,613), then Google Drive Connector in Jira (1,592), not yet checked.
     - [x] Read: a space's requirements by the app's search, now or in a baseline, one requirement with its
       properties, referring pages, Jira issue keys and dependencies, and a space's baselines
     - [ ] Read: test results, a requirement's history, baseline comparisons and traceability reports
     - [ ] Write: create and change requirements, and freeze baselines (opt-in)
   - **Project Configurator for Jira** (`com.awnaba.projectconfigurator.projectconfigurator`), by Appfire, chosen on
     2026-12-27. After Requirement Yogi, it was the next app on this roadmap (1,579 installs). It keeps its own data: a
     history of every configuration export and import it ran, with who ran it, when and with what result, and the
     export and import settings saved for reuse, which agents are asked about when a project's configuration changed
     after a migration or an import failed, and which Jira's own API can't give. Its REST routes take the signed-in Jira
     user, so a personal access token works, and its filter answers system administrators only, so the tools are
     offered to them only. A project an export setting names is given only when Jira lists it for the caller. Paths on
     the server and usernames are never given, and nothing is exported, imported or simulated. The next is Google
     Drive Connector in Jira (1,592), not yet checked.
     - [x] Read: the history of exports and imports, and the saved export and import settings
     - [ ] Read: the summary and trace a run kept, once they can be read without the paths on the server they hold
     - [ ] Write: save and delete export and import settings (opt-in). Exports, imports and simulations stay out
   - **Passed over on 2026-12-28.** After Project Configurator, the most installed Data Center apps not yet supported
     or passed over were Google Drive Connector in Jira (1,591), SharePoint Connector for Confluence (1,586) and Page
     Approval for Confluence (1,560), and all three were passed over:
     - Google Drive Connector in Jira 3.0.2 (`team-files-office-google-drive-365-for-jira`, build 1001858), by
       ikuTeam, is built like ikuTeam Files: its servlets are its only API, and its filter refuses any call without a
       token its own pages issue to the browser, so a personal access token can't use them. The files stay in Google
       Drive.
     - SharePoint Connector for Confluence 3.0.8 (`de.communardo.confluence.plugins.csi`, build 1011921), by
       Elevatic, is two page macros that show SharePoint documents and lists, signed in to Microsoft in the browser,
       with no REST API or tables of its own.
     - Page Approval for Confluence 8.0.3 (`net.customware.confluence.plugin.pageapproval`, build 4002002620), by
       Appfire, keeps who approved a page as the page's own text properties, which no REST API gives, and labels
       approved and unapproved pages `pageapproval-approved` and `pageapproval-unapproved`, which Confluence's search
       already finds by label. Its one REST route builds a CSV report and attaches it to a page.

     ikuTeam's SharePoint Connector in Confluence (1,518), Google Drive Connector in Confluence (1,493) and SharePoint
     Connector in Jira (1,399) look built the same way, not yet checked. The next were Clone Plus for Jira (1,544),
     Table Enhancer for Confluence (1,544) and Capacity Tracker (1,539).
   - **Capacity Tracker** (`capacity-tracker-plugin`), by Inprowiser Engineering, chosen on 2026-12-28. The two apps
     before it were passed over:
     - Clone Plus for Jira 8.0.11 (`org.swift.jira.clone-plus`, build 1002630), by Appfire, has no REST API or tables
       of its own: it clones issues from its own pages and keeps its settings as text in Jira, so its one useful action
       is a write and it keeps nothing to read.
     - Table Enhancer for Confluence 5.1.1 (`com.tngtech.confluence.plugins.tableenhancer`, build 500100101), by TNG,
       is one page macro that sorts and filters a page's tables in the browser, and keeps nothing.

     Capacity Tracker (1,539 installs) keeps its own data: each board's capacity settings, capacity templates and
     multi-project reports, from which it reports how much work each person on a board has left in its sprints or
     versions against the time they have, which agents are asked about when planning a sprint, and which Jira's own
     API can't give. Its REST routes take the signed-in Jira user, so a personal access token works. It checks its own
     permissions only when an administrator turns them on, so the tools ask Jira Software whether the caller may see a
     board first, name issues only when Jira's search finds them, name a multi-project report's boards and projects
     only when Jira shows them, and read templates, which name people from across Jira, for Jira administrators only.
     People are named by display name only. The next are Excel-like Tables for Confluence (1,525), QAlity Plus - Test
     Management for Jira (1,522) and My Requests Extension for Jira Service Management (1,482), not yet checked.
     - [x] Read: a board's capacity report for its active and future sprints or versions, the multi-project reports
       saved, and the capacity templates
     - [ ] Read: the one-sprint report, once it can be read without saving the board's settings, and people's days off
     - [ ] Write: save a board's capacities, templates and multi-project reports (opt-in)
   - **Excel-like Tables for Confluence** (`com.ricksoft-inc.plugins.excel-like-tables-for-confluence`), by Ricksoft,
     chosen on 2026-12-28. After Capacity Tracker, it was the next app on this roadmap (1,524 installs). It keeps its
     own data: spreadsheet tables on pages, with their sheets, cells, formulas and links, which agents are asked to read
     and sum up, and which Confluence's own API gives only as a raw SpreadJS file. Its editor saves each table through
     Confluence's attachment API, as a file attached to the page that shows it, with its title in a property of that
     page, so a personal access token reads them through Confluence. The tools read the page, the file and the title
     as the reader, keep to the files a page's own macros name on that page, and never call the app's own REST API,
     which serves the tables of page templates. People are named by display name only. The next are QAlity Plus - Test
     Management for Jira (1,520), My Requests Extension for Jira Service Management (1,479) and IT Assets, License -
     Asset Management for Jira (1,455), not yet checked.
     - [x] Read: the pages that show a table, a page's tables with their titles and files, and a sheet's cells,
       formulas and links as of its last save
     - [ ] Read: earlier versions of a table, and the tables of page templates, once the reader's permission to see a
       template can be checked first
     - [ ] Write: save a table's cells (opt-in)
   - **QAlity Plus - Test Management for Jira** (`com.soldevelo.apps.test_management_premium`), by SolDevelo, chosen
     on 2026-12-29. After Excel-like Tables, it was the next app on this roadmap (1,520 installs). It keeps its own
     data: test steps, test cycles, the executions of each test case with a result for it and for each step, the bugs
     linked to them, and folders of test cases, which agents are asked about when checking what a release was tested
     with and what failed, and which Jira's own API can't give. Its REST routes take the signed-in Jira user, so a
     personal access token works. It checks the caller's permissions only for its cycle list and its folders, so the
     tools ask Jira whether the caller may browse a cycle's project or see a test case first, and name test cases and
     linked issues only when Jira's search finds them. People are named by display name only. The next are My Requests
     Extension for Jira Service Management (1,479), IT Assets, License - Asset Management for Jira (1,455) and TFS4JIRA
     Azure DevOps integration (1,454), not yet checked.
     - [x] Read: a project's test cycles, a cycle's test cases with their results, test case folders, a test case's
       steps and the history of its executions
     - [ ] Read: the traceability and test execution reports, and a test case's failed steps and reported bugs
     - [ ] Write: create cycles and executions, record results and link bugs (opt-in)
   - **IT Assets, License - Asset Management for Jira** (`com.devsamurai.plugin.jira.asset`), by DevSamurai, chosen on
     2026-12-29. The app before it was passed over:
     - My Requests Extension for Jira Service Management 4.12.0 (`com.deviniti.atlassian.apps.extension-myrequests`,
       build 1007315), by Deviniti, lists a customer's requests across service desks and organizations, found with
       Jira's search as the customer, which the Jira Service Management request tools already read. What it keeps of
       its own is how its page looks: columns, the groups, projects and organizations that see them, saved filters,
       and menu link names and their translations, none of it worth reading.

     IT Assets, License (1,456 installs) keeps its own data: hardware assets, software licences and their seats,
     accessories, components and consumables, who or what has each, and their history, which agents are asked about
     ("who has this laptop?", "how many seats are free?", "what is running low?"), and which Jira's own API can't give.
     Its REST routes take the signed-in Jira user, so a personal access token works, and it checks its own permission
     groups and inventories. The tools apply its rule for people who may see only their own assets to an asset read by
     id, read an asset's history only after that, and name linked issues only when Jira's search finds them. People are
     named by display name only, and licence keys, licensees and purchase details are never given. The next are
     TFS4JIRA Azure DevOps integration (1,451), Easy Heading Macro (Floating Table of Contents) (1,436) and Confluence
     Command Line Interface (CLI) (1,433), not yet checked.
     - [x] Read: assets with who has each, their history and linked issues, licences with their seats, and the stock of
       accessories, components and consumables
     - [ ] Read: what one person holds, kits, bookings, maintenance and audits
     - [ ] Write: check items out and in, audit and book them (opt-in)
   - **TFS4JIRA Azure DevOps integration** (`com.spartez.jira.plugins.bork.tfs4jira`), by Spartez, now Appfire, chosen
     on 2026-12-30. After IT Assets, License, it was the next app on this roadmap (1,451 installs). Its Jira plugin
     keeps little of its own, but it serves the Azure DevOps and Team Foundation Server check-ins its Synchronizer links
     to an issue or a project, which agents are asked about when tracing what code changed for an issue and which
     Jira's own API can't give. Its REST routes take the signed-in Jira user, so a personal access token works. It
     checks View Development Tools, but looks an issue up without asking whether the caller may browse it, so the tools
     ask Jira for the issue or the project first, keep a project's check-ins to those that name an issue Jira's search
     finds for the caller, and never give the Synchronizer's address or key. The next are Easy Heading Macro (Floating
     Table of Contents) (1,436), Confluence Command Line Interface (CLI) (1,433) and Portfolio Roadmaps, Kanban &
     Timeline Structure for Jira (1,410), not yet checked.
     - [x] Read: the check-ins linked to an issue or a project, with their files, and whether the Synchronizer is set
       up and which projects show the check-ins panel
     - [ ] Write: rescan a repository (opt-in)
   - **Portfolio Roadmaps, Kanban & Timeline Structure for Jira** (`com.devsamurai.plugin.jira.route-map`), by
     DevSamurai, chosen on 2026-12-30. The two apps before it were passed over:
     - Easy Heading Macro (Floating Table of Contents) 3.7.5 (`com.binguo.confluence.headingfree.easy-heading-free`,
       build 300701080), by Shinetech Software, is a page macro that builds a floating table of contents from a page's
       headings in the browser. It has no REST API, and its one table holds the macro's default display settings,
       behind its administration pages, so it keeps nothing worth reading.
     - Confluence Command Line Interface (CLI) 13.2.0 (`org.swift.confluence.cli`, build 13201), by Appfire, is built
       like the Jira Command Line Interface checked on 2026-12-23: its plugin's only REST routes check licences for
       Appfire's command-line client, it keeps no tables, and the client works through Confluence's own REST API.

     Portfolio Roadmaps (1,406 installs) keeps its own data: roadmaps over several projects, with lanes, containers,
     the issues on their timeline with their own dates, milestones and releases of Jira versions, which agents are asked
     about when planning across teams ("what is on the roadmap this quarter?", "what is in this release?"), and which
     Jira's own API can't give. Its REST routes take the signed-in Jira user, so a personal access token works. It
     keeps a roadmap to the people it is shared with, but gives every container, bar and release of a roadmap whatever
     the project or issue, so the tools name projects, lanes, issues and versions only when Jira shows them to the
     caller, and count the rest. People are named by display name only, and who a roadmap is shared with is only
     counted. The next are Visibility for Confluence (1,392), ActionableAgile Analytics: Kanban/ Agile Metrics,
     Forecasts (1,382) and Time in Status Reports for Jira (1,377), not yet checked; ikuTeam's SharePoint Connector in
     Jira (1,392) looks built like their Google Drive Connector, passed over on 2026-12-28.
     - [x] Read: roadmaps with their projects, lanes, containers and milestones, the issues on their timeline with
       their dates, and their releases of Jira versions
     - [ ] Read: kanban boards, once their columns can be read without saving them, and prioritization tables
     - [ ] Write: create and change roadmaps, lanes, bars, milestones and releases (opt-in)
   - **Easy Agile Roadmaps for Jira** (`com.arijea.easy-agile-roadmaps`), by Easy Agile, chosen on 2026-12-31. The four
     apps before it were passed over, and ikuTeam's SharePoint Connector in Jira (1,393) was skipped, as planned:
     - Visibility for Confluence 7.0.4 (`net.customware.confluence.plugin.visibility`, build 1003085, 1,394 installs),
       by Appfire, is a pair of page macros that show or hide part of a page by user, group or date. Its only REST
       route is for its licence, and it keeps no tables, only its settings, so it keeps nothing worth reading.
     - ActionableAgile Analytics: Kanban/ Agile Metrics, Forecasts 5.10.2-123p8 (`aa.analytics`, build
       50100020000212, 1,385 installs), by 55 Degrees AB, works out its charts and forecasts in the browser from Jira's
       own issue history. It keeps only the datasets people save, which name a board or filter and the chart settings,
       and listing them saves a record for the person asking, so a read would write.
     - Time in Status Reports for Jira 1.0.24 (`com.rvs.atlassian.plugins.wtis`, build 1003510, 1,388 installs), by
       votazz, works out time in each status from Jira's own issue history, like the time-in-status apps passed over on
       2026-12-02. It keeps only its settings and their translations.
     - Advanced Portal Reports for Jira Service Management 10.1.80-3322 (`bg.nemetschek.jsd.advance-customer-reports`,
       build 1000101220, 1,374 installs), by Nemetschek Bulgaria, lets customers search their requests on the portal.
       The requests are Jira Service Management's own, which the request tools already read, and the app keeps only
       the portal's columns, filters and saved views.

     Easy Agile Roadmaps (1,355 installs) keeps a roadmap on each Jira Software board: issues as bars with their own
     dates, grouped in themes, with markers for dates and versions, which agents are asked about when planning ("what
     is this team doing next quarter?", "when is this issue planned?"), and which Jira's own fields don't hold. It keeps
     them in Jira's own entity properties, which Jira's API reads as the caller, and its issue search runs as the
     signed-in user, so a personal access token works. Its roadmap page saves a board property to learn whether the
     person may change the board; the tools read boards, issues and versions only through Jira, as the caller, and save
     nothing. The next are Resource Capacity Planning, Advanced Roadmaps, Time Tracking (Planyway) (1,339), Better Excel
     Automation & AI Agent for Jira and Rovo (1,332) and Refined for Confluence DC (Intranet, Themes & Navigation)
     (1,320), not yet checked.
     - [x] Read: a board's roadmap with its themes and markers, the issues scheduled on it with their dates and themes,
       and an issue's dates on every roadmap it is on
     - [ ] Read: issues the roadmap shows from Jira's own date fields
     - [ ] Write: schedule and move issues, and change themes and markers (opt-in)
   - **Resource Capacity Planning, Advanced Roadmaps, Time Tracking** (`com.planyway`), by Planyway, chosen on
     2026-12-31, the first candidate checked after Easy Agile Roadmaps; none was passed over. It has 1,339 installs and
     plans issues on a calendar and timeline: each issue's planned dates and its parts, planned for one person each,
     milestones for epics and projects, and timesheets people submit for approval. Agents are asked about these when
     planning and reporting ("when is this planned?", "who is it planned for?", "which timesheets are waiting for
     me?"), and Jira's own fields don't hold them. It keeps the plan in Jira's own entity properties, which Jira's API
     reads as the caller, and its approval lists take the signed-in user, so a personal access token works. The tools
     read projects and issues only through Jira, as the caller, name people by display name only, leave out rates and
     costs, and save nothing. The next are Better Excel Automation & AI Agent for Jira and Rovo (1,332), Refined for
     Confluence DC (Intranet, Themes & Navigation) (1,320) and Exporter for Jira (Export issues to Excel & CSV)
     (1,307), not yet checked.
     - [x] Read: a project's planned issues with their dates, an issue's planned dates, parts and epic milestones, a
       project's milestones, and the caller's timesheet approvals and those submitted to them
     - [ ] Read: issues planned on Jira's own start and due date fields
     - [ ] Write: plan and move issues and parts, change milestones, and submit, approve and return timesheets (opt-in)
   - **Exporter for Jira (Export issues to Excel & CSV)** (`com.deiser.jira.exporter`), by DEISER, chosen on
     2027-01-01. The two apps before it were passed over:
     - Better Excel Automation & AI Agent for Jira and Rovo 8.1.0 (`com.midori.jira.plugin.excelautomation`, build
       200008001000, 1,329 installs), by Midori, adds three actions to Jira Automation that attach, save or mail an
       Excel file made from issues. The rules that use them live in Jira Automation, its only REST route says which
       version it is, and it keeps no tables, so like the Midori exporters passed over on 2026-12-04 it keeps nothing
       of its own worth reading.
     - Refined for Confluence DC (Intranet, Themes & Navigation) 8.1.26
       (`com.refinedwiki.confluence.plugins.theme.original`, build 4863, 1,311 installs), by Refined, keeps sites,
       categories of spaces, menus and themes in its own tables, but every route that reads categories works out which
       ones the person asking may see and saves that in a table as their own cache whenever it changed, so a read
       would write, as with ActionableAgile on 2026-12-31. Its other reads give only site names and menus.

     Exporter (1,302 installs) keeps scheduled exports of its own: which issues each exports, in which format, on
     which days and to whom, and the log of their runs, which agents are asked about ("which reports go out every
     Monday?", "why didn't my weekly export arrive?"), and which Jira's own API can't give. Its REST routes take the
     signed-in Jira user, so a personal access token works, and give a person their own scheduled exports and a Jira
     administrator everyone's. The two routes read save nothing. The tools name people by display name only, leave
     out mail addresses and the runs' file names, and save nothing. The next are Versions Hierarchy: Cross-Project
     Release Tree for Jira (1,299), Workflow Enhancer for Jira (1,269) and Custom Charts for Confluence - Jira
     Dashboard Report (1,265), not yet checked.
     - [x] Read: scheduled exports with what, when and to whom each exports, and the log of a schedule's runs
     - [ ] Read: the app's settings and exports in progress
     - [ ] Write: export issues, and schedule, run, pause and delete scheduled exports (opt-in)
   - **Versions Hierarchy: Cross-Project Release Tree for Jira** (`net.brokenbuild.subversions`), by Broken Build Labs,
     chosen on 2027-01-01, the first candidate checked after Exporter; none was passed over. It has 1,298 installs and
     nests a project's versions under other versions and under folders, to bundle releases, which agents are asked
     about when planning and reporting releases ("which versions make up 2.0?", "is everything under this release
     released?"), and which Jira's own fields don't hold. It keeps the tree in its own tables, and its REST routes take
     the signed-in Jira user, so a personal access token works. Its tree route tidies the tree up before answering, the
     same way each time its own tree page and version pickers open it, whoever asks; the tools call it as the page
     does, read versions only through Jira, as the caller, and save nothing else. The next are Workflow Enhancer for
     Jira (1,269), Comala Publishing (1,261) and Custom Charts for Confluence - Jira Dashboard Report (1,259), not yet
     checked.
     - [x] Read: a project's tree of versions and folders, the branch under one version, and the project's folders
     - [ ] Read: the number of issues in each version of a branch
     - [ ] Write: add, move and remove versions and folders in the tree, and import a tree (opt-in)
   - **Comala Publishing** (`com.comalatech.publishing`), by Appfire, chosen on 2027-01-02. The app before it was
     passed over:
     - Workflow Enhancer for Jira 7.1.5 (`com.tng.jira.plugins.workflowenhancer`, build 700100501, 1,269 installs), by
       TNG Technology Consulting, adds a workflow condition, validator and post function that evaluate a boolean
       expression over an issue's fields. Their settings live only in Jira's workflows, which Jira's own workflow tools
       already read, it keeps no tables, and its two REST routes only gather those settings for a move to Cloud, so it
       keeps nothing of its own worth reading.

     Comala Publishing (1,261 installs) keeps its own data: which public space each draft space publishes to and how,
     which draft each published page came from and whether the two are in sync, and what the next publish would copy,
     change or delete. Agents are asked about these when preparing or checking documentation for readers ("is this page
     published?", "what will publishing the space change?"), and Confluence's own API can't give them. Its REST routes
     take the signed-in Confluence user, so a personal access token works. They check the space or page asked about,
     but name the other side of a link and the public space without checking, and the reports name pages by title
     only, so the tools ask Confluence for each space and page first, count the pages its search doesn't find, name
     people by display name only, and save nothing. It is a separate app from Comala Document Management, above, with
     its own toolset. The next are Custom Charts for Confluence - Jira Dashboard Report | Tempo (1,259), Confluence
     Helper for Structure (1,256) and Forms for Confluence (Surveys, Polls & Workflows) (1,253), not yet checked.
     - [x] Read: whether a space is a draft space, its public space and publishing settings, where a page stands
       between its draft and its published copy, and what the next publish would copy, change or delete
     - [ ] Read: the page restrictions report the app builds before a move to Cloud
     - [ ] Write: publish a page or a space, and change a space's publishing settings (opt-in)
8. Requests from the team's live testing, each in its own change
   - **Jira Service Management requests** ([#83](https://github.com/tekthar/atlassian-data-center-mcp/issues/83))
     - [x] Read: search requests, SLAs, comments, approvals, participants, customer transitions and organizations
     - [x] Write: comment in public or internally, answer approvals, add and remove participants, and take customer
       transitions
   - **Inbox for Jira** (`com.inboxforjira.inbox`, [#90](https://github.com/tekthar/atlassian-data-center-mcp/issues/90))
     - [x] Read: the unread count, and one issue's messages without marking them
     - [x] Write: open the inbox (which Inbox marks read), mark messages read or unread, and set and delete reminders
     - [ ] Write: star and delete messages
   - **Assets** (`com.riadalabs.jira.plugins.insight`, [#82](https://github.com/tekthar/atlassian-data-center-mcp/issues/82)),
     the CMDB that comes with Jira Service Management Data Center
     - [x] Read: object schemas, object types and their attributes
     - [x] Read: AQL search, one object with what it references and what references it, and its linked issues and
       history
     - [ ] Write: create and change objects, and link them to issues
   - **Refined for Jira Service Management** ([#87](https://github.com/tekthar/atlassian-data-center-mcp/issues/87))
     - [x] Read: sites and categories, a site's structure of categories, service desks, projects and links, and where a
       request type, service desk or project appears
   - **Time to SLA** (`plugin.tts`, [#84](https://github.com/tekthar/atlassian-data-center-mcp/issues/84)), by Appfire,
     formerly Snapbytes: SLA goals, business calendars and pauses for any Jira project, not only service desks
     - [x] Read: an issue's SLAs, the SLAs of the issues a JQL search finds by state, and an SLA's history
     - [x] Read: SLA definitions and business calendars
     - [ ] Write: reset an issue's SLAs (`POST /sla/reset`)
   - **Advanced Roadmaps** (`com.atlassian.jpo`, `com.atlassian.teams`,
     [#86](https://github.com/tekthar/atlassian-data-center-mcp/issues/86)), bundled with Jira Software Data Center
     - [x] Read: teams and their members' hours and availability, and a person's absences and teams
     - [x] Read: plans, what is in a plan, and the issue hierarchy above epics
     - [ ] Read: a plan's teams with their capacity and velocity, which only the app's own `POST` routes give
     - [ ] Write: add members to a team
   - **STAGIL Tables and Checklists** (`de.stagil.jira.stagil-table-field`)
     ([#85](https://github.com/tekthar/atlassian-data-center-mcp/issues/85))
     - [x] Read: an issue's table and checklist fields with their columns and select options, rows, sums and change
       history
     - [x] Write: add, change and delete rows, tick checklist items, and copy rows to another issue
   - **Rich Filters for Jira Dashboards** (`com.qotilabs.jira.rich-filters-plugin`, [#89](https://github.com/tekthar/atlassian-data-center-mcp/issues/89))
     - [x] Read: rich filters with their saved, static, dynamic and smart filters, the dashboards that use them, and
       JQL checks
     - [ ] Read: what a gadget shows, from its preferences
   - **BigTemplate** (`softwareplant.bigtemplate`, [#88](https://github.com/tekthar/atlassian-data-center-mcp/issues/88)),
     unblocked by BigPicture's token exchange. Its templates turned out to be BigPicture's document export templates,
     not box structures; see [BigTemplate](#bigtemplate)
     - [x] Read: the templates of every scope, a Jira project or a program box, one template, and which projects and
       modules use them
     - [ ] Write: upload, change and delete templates, and copy a program's template choices to another box (opt-in)
     - [ ] Export an issue or a module to a document with a template
   - **Power BI Connector for Jira** (`com.alphaserve.powerbi-connector-jira`, [#91](https://github.com/tekthar/atlassian-data-center-mcp/issues/91))
     - Dropped unless Alpha Serve offers a way in for API clients. Alpha Serve's `XsrfTokenFilter` on
       `/rest/alphaservebiconn/*` requires an `atl_token` on every request, GET included, checked against the
       caller's browser XSRF cookie or session, and ignores `X-Atlassian-Token: no-check`; 9.6.8-jira11 and
       9.7.2-jira11 are the same. A personal access token reaches only the OData export, not the data source
       definitions or export history the issue asked for.
   - **Workflows and portal groups** ([#147](https://github.com/tekthar/atlassian-data-center-mcp/issues/147)), from
     Jira and Jira Service Management themselves rather than an app
     - [x] Read: statuses with their categories, a project's workflow scheme, and a workflow's statuses and
       transitions, in the `jira_workflows` toolset. The workflow designer and project settings routes were read from
       Jira Software 11.3.13
     - [x] Read: a service desk's portal groups, and the groups each request type is listed under
     - [x] Detection: no bug found; the Jira README now says how to check which apps were found
   - **Workflow administration** ([#148](https://github.com/tekthar/atlassian-data-center-mcp/issues/148)), from Jira
     itself. This run took it instead of the next app, because the user asked for the team's issues first
     - [x] Write, elevated: conditions, validators and post functions, and creating, copying, importing and deleting
       workflows, in `jira_admin_workflows`
     - [x] Write, with the token: a workflow's statuses and transitions, and publishing or discarding an active
       workflow's draft, in `jira_admin_workflow_designer`. The workflow designer's routes were read from Jira Software
       11.3.13
     - [x] Read and write, with the token: a field configuration's required and hidden fields, a custom field's
       contexts and options, and replacing a context's options, in `jira_admin_fields`. The routes were read from Jira
       Software 11.3.13
     - [x] Write, elevated: conditions, validators and post functions on an active workflow's draft
     - [x] Write, elevated: add, rename, reorder, disable and enable single custom field options, and a context's
       default option, in `jira_admin_fields`. Jira does this only on its admin page, which the token can't reach
   - **Issue configuration and users**, from Jira itself, so these no longer need admin scripts in ScriptRunner
     - [x] Read: users with when each last signed in, in the chat or as an Excel file, in `jira_users`
     - [x] Read and write, with the token: a screen's tabs and fields, in `jira_admin_screens`; a project's permission,
       notification, issue security and priority schemes, in `jira_admin_projects`; creating, changing and deleting
       custom field contexts, in `jira_admin_fields`
     - [x] Write, elevated: screens, screen schemes and issue type screen schemes; field configurations and their
       schemes, and a field's description and renderer; statuses, resolutions and priorities; a project's issue type
       screen scheme and field configuration scheme. Tested on Jira Data Center 11.3.13
     - [x] Write, elevated: a project's workflow scheme, for a project with no issues
     - [ ] Write: editing workflow schemes, and switching a project with issues, which migrates them
