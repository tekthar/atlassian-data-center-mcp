# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## Unreleased

### Features

* **jira:** IT Assets, License - Asset Management for Jira (AssetIT), read-only for now, in the `assetit_inventory`
  toolset that the tool search offers when the app is installed: `assetit_listAssets` lists hardware assets with who
  or what each is checked out to, `assetit_getAsset` reads one with its child assets, licences, linked issues and
  history, `assetit_listLicenses` lists software licences with their seats in use and free and their expiry,
  `assetit_getLicense` reads who holds a licence's seats, and `assetit_listStock` lists accessories, components and
  consumables with how many are free and which are running low. The app answers only people in its own permission
  groups; an asset read by id is given only under its rule for people who may see just their own assets, linked issues
  only when Jira shows them to you, and people by display name. Licence keys, licensees, purchase details, notes and
  custom fields are never given, and nothing is checked out, checked in or changed. Built from version 2.0.10. See
  [Supported apps](docs/supported-apps.md#it-assets-license---asset-management-for-jira).
* **jira:** TFS4JIRA Azure DevOps integration, read-only for now, in the `tfs4jira_checkins` toolset that the tool
  search offers when the app is installed: `tfs4jira_getIssueCheckins` lists the Azure DevOps and Team Foundation
  Server check-ins (TFVC changesets and Git commits) linked to an issue, by its comments and its synced work items,
  with their files, `tfs4jira_listProjectCheckins` lists a project's newest, and `tfs4jira_getSynchronizerSetup`, for
  Jira administrators, says whether the TFS4JIRA Synchronizer is set up and which projects show the check-ins panel.
  Issues and projects are read only when Jira shows them to you, a project's check-in only when it names an issue of it
  you may see, and the Synchronizer's address and key are never given; nothing is synced, rescanned or changed. Built
  from version 13.0.4. See [Supported apps](docs/supported-apps.md#tfs4jira-azure-devops-integration).
* **jira:** Portfolio Roadmaps, Kanban & Timeline Structure for Jira, read-only for now, in the
  `portfolioroadmaps_roadmaps` toolset that the tool search offers when the app is installed:
  `portfolioroadmaps_listRoadmaps` lists the roadmaps you may see, `portfolioroadmaps_getRoadmap` reads one with its
  projects, lanes, containers and milestones, `portfolioroadmaps_listRoadmapIssues` lists the issues on its timeline
  with their dates, lane and progress, and `portfolioroadmaps_listRoadmapReleases` its releases with their Jira
  versions. Projects, lanes, issues and versions are named only when Jira shows them to you, owners by display name,
  and who a roadmap is shared with is only counted. Listing a roadmap's issues lets the app remove the bars of issues
  deleted from Jira, as its own roadmap page does; nothing else is changed. Built from version 2.0.14. See
  [Supported apps](docs/supported-apps.md#portfolio-roadmaps-kanban--timeline-structure-for-jira).
* **jira:** Easy Agile Roadmaps for Jira, read-only for now, in the `easyagileroadmaps_roadmaps` toolset that the tool
  search offers when the app is installed: `easyagileroadmaps_getRoadmap` reads a board's roadmap with its themes, date
  markers and version markers, `easyagileroadmaps_listScheduledIssues` lists the issues scheduled on it with their
  dates and themes, and `easyagileroadmaps_getIssueSchedule` gives an issue's dates on every roadmap it is on. Boards,
  issues and versions are read only when Jira shows them to you, and the rest are counted; nothing is scheduled, moved
  or saved. Built from version 5.1.2. See [Supported apps](docs/supported-apps.md#easy-agile-roadmaps-for-jira).
* **jira:** Planyway (Resource Capacity Planning, Advanced Roadmaps, Time Tracking), read-only for now, in the
  `planyway_plans` toolset that the tool search offers when the app is installed: `planyway_listPlannedIssues` lists a
  project's issues with their planned dates, `planyway_getIssuePlan` reads an issue's planned dates, its parts with the
  person each is planned for and an epic's milestones, `planyway_listProjectMilestones` lists a project's milestones,
  and `planyway_listMyTimesheetApprovals` and `planyway_listTimesheetApprovalsToReview` list your timesheet approvals
  and those submitted to you. Projects and issues are read only when Jira lets you browse them, people are named by
  display name only, rates and costs are left out, and nothing is planned, submitted or approved. Built from version
  2.7.49.2. See [Supported apps](docs/supported-apps.md#planyway).
* **jira:** Exporter for Jira (Export issues to Excel & CSV), read-only for now, in the `exporter_schedules` toolset
  that the tool search offers when the app is installed: `exporter_listScheduledExports` lists the scheduled exports the
  app gives you, your own or, for a Jira administrator, everyone's, with the days each runs on, the JQL or filter whose
  issues it exports, its format, columns and extra content, and its owner and recipients by display name, and
  `exporter_listScheduledExportRuns` lists a schedule's last runs, whether each made and mailed the file, and what went
  wrong. Mail addresses, avatars and file names are left out, and nothing is exported, run or changed. Built from
  version 5.1.5. See [Supported apps](docs/supported-apps.md#exporter-for-jira-export-issues-to-excel--csv).
* **jira:** Versions Hierarchy: Cross-Project Release Tree for Jira, read-only for now, in the `versionshierarchy_tree`
  toolset that the tool search offers when the app is installed: `versionshierarchy_getTree` reads a project's tree of
  versions nested under other versions and folders, or just the branch under one version with the path above it, each
  version with its dates and whether it is released or archived as Jira gives them to you, and
  `versionshierarchy_listFolders` lists the project's folders. A project is read only when you may browse it, and a
  version Jira doesn't show you is counted, with what is under it, and never named. Reading the tree runs the app's
  own tidy-up, as opening its page does, which removes items for versions deleted from Jira and puts the rest back in
  order; nothing else is changed. Built from version 2.5.4. See
  [Supported apps](docs/supported-apps.md#versions-hierarchy-cross-project-release-tree-for-jira).
* **confluence:** Comala Publishing, read-only for now, in the `comalapublishing_spaces` toolset that the tool search
  offers when the app is installed: `comalapublishing_getSpacePublishing` says whether a space is a draft space and,
  for those who may publish it, which public space it publishes to and with which settings,
  `comalapublishing_getPagePublishing` says whether a page is a draft or a published copy and whether the two are in
  sync, and `comalapublishing_listDraftChanges` and `comalapublishing_listPublicSpaceChanges` list the pages the next
  publish would copy, change or delete, with who changed them last by display name. Spaces and pages are read only when
  Confluence shows them to you, the other side of a link only when you may see it, and pages the reports name that
  Confluence's search doesn't find for you are counted, not named; nothing is published or changed. Built from version
  5.0.5. See [Supported apps](docs/supported-apps.md#comala-publishing).

## [0.51.0](https://github.com/tekthar/atlassian-data-center-mcp/releases/tag/v0.51.0) (2026-12-29)

**Users with their last sign-in, the rest of Jira's issue configuration, and 41 more apps.** `jira_listUsers`
answers "who are our active users, and when did they last log in?" with your own token, and `jira_exportUsers` saves the
list as an Excel file. Screens, screen schemes, issue type screen schemes, field configurations and their schemes,
statuses, resolutions, priorities, custom field contexts, options and defaults, and the schemes a project uses can now
be read and changed: with your token where Jira's REST API allows it, otherwise in the administrator session you
approve, as for workflows. The rules of an active workflow now change in its draft.

Tools for 29 more Jira apps and 12 more Confluence apps, all in beta: they were built from the apps' own code and
haven't been run against a live instance of them yet. They only read, apart from `openapidocs_updateSpec`, which is off
by default. As before, an app's tools are offered only when the app is installed.

### Features

* **jira:** app read tools that the app answers only to Jira administrators, whatever its own settings say, are offered
  only to Jira administrators, so nobody else is shown tools that would only be refused: ScriptRunner's (apart from
  the JQL functions), JMWE's workflow and action reads, Jira Workflow Toolbox's, Configuration Manager's, Exalate's
  (apart from an issue's sync status), Dynamic Forms' rules, Elements Copy & Sync's, Elements Connect's configuration,
  SIL Engine's, and Default Values' schemes and templates (system administrators only). An administrator needs no
  setting for them; `PERMISSION_FILTER=off` offers them to everyone.
  ([#106](https://github.com/tekthar/atlassian-data-center-mcp/issues/106))

* **jira:** `jira_listUsers` in `jira_users` lists users with when each last signed in, newest first: active ones by
  default, deactivated ones on request, and those who did or didn't sign in within a number of days, with counts of who
  signed in lately, ever or never. `jira_exportUsers` saves the whole list as an Excel file in the "Jira files" folder.
  Jira gives a last sign-in one user at a time, so with thousands of users it takes several calls; each carries on where
  the last one stopped.

* **jira:** a `jira_admin_screens` toolset.
  * With the token: `jira_getScreens` (with the screen schemes and workflows that use each screen), `jira_getScreen`,
    `jira_addScreenField`, `jira_removeScreenField`, and `jira_setScreenLayout`, which makes a screen's tabs and fields
    exactly the layout given, lists the steps with `dryRun`, and reads the screen back.
  * Elevated: create, copy, rename and delete screens, screen schemes and issue type screen schemes, and choose the
    screen each operation or issue type gets.

* **jira:** a `jira_admin_field_configurations` toolset, elevated: create, copy, rename and delete field
  configurations and field configuration schemes, choose the configuration each issue type gets, and set a field's
  description and renderer (wiki or plain text) in a configuration.

* **jira:** a `jira_admin_issue_constants` toolset: `jira_getIssueConstants` lists statuses, resolutions and
  priorities with the token; adding, changing and deleting them is elevated. Deleting a resolution or priority in use moves its
  issues to another. Priorities take a colour.

* **jira:** a `jira_admin_projects` toolset: `jira_getProjectSchemes` and `jira_setProjectSchemes` read and choose a
  project's permission, notification, issue security and priority schemes with the token, and its workflow scheme is
  read too. Its issue type screen scheme and field configuration scheme are chosen in an approved session.

* **jira:** the rules of an active workflow can now be changed: `jira_addWorkflowRule` and `jira_deleteWorkflowRule`
  change an active workflow's draft, which Jira creates on the first change, as its own editor does, and
  `jira_getWorkflowDefinition` reads the draft with `draft`. Projects keep the published workflow until
  `jira_publishWorkflowDraft`.

* **jira:** `jira_setProjectWorkflowScheme` chooses the workflow scheme of a project with no issues, such as a new one.
  A project with issues is refused, since Jira would migrate them; that stays on Jira's own page.

* **jira:** `jira_admin_fields` gains `jira_createCustomFieldContext`, `jira_updateCustomFieldContext` and
  `jira_deleteCustomFieldContext` with the token, and, elevated, `jira_setCustomFieldOptions` and
  `jira_setCustomFieldDefault`. `jira_setCustomFieldOptions` renames, adds, enables, disables and reorders options one
  at a time on Jira's options page, so option ids stay and issues keep their values, unlike
  `jira_replaceCustomFieldOptions`.

* **confluence:** Comala Document Management, read-only for now, in a `comala_workflows` toolset that the tool search
  offers when Comala is installed:
  * `comala_searchDocuments` finds pages by workflow state, workflow, space, who must approve them, or more CQL, with
    each page's state, approvals, last approved version and read confirmations;
  * `comala_getDocumentStatus` reads where a page stands: its state and due date, each approval with every approver's
    vote and comment, its tasks and parameters, what you may do next, and the workflow's states and transitions;
  * `comala_getDocumentActivity` reads who approved, rejected, assigned or moved a page and when, or every page in a
    space for space administrators;
  * `comala_getReadConfirmations` lists who must confirm they read a page, who has and when;
  * `comala_getSpaceWorkflows` lists a space's workflows with their states, approvals and transitions, for space
    administrators.

  Reading a page's read confirmations sets them up when its workflow asks for them and they weren't set up yet, as
  opening the page does. See [Supported apps](docs/supported-apps.md#comala-document-management).

* **confluence:** ScriptRunner for Confluence, read-only for now, in three toolsets that the tool search offers when
  ScriptRunner is installed:
  * `scriptrunner_script_editor`: `scriptrunner_listScriptFiles` lists the script roots and their files, and
    `scriptrunner_getScriptFile` reads one;
  * `scriptrunner_builtin_scripts`: `scriptrunner_listBuiltInScripts` lists the built-in scripts, or with
    `forSpaceAdmins` those space administrators may run, and `scriptrunner_getBuiltInScriptParams` gives the
    parameters one asks for;
  * `scriptrunner_features`: `scriptrunner_getListeners`, `scriptrunner_getScheduledJobs`,
    `scriptrunner_getRestEndpoints`, `scriptrunner_getFragments`, `scriptrunner_getScriptMacros` and
    `scriptrunner_getCqlFunctions` read what is configured, with its scripts.

  ScriptRunner decides who may use them, mostly Confluence administrators. Built from ScriptRunner for Confluence
  10.22.0; the tools share their shaping and input checks with ScriptRunner for Jira's. See
  [Supported apps](docs/supported-apps.md#scriptrunner-for-confluence).

* **confluence:** Questions for Confluence, read-only for now, in the `questions_qa` toolset that the tool search
  offers when Questions is installed: `questions_listQuestions` and `questions_searchQuestions` find questions,
  `questions_getQuestion` reads one with every answer and comment, `questions_getAnswers` pages through a question's
  answers or one person's, `questions_getTopics` and `questions_getTopic` read topics with their counts and watchers,
  and `questions_getExperts` ranks who answers most. People's email addresses and phone numbers are left out. Built
  from Questions for Confluence 9.0.0; see [Supported apps](docs/supported-apps.md#questions-for-confluence).

* **jira:** DevSamurai's Project Management, Resource Planning & Gantt Chart for Jira, read-only for now, in the
  `resourceplanning_planning` toolset that the tool search offers when the app is installed:
  `resourceplanning_getPlannedWork` reads who is planned on which issue, on which days and for how many hours, for
  projects, people or issues; `resourceplanning_getIssuePlan` reads an issue's plan with its latest changes and who
  made them; `resourceplanning_getTaskNotes` reads a planned task's notes; `resourceplanning_getTeams` lists teams with
  their members; `resourceplanning_getTimeOff` reads time off by day with its leave type; and
  `resourceplanning_getHolidayCalendars` and `resourceplanning_getCapacityProfiles` read holiday calendars and how many
  hours a day people and teams can work. Planned work is read only in projects you may browse. Built from version
  10.3.3-j11. See [Supported apps](docs/supported-apps.md#devsamurai-resource-planning).

* **jira:** Backbone Work Sync, K15t's two-way issue sync between Jira projects, read-only for now, in the
  `backbone_sync` toolset that the tool search offers when Backbone is installed: `backbone_getSynchronizations`
  lists synchronizations with each side's project and Jira; `backbone_getSynchronization` reads one with its state,
  each side's routes and error count, the JQL choosing the issues it sends, and its issue type and field mappings;
  `backbone_getConflicts` lists what is wrong with its configuration; `backbone_getIssueSync` finds the issue an issue
  is synced with; and `backbone_getSyncedIssues` pages through a synchronization's issue pairs. Issues you may not
  browse are left out, and so are the connection's sync user, proxy and queues and the people notified. Backbone
  serves its API from a plugin servlet, so app requests can now go outside `/rest`. Built from version 5.23.3. See
  [Supported apps](docs/supported-apps.md#backbone-work-sync).

* **jira:** Calendar for Jira, Doitbetter's team calendars, read-only for now, in the `calendarforjira_calendars`
  toolset that the tool search offers when the app is installed: `calendarforjira_getCalendars` lists the calendars
  shared with you; `calendarforjira_getCalendar` reads one with your role on it; `calendarforjira_getEvents` lists
  what a calendar shows between two days, from issues by their dates and the team's own events with who takes part
  to imported events, sprints and versions; and `calendarforjira_getIssueEvents` finds where an issue is on the
  calendars. Issues you may not browse are left out, and so are imported events' attendees and each calendar's
  export link. Built from version 4.8.5-jira11. See [Supported apps](docs/supported-apps.md#calendar-for-jira).

* **jira:** OKR in Jira, Oboard's objectives and key results (formerly OKR Board for Jira), read-only for now, in the
  `oboard_okrs` toolset that the tool search offers when the app is installed: `oboard_getWorkspaces` lists your OKR
  workspaces; `oboard_getIntervals` lists a workspace's quarters and other intervals; `oboard_searchElements` finds
  objectives and key results by interval, name, owner, group, level or label, with their progress, status, values
  and owners; `oboard_getElement` reads one; and `oboard_getCheckins` and `oboard_getComments` read its check-ins and
  comments. They need the app's OBoard access global permission, which each call checks with Jira first. Private
  objectives you aren't shared on, and those linked to Jira issues you may not browse, are left out, and so are
  people's email addresses. Built from version 10.0.13. See
  [Supported apps](docs/supported-apps.md#okr-in-jira).

* **jira:** Elements Connect, Elements' fields from external data sources (formerly nFeed), read-only for now, in the
  `elementsconnect_fields` toolset that the tool search offers when the app is installed:
  `elementsconnect_getConnectedFields` lists the connected fields; `elementsconnect_getFieldValue` gives a field's
  values on an issue as people see them; `elementsconnect_searchFieldOptions` lists the options it offers, with the key
  to set; and, for Jira administrators, `elementsconnect_getFieldConfigurations`, `elementsconnect_getFieldConfiguration`
  and `elementsconnect_getDataSources` read each field's state, data source, query, templates and dependencies, and the
  data sources. Data source credentials are never read, and a secret written into a URL or query is masked. Built from
  version 8.0.12, and checked against 7.4.9. See [Supported apps](docs/supported-apps.md#elements-connect).

* **confluence:** Scroll Content Manager, K15t's document versions, variants and translations (formerly Scroll
  Documents), read-only for now, in the `scrollcontent_documents` toolset that the tool search offers when the app is
  installed: `scrollcontent_getDocuments` lists a space's documents with their versions, variants, languages, owners
  and workflow; `scrollcontent_getPageStatus` reads a page's workflow state and approvers; and
  `scrollcontent_getReadRequests` and `scrollcontent_getReadConfirmations` show who was asked to read a document, who
  confirmed and who hasn't. People are named by display name and username; email addresses are never read. Built from
  version 4.9.3. See [Supported apps](docs/supported-apps.md#scroll-content-manager).

* **jira:** Default Values for 'Create Issue' screen, Big Fig Tree's create screen defaults, read-only for now, in the
  `defaultvalues_templates` toolset that the tool search offers when the app is installed:
  `defaultvalues_getCreateDefaults` gives what the create screen fills in for a project and issue type, to those who
  may create issues in the project, which the tool checks because the app doesn't; and, for Jira system
  administrators, `defaultvalues_getSchemes` and `defaultvalues_getTemplates` read which template each project's scheme
  gives each issue type, and each template's values. Email addresses are left out. Built from version 7.4.0. See
  [Supported apps](docs/supported-apps.md#default-values-for-create-issue-screen).

* **jira:** Dynamic Forms for Jira, Deviniti's fields that show, hide and require other fields and tabs, read-only for
  now, in the `dynamicforms_rules` toolset that the tool search offers when the app is installed:
  `dynamicforms_getFields` lists the app's fields; and, for Jira administrators, `dynamicforms_getVisibilityRules`
  reads which fields each option of a select field shows and makes required, `dynamicforms_getTabRules` which tabs each
  option shows, `dynamicforms_getRuleGraph` how the rules chain, and `dynamicforms_getRuleProblems` the rules the app's
  own check finds broken. The app's rules routes don't check who asks, so the tools ask Jira first. Built from version
  8.2.9, and checked against 8.2.9-j10 for Jira 10. See [Supported apps](docs/supported-apps.md#dynamic-forms-for-jira).

* **jira:** Elements Copy & Sync, Elements' operations that copy an issue into another issue, in this Jira or another,
  or into a Confluence page, and synchronisations that keep linked issues alike, read-only for now, in the
  `elementscopysync_configuration` toolset that the tool search offers when the app is installed. For Jira
  administrators, as on the app's administration pages: `elementscopysync_getOperations` lists the operations with
  what each creates, where, how it is linked, and where and to whom it is offered; `elementscopysync_getOperation` reads
  one in full with what it copies and its field or page mapping; `elementscopysync_getSynchronisations` lists the
  synchronisations with the link types they follow, their JQL and what they copy; `elementscopysync_getFieldMappings`
  reads the field and page mappings with their Velocity templates; and `elementscopysync_getDataPanels` the data
  panels. Built from version 5.2.0, and checked against
  4.2.1 for Jira 10. See [Supported apps](docs/supported-apps.md#elements-copy--sync).

* **confluence:** Viewtracker, bitvoodoo's page and space analytics, read-only for now, in the `viewtracker_analytics`
  toolset that the tool search offers when the app is installed: `viewtracker_getPageAnalytics` counts a page's views
  and unique viewers, edits and contributors, comments, likes and watches in a period, with when it was first viewed and
  the average time spent on it; and `viewtracker_getSpaceStatus`, `viewtracker_getSpaceTopPages` and
  `viewtracker_getSpaceTimeline` read a space's status and activity, its ten busiest pages and how it changed, for those
  with Viewtracker's space report permission. Counts only: no tool names viewers. The tools check with Confluence that
  you may see a page before asking Viewtracker about it, and leave out busiest pages you may not see. Built from version
  11.2.0. See [Supported apps](docs/supported-apps.md#viewtracker).

* **jira:** Risk Register, ProjectBalm's risks scored by probability and impact, read-only for now, in the
  `riskregister_risks` toolset that the tool search offers when the app is installed: `riskregister_findRisks` lists a
  project's risks, and `riskregister_getRisk` reads one, with its inherent and residual probability, impact and level of
  risk, worked out from the project's risk model as the app does, and its treatment and plans; risks are read through
  Jira, so only issues you may browse. `riskregister_getRiskModels` and `riskregister_getRiskModel` read the risk
  models with their scales, levels of risk and matrix; a model is shown when it is the default, applies to a project
  you may browse, or you are a Jira administrator. Built from version 9.0.1. See
  [Supported apps](docs/supported-apps.md#risk-register).

* **jira:** Timetracker, STAGIL by catworkx's worklog reports, read-only for now, in the `timetracker_worklogs` toolset
  that the tool search offers when the app is installed: `timetracker_findWorklogs` finds the work logged between two
  days by person, group, project or issue, with the attributes people picked for each worklog;
  `timetracker_getWorklog` reads one worklog by id; and `timetracker_getWorklogAttributes` lists the attributes. A
  worklog is returned only once Jira shows it to you, with Jira's author, start, time spent and comment; costs are left
  out. Built from version 7.0.2. See [Supported apps](docs/supported-apps.md#timetracker).

* **jira:** Reports and Timesheets for Jira, Appfire's reports and timesheet approvals, read-only for now, in the
  `reportstimesheets_reports` toolset that the tool search offers when the app is installed:
  `reportstimesheets_listReports` lists the reports you saved and those shared with you;
  `reportstimesheets_listTeams` your teams; and `reportstimesheets_listTimesheetApprovals` the timesheets waiting for
  your approval or already decided. The app's REST API doesn't check the groups its settings open it to, so the tools
  do. People are named without email; published links, access codes and timesheet time data are left out. Built from
  version 8.1.4. See [Supported apps](docs/supported-apps.md#reports-and-timesheets-for-jira).

* **jira:** Capture for Jira, Atlassian's exploratory test sessions, read-only for now, in the `capture_sessions`
  toolset that the tool search offers when the app is installed: `capture_findSessions` finds sessions by project,
  assignee, status or name; and `capture_getSession` reads one session with its notes as text, participants, the
  issues it tests and the issues raised in it. Sessions are shown only in projects Jira lets you browse, and people
  are named without avatars. Built from version 11.0.0. See
  [Supported apps](docs/supported-apps.md#capture-for-jira).

* **jira:** Event Calendar for Jira, Aldeva Digital's team and personal calendars, read-only for now, in the
  `eventcalendar_events` toolset that the tool search offers when the app is installed: `eventcalendar_listCalendars`
  lists the calendars you can see; `eventcalendar_findEvents` finds their events between two days by calendar, type
  (such as Out of office or Vacations) or title, with the events you're invited to; and `eventcalendar_getEvent` reads
  one event with its participants and their answers. The app's actions that read events check nothing, so the tools
  keep to the calendars it shows you. People are named by display name only, without email addresses, avatars or
  reminders. Built from version 1.0.6. See [Supported apps](docs/supported-apps.md#event-calendar-for-jira).

* **jira:** QMetry Test Management for Jira, read-only for now, in the `qmetry_tests` toolset that the tool search
  offers when the app is installed: `qmetry_listProjects` lists the projects QMetry is on for; `qmetry_findTestCases`
  and `qmetry_findTestCycles` search a project's test cases and test cycles; `qmetry_getTestCase` reads a test case
  with its steps; and `qmetry_getTestCycle` reads a test cycle with its test cases' latest results. Everything is
  shown only in projects Jira lets you browse, and people are named by display name only. Your Jira token is enough;
  QMetry's own API key isn't needed. Built from version 4.14.7.4. See
  [Supported apps](docs/supported-apps.md#qmetry-test-management-for-jira).

* **jira:** Easy Templates for Jira, read-only for now, in the `easytemplates_templates` toolset that the tool search
  offers when the app is installed: `easytemplates_listTemplates` lists the issue templates, optionally those offered
  in one project, and `easytemplates_getTemplate` reads one with the variables it asks for and the tree of issues it
  creates with the values it fills in. A template is shown only when it is open to all projects or kept to a project
  Jira lets you browse, and people are named by display name only. Built from version 3.0.2. See
  [Supported apps](docs/supported-apps.md#easy-templates-for-jira).

* **jira:** SIL Engine, the SIL language behind Power Scripts, read-only for now, in the `silengine_scripts` toolset
  that the tool search offers when the app is installed: `silengine_listScriptFiles` and `silengine_getScriptFile`
  list and read the SIL Manager's script files; `silengine_searchHelp` and `silengine_getHelpArticle` look up the SIL
  documentation of each routine; and `silengine_getFieldAliases` and `silengine_findFieldUsage` list the aliases
  scripts name custom fields by and find where scripts use a field. SIL Engine answers only Jira administrators, and
  the tools send only paths in the SIL Manager's trees. Nothing is run, checked or saved. Built from version 8.2.1.
  See [Supported apps](docs/supported-apps.md#sil-engine).

* **confluence:** Elements Spreadsheet, spreadsheets on pages, read-only for now, in the `elementsspreadsheet_sheets`
  toolset that the tool search offers when the app is installed: `elementsspreadsheet_findPages` finds the pages that
  show a spreadsheet; `elementsspreadsheet_listPageSpreadsheets` lists a page's spreadsheets; and
  `elementsspreadsheet_getSpreadsheet` reads a sheet's rows as the page shows them, with formulas worked out as of the
  last save, or its stored cells and formulas. The tools check with Confluence that you may see the page, and the page
  a copied spreadsheet is kept on, before asking the app, and read only the spreadsheets a page's own macros name.
  Mentions are given as display names, and comments are counted, not read. Built from version 5.0.9. See
  [Supported apps](docs/supported-apps.md#elements-spreadsheet).

* **confluence:** Handy Macros for Confluence, page statuses and Handy Status values, read-only for now, in the
  `handymacros_statuses` toolset that the tool search offers when the app is installed: `handymacros_findPages` finds
  pages by their page status or a Handy Status value; `handymacros_getPageStatuses` reads a page's status and the
  current value of each Handy Status on it, which readers set as they view the page; `handymacros_getStatusHistory`
  reads who changed one and when; and `handymacros_listStatusSets` lists the statuses to choose from. The tools check
  with Confluence that you may see the page or space before asking the app, read only the statuses a page's own macros
  name, and give people as display names. Built from version 6.0.3. See
  [Supported apps](docs/supported-apps.md#handy-macros-for-confluence).

* **jira:** Requirements & Test Management for Jira, read-only for now, in the `rtm_tests` toolset that the tool search
  offers when the app is installed: `rtm_getTree` reads a project's folder tree of requirements, test cases, test
  plans, test executions or defects; `rtm_getRequirement` reads a requirement with the test cases covering it;
  `rtm_getTestCase` a test case with its steps; `rtm_getTestPlan` a test plan with its test cases and executions; and
  `rtm_getTestExecution` and `rtm_getTestCaseExecution` test runs with their results, step results and defects. Trees
  are read only in projects Jira lets you browse, and every issue the app links is shown only when Jira shows it to
  you, the others counted. People are named by display name only. Built from version 11.6.2-J11. See
  [Supported apps](docs/supported-apps.md#requirements--test-management-for-jira).

* **jira:** Canned Responses Pro Templates for Jira, read-only for now, in the `cannedresponses_templates` toolset that
  the tool search offers when the app is installed: `cannedresponses_listTemplates` lists the reply templates offered to
  you, your own and, in a project Jira lets you browse, the global ones and the project's; `cannedresponses_getTemplate`
  reads one's text with its macros as written. Only templates the app lists for you are read, and templates of other
  scopes are counted without naming them. Built from version 4.0.5. See
  [Supported apps](docs/supported-apps.md#canned-responses-pro-templates-for-jira).

* **jira:** ESU - Progress Bars, Budget & Hierarchy Sum-Up, read-only for now, in the `esu_sumups` toolset that the
  tool search offers when the app is installed: `esu_getSumUp` reads the time, estimates, story points, progress and
  budgets the app sums up an issue's hierarchy, and `esu_listHierarchy` lists the issues those sums cover, with their
  parents. The app is asked only about an issue Jira shows you, and issues of the hierarchy Jira's search doesn't find
  for you are counted without naming them. Built from version 4.9.0.1. See
  [Supported apps](docs/supported-apps.md#esu---progress-bars-budget--hierarchy-sum-up).

* **jira:** Agile User Story Map, Portfolio Roadmaps & Persona for Jira, read-only for now, in the `storymap_maps`
  toolset that the tool search offers when the app is installed: `storymap_listGoals` lists a project's story map goals
  with their people by display name, `storymap_listGoalIssues` the epics and stories on a goal, and
  `storymap_listPersonas`, `storymap_listMilestones` and `storymap_listNotes` its personas, milestones and notes. The
  app is asked only about a project you may browse, and a goal's issues are found with Jira's search as you. Built from
  version 8.0.19-j12. See
  [Supported apps](docs/supported-apps.md#agile-user-story-map-portfolio-roadmaps--persona-for-jira).

* **jira:** easeRequirements - Requirements Management for Jira, read-only for now, in the `easereq_requirements`
  toolset that the tool search offers when the app is installed: `easereq_listProjects` lists the projects it is on
  for, `easereq_getTree` reads a project's requirements tree or one folder of it, `easereq_listChildRequirements` the
  child requirements below an issue, `easereq_getRequirementPaths` where an issue is filed in the trees, and
  `easereq_listBaselines` and `easereq_getBaseline` a project's baselines and the issues each froze with their fields
  then. The app is asked only about a project you may browse, issues are named only when Jira's search finds them for
  you, and a baseline's fields that can name people are left out. Built from version 5.6.1-1950-jira11. See
  [Supported apps](docs/supported-apps.md#easerequirements---requirements-management-for-jira).

* **confluence:** ConfiForms for Confluence, forms on pages and their entries, read-only for now, in the
  `confiforms_forms` toolset that the tool search offers when the app is installed: `confiforms_findPages` finds the
  pages that define a form, `confiforms_listPageForms` lists a page's forms with who may read their entries,
  `confiforms_getFormFields` reads a form's fields, and `confiforms_searchEntries` and `confiforms_getEntry` search and
  read its entries as the form shows them to you. The tools check with Confluence that you may see the page before
  asking the app, read only the forms a page defines, show only your own entries when the form shows people only
  their own, even to form admins, give people as display names, and leave out passwords, files, email addresses and
  references they can't check. Built from version 3.25.17. See
  [Supported apps](docs/supported-apps.md#confiforms-for-confluence).

* **confluence:** Open API Documentation for Confluence, OpenAPI and Swagger descriptions shown on pages, read-only,
  in the `openapidocs_specs` toolset that the tool search offers when the app is installed: `openapidocs_findPages`
  finds the pages that show one, `openapidocs_listPageSpecs` lists a page's descriptions, `openapidocs_getSpec` reads
  one's summary and its operations a page at a time, `openapidocs_getOperation` an operation's parameters, request
  body and responses, and `openapidocs_getSchema` a schema's properties. The tools read the page through Confluence as
  you, read only the descriptions its own macros hold, never fetch a URL a macro names or read the credentials it
  keeps, and leave out examples and contact details. Descriptions are read whether written in JSON or YAML.
  `openapidocs_updateSpec`, in the `openapidocs_edit` toolset that is off by default and left out in read-only mode,
  replaces a page's description with a new one in JSON or YAML, for example from a scheduled job that keeps the page
  in step with its API: it saves the page's next version as you, changes only that macro's description, keeps the
  rest of the page and the macro's credentials byte for byte, and refuses a description that isn't a readable OpenAPI
  or Swagger one, a macro that shows a URL, and a page that changed since the version you give. Built from version
  5.4.4. See [Supported apps](docs/supported-apps.md#open-api-documentation-for-confluence).

* **confluence:** Easy Dropdown Menu, dropdown and status menus on pages, read-only for now, in the
  `easydropdown_menus` toolset that the tool search offers when the app is installed: `easydropdown_findPages` finds
  pages by the option chosen in a dropdown or status menu on them, `easydropdown_listSets` lists the option sets kept
  for everyone and for a space, `easydropdown_getSet` reads a set's options, and `easydropdown_getSetHistory` who
  added, renamed, recoloured, deleted or restored its options, and when. The app answers for any space; the tools ask
  Confluence first whether you may see the space, read a set's history only once the app lists the set there, find
  pages with Confluence's own search, and give people as display names. Built from version 8.1.1. See
  [Supported apps](docs/supported-apps.md#easy-dropdown-menu).

* **jira:** Agile Poker for Jira, estimation sessions, read-only for now, in the `agilepoker_sessions` toolset that the
  tool search offers when the app is installed: `agilepoker_listSessions` lists a board's interactive, scoped and
  asynchronous sessions, `agilepoker_getSession` reads one with its participants by display name and its reference
  issues, `agilepoker_getRounds` its rounds with how many voted on each issue and, once a round has ended, every vote
  and comment, and `agilepoker_getBoardSettings` a board's deck and the fields estimates go to. The tools read only the
  sessions the app shows you, on boards Jira shows you, and name an issue only when Jira's search finds it for you.
  Built from versions 6.1.2 and 5.7.2. See [Supported apps](docs/supported-apps.md#agile-poker-for-jira).

* **jira:** Power Scripts for Jira, where it runs SIL scripts, read-only for now, in the `powerscripts_config` toolset
  that the tool search offers Jira administrators when the app is installed: `powerscripts_getOverview` sums it up,
  `powerscripts_listListeners`, `powerscripts_listScheduledJobs`, `powerscripts_listIssuePanels` and
  `powerscripts_listLiveFields` list the scripts it runs on events, on a schedule, in issue panels and on issue
  screens, and `powerscripts_getWorkflowScripts` reads a project's workflow for an issue type with each transition's
  conditions, validators and post functions and the SIL scripts they run. A job's arguments are counted, not shown,
  and people are named by display name. Built from version 8.2.1. See
  [Supported apps](docs/supported-apps.md#power-scripts-for-jira).

* **jira:** Slack for Jira Data Center, read-only for now, in the `slack_issues` toolset that the tool search offers
  when the app is installed: `slack_getIssueMentions` reads the Slack messages that mention an issue, with their
  channel, author and text, `slack_getIssueChannel` an issue's dedicated Slack channel, and `slack_listWorkspaces` the
  linked workspaces. Only issues you may browse are read, and only messages in the channels Slack shows your own linked
  Slack account; a private channel's name is given only when your account can open it. Built from versions 5.0.4 and
  6.0.0. See [Supported apps](docs/supported-apps.md#slack-for-jira-data-center).

* **jira:** Enterprise Mail Handler for Jira (JEMH), read-only for now, in the `jemh_mail` toolset that the tool search
  offers when the app is installed: `jemh_getStatus` checks that JEMH is receiving and sending mail, with the last
  error doing either, `jemh_listProfiles` lists its mail profiles, and `jemh_listIncomingMail` reads what it did with
  each mail a project received: its state, outcome, the issues it created, commented on or updated, and any error. The
  first two are offered to Jira administrators only, as JEMH answers no one else; the mail audit also answers the
  project's administrators, and names only issues you may browse. Senders, subjects and the mail itself are never
  given, and mail addresses in text are replaced. Built from version 7.0.2. See
  [Supported apps](docs/supported-apps.md#enterprise-mail-handler-for-jira-jemh).

* **jira:** Automated Release Notes & Reports for Jira, read-only for now, in the `releasenotes_rules` toolset that the
  tool search offers when the app is installed: `releasenotes_listRules` and `releasenotes_getRule` show which rules
  build a project's release notes, what triggers them, and where each action sends or publishes them, with the people,
  groups and roles an email goes to counted or named; `releasenotes_listTemplates` and `releasenotes_getTemplate` read
  the templates a project can use, the body as text; and `releasenotes_listExecutions` reads what each run built, sent
  or failed to send, naming a highlighted issue only when you may browse it. The app answers people who may browse the
  project and manage its release notes there. Mail addresses, endpoints, tokens, webhook URLs and channel ids are never
  given, and nothing is built, sent or run. Built from version 8.5.3. See
  [Supported apps](docs/supported-apps.md#automated-release-notes--reports-for-jira).

* **confluence:** Requirement Yogi for Confluence, requirements written on pages, read-only for now, in the
  `requirementyogi_requirements` toolset that the tool search offers when the app is installed:
  `requirementyogi_searchRequirements` searches a space's requirements with the app's own syntax, now or in a baseline,
  `requirementyogi_getRequirement` reads one with its properties, the pages that refer to it, the keys of its Jira
  issues and its dependencies, and `requirementyogi_listBaselines` lists a space's baselines. The app checks the space
  but not a page's restrictions; the tools ask Confluence first whether you may see the space, and name a requirement,
  a referring page or a dependency only when Confluence's search finds its page for you. Jira issues are given by key
  only. Built from version 4.7.3. See [Supported apps](docs/supported-apps.md#requirement-yogi-for-confluence).

* **jira:** Project Configurator for Jira, read-only for now, in the `projectconfigurator_history` toolset that the
  tool search offers when the app is installed: `projectconfigurator_listHistory` reads the configuration exports and
  imports it ran, newest first, with when, the result, who ran them by display name and the kinds of files they kept,
  and `projectconfigurator_listExportSettings` and `projectconfigurator_listImportSettings` list the settings saved
  for reuse. The app answers system administrators only, so the tools are offered to no one else. An export setting's
  projects are named only when Jira lists them for you. Paths on the server and usernames are never given, and nothing
  is exported, imported or simulated. Built from version 5.2.1. See
  [Supported apps](docs/supported-apps.md#project-configurator-for-jira).

* **jira:** Capacity Tracker, read-only for now, in the `capacitytracker_capacity` toolset that the tool search offers
  when the app is installed: `capacitytracker_getBoardCapacity` reads a board's capacity report, with each person's
  remaining capacity, assigned hours and story points, working days and issues in its active and future sprints or
  versions, `capacitytracker_listMultiProjectReports` lists the multi-project reports saved, and
  `capacitytracker_listTemplates` and `capacitytracker_getTemplate` read the capacity templates, for Jira
  administrators only. A board is read only when Jira shows it to you, and issues, boards, projects and people only
  when Jira shows them to you; people are named by display name. Nothing is saved, and API keys are never read. Built
  from version 1.3.4. See [Supported apps](docs/supported-apps.md#capacity-tracker).

* **confluence:** Excel-like Tables for Confluence, spreadsheet tables on pages, read-only for now, in the
  `excelliketables_tables` toolset that the tool search offers when the app is installed: `excelliketables_findPages`
  finds the pages that show a table, `excelliketables_listPageTables` lists a page's tables with their titles and when
  and by whom each was last saved, by display name, and `excelliketables_getTable` reads a sheet's cells, formulas and
  links as of its last save, a page of rows at a time. The app keeps each table as a file attached to its page, so the
  tools read the page, the file and the title through Confluence as you, and only on pages you may see. Tables in page
  templates aren't read. Built from version 2.1.0. See
  [Supported apps](docs/supported-apps.md#excel-like-tables-for-confluence).

* **jira:** QAlity Plus - Test Management for Jira, read-only for now, in the `qality_tests` toolset that the tool
  search offers when the app is installed: `qality_listTestCycles` lists a project's test cycles with their status
  totals, `qality_getTestCycle` reads a cycle's test cases with each one's status, tester and linked bugs,
  `qality_listFolders` lists a project's test case folders or one folder's subfolders and test cases,
  `qality_getTestSteps` reads a test case's steps, and `qality_listExecutions` the history of its executions with each
  step's result. A cycle is read only in a project you may browse and a test case only when Jira shows it to you; test
  cases and linked issues Jira's search doesn't find for you are counted, not named, and testers are named by display
  name. Attachments are counted, never downloaded, and nothing is executed or changed. Built from version 3.0.15. See
  [Supported apps](docs/supported-apps.md#qality-plus---test-management-for-jira).

### Bug Fixes

* **jira:** the workflow rule tools failed on a transition that several statuses share (a "common" transition, as in
  Jira Service Management's workflows): Jira's rule pages answered 404 without a step, and the tools now send one.
* **jira:** tools that need a newer version of an app now say so, where they said "not found". BigPicture's global team,
  team member, holiday plan and workload plan tools name the version that added them: 8.70.1.3 on Jira 10, 8.70.11.3 on
  Jira 11. `jmwe_getWorkflowExtensions` says that JMWE 9.3.6 has no configuration export to read, and points to
  `jira_getWorkflowDefinition` instead.
* **docs:** the app tables gave OKR in Jira's and Elements Connect's tool counts as their versions; they now say 10, and
  7 and 8.

### Security

* **jira:** the administrator session may open the issue configuration pages these tools use, each named in the
  server, besides the workflow pages: statuses, resolutions, priorities, screens, field configurations, their schemes,
  custom field options, and a project's screen, field configuration and workflow schemes. Users and groups, apps, the script console, licences and system settings stay
  out of reach.
* **jira:** delete tools refuse an item that a scheme, workflow or project still uses, and say what uses it. Jira 11
  deletes a screen that a screen scheme uses even though its page says it can't.

### Dependencies

* `@modelcontextprotocol/server` 2.5.0, `@inquirer/prompts` 10.0.0 and `@napi-rs/keyring` 2.1.3; `yaml` 2.9.1 is new in
  the Confluence server, for OpenAPI descriptions written in YAML.
* `@inquirer/prompts` 10, which only `setup` uses, supports Node.js 22.22.2 or later, 24.15 or later, and 26 or later. On
  Node.js 23, 24.0 to 24.14 and 25, npm shows a warning when it installs a server.

## [0.50.0](https://github.com/tekthar/atlassian-data-center-mcp/releases/tag/v0.50.0) (2026-12-08)

**Files with your OK, and workflow administration.** Attaching files works with no settings: each server keeps a
**Jira files** or **Confluence files** folder in your Documents folder, and the agent can ask for a file anywhere on
your computer. The server asks you itself before it reads one, in the chat or on a page in your browser, and you can
tell it to stop asking until you restart, or for good. Workflows can now be changed too: statuses and transitions with
your token alone, and conditions, validators, post functions and whole workflows in a short session you approve with
your Jira password on a page on your own computer. A tool that's switched off now says so, with the steps to turn it
on.

**Upgrading:** each server now keeps its settings in `~/.mcp-<product>-dc/settings.env` and its token under the
keychain service `mcp-<product>-dc`. It copies both from `~/.atlassian-dc-mcp` and the `atlassian-dc-mcp` service the
first time it starts, so there is nothing to redo. `install` now lists a server under its package name, such as
`mcp-jira-dc`. In Claude Code, remove an entry an earlier version added with `claude mcp remove jira`.

Also new: a `jira_workflows` toolset that reads statuses, workflow schemes and workflows with your token alone,
`jira_admin_fields` for field configurations and custom field options, a service desk's portal groups, and read-only
tools for seven more apps: The Scheduler, Easy Agile TeamRhythm, AIO Tests, Planning Poker, Exalate, Configuration
Manager for Jira and Issue Templates for Jira.

### Features

* **jira, confluence:** Attaching files works with no settings. Each server keeps a folder, **Jira files** or
  **Confluence files** in the person's Documents folder (the one Windows Explorer shows, even when OneDrive moved it),
  and uploads come from it and saved downloads go to it.
  * `jira_requestFile` / `confluence_requestFile` gets a file from anywhere on the computer: the server checks its type
    and size, asks the person itself (in the chat through MCP elicitation, or on a one-time page in their browser), and
    on Allow copies it into the folder. The copy is removed once it's attached. With no path, the page offers a file
    picker. The client's own "always allow" never answers this question.
  * Besides Allow and Deny, the question offers **Allow until restart**, remembered until the server restarts, and
    **Always allow**, which saves `<PRODUCT>_FILES_ASK=never` in the settings file `setup` wrote. Then later files
    are copied without a question; the type and size checks still apply, and each result tells the agent the file
    was sent without asking and how to have the question back.
  * Only documents, images, videos, audio, logs and zip files are copied in; `.json`, `.env`, `.pem`, scripts and
    files with no extension are refused, with the steps to allow a type (`JIRA_FILES_TYPES=default,json`). Files the
    person puts in the folder themselves can always be attached.
  * Before asking, Jira's own attachment limit is checked, so "Jira accepts files up to 10 MB; this one is 54 MB"
    comes back at once instead of a failed upload.
  * `jira_listFiles` / `confluence_listFiles` list the folder. `save: true` on a download is always offered and saves
    under the issue key or page id; a taken name gets " (2)", and large files are written to disk as they arrive.
    Since a download can now write to disk, `jira_downloadAttachment` and `confluence_downloadAttachment` are marked
    as writing tools: the client asks before them as for other writes, and `jira_runCode` no longer calls the Jira one.
  * New settings: `<PRODUCT>_FILES=off`, `<PRODUCT>_FILES_DIR`, `<PRODUCT>_FILES_TYPES`, `<PRODUCT>_FILES_ASK`
    (`page` or `never`).
    Upload and download limits default to 100 MiB and 500 MiB for the folder. The `<PRODUCT>_ATTACHMENTS_*` settings
    still work and win when set.

* **jira, confluence, bitbucket:** A tool that's switched off now says so, with the steps to turn it on. The tool
  search finds it, marked `"available": false`, with why it's off and numbered steps: the exact line to add to the
  settings file `setup` wrote (or to the MCP client's configuration, when that's where the setting is), then restart.
  This covers opt-in tools (`jira_deleteVersion`, the ScriptRunner and JMWE tools that run code), delete tools whose
  toolset isn't in `TOOLSETS`, write tools in read-only mode, and tools the account lacks the permission for. In
  Bitbucket, `bitbucket_mergePullRequest` and `bitbucket_declinePullRequest` are listed while off and answer with
  their steps.

* **jira:** The Scheduler, read-only for now:
  * `thescheduler_getRunHistory` reads what scheduled issues did when they ran: the issue each run created and its status, any subtasks, who or what triggered it, and why a run failed. It takes a scheduled issue or a project, the latest runs or those since a day, and only failures if asked;
  * `thescheduler_getUpcomingRuns` sees when scheduled issues will next create issues, and what each run is expected to do;
  * `thescheduler_getScheduledIssues` lists a project's scheduled issues with their state, triggers, calendar, next and last run and any problems that stop them;
  * `thescheduler_getScheduledIssue` reads one in full: the fields it sets, its due date rule, priority and link options, its calendar's days off and who it is shared with;
  * `thescheduler_getProjects` lists the projects whose scheduled issues you may browse.

  The tools read only projects that have The Scheduler switched on, where you have access to it and may browse the project. See [Supported apps](docs/supported-apps.md#the-scheduler).

* **jira:** a `jira_workflows` toolset, reached through the tool search, for writing up how a project's workflows run ([#147](https://github.com/tekthar/atlassian-data-center-mcp/issues/147)):
  * `jira_getStatuses` lists every status with its category, or a project's statuses and which ones each issue type uses;
  * `jira_getProjectWorkflowScheme` names the workflow each of a project's issue types uses. Jira serves the scheme to the project's administrators and to Jira administrators; anyone else gets the statuses each issue type uses, with a note saying why;
  * `jira_getWorkflow` reads a workflow's statuses with their categories, and each transition with its name, source statuses, target status and screen, marking initial, global and looped transitions. With `draft`, it reads an active workflow's draft when it has one, and never creates one. It uses the workflow designer's own REST API, which Atlassian doesn't document; the route and its response were read from Jira Software 11.3.13.

* **jira:** `jira_getRequestTypeGroups` lists a service desk's portal groups, and `jira_getRequestTypes` now names the groups each request type is listed under, next to their ids ([#147](https://github.com/tekthar/atlassian-data-center-mcp/issues/147)).

* **jira:** Workflow administration through Jira's admin pages, in a short session a person approves with their
  password. The tools are **elevated**: they're in the tool search, marked `"elevated": true`, and shown only to Jira
  administrators.
  * Run an elevated tool without a session and it asks for one: the server opens a one-time page on the person's
    computer in their browser, and waits up to 40 seconds. They check the code, type their Jira password there, never
    to the agent, and the tool carries on. The server signs a session in the way Jira's login page does, as the
    token's own account, and passes "Administrator Access". Approve later, and the agent runs the tool again.
  * The session lasts `JIRA_ADMIN_ACCESS_MINUTES` at most (default 10), keeps itself from lapsing, and checks Jira
    on request with `jira_getAdminAccess`. It ends with `jira_endAdminAccess`, at its limit, or when Jira ends it.
    `jira_requestAdminAccess` asks for one up front.
  * `jira_getWorkflowDefinition`, `jira_getWorkflowRuleTypes`, `jira_addWorkflowRule` and `jira_deleteWorkflowRule`
    read a workflow and add or delete conditions, validators and post functions, including apps' types and types
    with settings.
  * `jira_createWorkflow`, `jira_copyWorkflow`, `jira_updateWorkflow`, `jira_importWorkflowXml` and
    `jira_deleteWorkflow` manage workflows. `jira_deleteWorkflow` needs `TOOLSETS`, like every delete tool.
  * Rule types that run scripts, settings that hold code and XML that runs inline code are refused, unless
    `JIRA_ADMIN_ALLOW_SCRIPTED_RULES=true`. `jira_runCode` never calls an elevated tool.

  See [Administration](packages/jira/README.md#administration)
  ([#148](https://github.com/tekthar/atlassian-data-center-mcp/issues/148)).

* **jira:** a `jira_admin_workflow_designer` toolset changes a workflow's statuses and transitions with the token alone,
  through the REST API behind Jira's workflow designer: no password and no session to approve. Its tools are shown
  only to Jira administrators.
  * `jira_addWorkflowStatus` adds an existing status or creates one; `jira_updateStatus` renames a status or changes
    its description or category; `jira_removeWorkflowStatus` removes one once Jira's own check allows it.
  * `jira_addWorkflowTransition`, `jira_updateWorkflowTransition` and `jira_deleteWorkflowTransition` add, change and
    delete normal, global and looped transitions: their names, screens, the status they go to and the statuses they
    leave from.
  * An active workflow is changed in its draft, as in Jira's own editor, and `jira_publishWorkflowDraft` and
    `jira_discardWorkflowDraft` publish or discard it. Publishing stops at a critical problem unless told otherwise,
    and keeps no copy of the version it replaces.
  * Each change is read back from the workflow before the tool answers, with the problems the diagram editor would
    show. Removing, deleting, publishing and discarding are destructive, so they need `TOOLSETS`.

  The routes were read from Jira Software 11.3.13. See
  [Statuses, transitions and drafts](packages/jira/README.md#statuses-transitions-and-drafts)
  ([#148](https://github.com/tekthar/atlassian-data-center-mcp/issues/148)).

* **jira:** a `jira_admin_fields` toolset administers field configurations and custom field options with the token
  alone, through the REST API behind Jira's own admin pages. Its changes are shown only to Jira administrators.
  * `jira_getFieldConfiguration` reads a field configuration's fields a page at a time, which are required or hidden
    and whether Jira lets that change, with the projects that use it. `-1` is the default configuration.
  * `jira_updateFieldConfigurationItem` makes a field required or optional, or hides or shows it. Fields Jira always
    needs, fields an app locks, and a field both required and hidden are refused before anything is sent.
  * `jira_getCustomFieldContexts` lists a custom field's contexts, with the projects and issue types each applies to;
    `jira_getCustomFieldOptions` reads a context's options in order, disabled ones included.
  * `jira_replaceCustomFieldOptions` replaces every option of a context, which is the only option change Jira's REST
    API offers. Jira gives every option a new id, so issues lose the values they held: the tool counts those issues
    and refuses while there are any, unless `issuesMayLoseValues` is set. It's destructive, so it needs `TOOLSETS`.
  * Each change is read back before the tool answers.

  The routes were read from Jira Software 11.3.13. See
  [Fields and options](packages/jira/README.md#fields-and-options)
  ([#148](https://github.com/tekthar/atlassian-data-center-mcp/issues/148)).

* **jira:** Easy Agile TeamRhythm, read-only for now:
  * `teamrhythm_getActionItems` finds the action items a board's retrospectives raised, open, complete or all, with their assignees and linked Jira issues;
  * `teamrhythm_getRetros` lists a board's retrospectives, newest first;
  * `teamrhythm_getRetro` opens a retrospective: its columns and cards with vote totals, reactions and comments, its groups, participants and mood survey, without who wrote anonymous cards;
  * `teamrhythm_getRetroTemplates` lists the retro templates a board can use;
  * `teamrhythm_getStoryMap` reads how a board's story map is set up: its saved views and filters, its third level and the fields its cards show.

  The tools read only boards you may view. See [Supported apps](docs/supported-apps.md#easy-agile-teamrhythm).

* **jira:** AIO Tests, read-only for now:
  * `aiotests_getRequirementCoverage` finds the cases that cover a Jira issue, with their newest runs and how their latest results add up;
  * `aiotests_getTestCases` lists a project's test cases, a page at a time;
  * `aiotests_getTestCase` opens a case: its steps with data and expected results, custom fields, data set parameters and, when asked, comments;
  * `aiotests_getTestCycles` lists a project's test cycles;
  * `aiotests_getTestCycle` opens a cycle with its totals: cases, runs, effort, and how many cases stand at each run status;
  * `aiotests_getCycleRuns` reads a cycle's runs: each case's assignee, latest status and newest runs, with step results and the defects raised.

  The tools read only projects that have AIO Tests turned on and that you may browse. See [Supported apps](docs/supported-apps.md#aio-tests).

* **jira:** Planning Poker, read-only for now:
  * `planningpoker_findIssueEstimates` finds how an issue was estimated: the games that have it, and its rounds with every vote and the accepted estimate;
  * `planningpoker_getGames` lists the estimation games, by state, name or the days they were updated;
  * `planningpoker_getGame` opens a game: its players, the issues it still has to estimate, and who has voted in the current round, with the votes only once the cards are shown;
  * `planningpoker_getRounds` reads a game's finished rounds, with every vote, who didn't vote, the accepted estimate and how long each took.

  The tools read only the games Planning Poker shows you, and never a game's admin password. See [Supported apps](docs/supported-apps.md#planning-poker).

* **jira:** Exalate, read-only for now:
  * `exalate_getIssueSyncStatus` tells whether an issue is synced, on which connections, and where its twin is, with its key, summary and link;
  * `exalate_getErrors` and `exalate_getError` read the sync errors, for a connection or an issue, with a stack trace when asked;
  * `exalate_getSyncQueue` reads the outgoing and incoming sync queue, to see why a change hasn't arrived;
  * `exalate_getConnections` lists the connections with their status, the remote side, what they have under sync and whether they have errors, never their credentials;
  * `exalate_getTriggers` lists the JQL triggers that put issues under sync.

  Anyone who may browse an issue can check its sync status; Exalate answers the other tools to Jira administrators only. See [Supported apps](docs/supported-apps.md#exalate).

* **jira:** Configuration Manager for Jira (CMJ) by Appfire, read-only for now:
  * `cmj_getSnapshots` lists the configuration snapshots, newest first, with their projects, type, status, counts and what each includes;
  * `cmj_getAuditLog` reads the audit log of snapshot creations and deployments: when, by whom, and whether each succeeded, warned or failed;
  * `cmj_getAuditLogEntry` reads one entry's details, the steps of a deployment and what it changed, searchable by an object's name;
  * `cmj_getDeploymentStatus` checks a deployment started through CMJ's API.

  CMJ answers Jira administrators only, so for anyone else detection leaves its tools out. See [Supported apps](docs/supported-apps.md#configuration-manager-for-jira).

* **jira:** Issue Templates for Jira by Intenso, read-only for now:
  * `issuetemplates_getTemplates` lists the templates by category, project or issue type, optionally only enabled or disabled ones;
  * `issuetemplates_getAvailableTemplates` lists the templates offered when creating an issue of a type in a project, or on an existing issue, as the create dialog's picker shows them;
  * `issuetemplates_getDefaultTemplates` gives a project's default template for each issue type and request type, with the transitions it runs;
  * `issuetemplates_getCategories` lists the template categories, or one category's templates.

  See [Supported apps](docs/supported-apps.md#issue-templates-for-jira).

### Project

* **all servers:** each server now goes by its own name, so it no longer shares anything with the project these
  servers started from, and both can be installed side by side:
  * settings: `~/.mcp-jira-dc/settings.env` (was `~/.atlassian-dc-mcp/jira.env`), and the same for Confluence and
    Bitbucket;
  * the token: keychain service `mcp-jira-dc` (was `atlassian-dc-mcp`);
  * the audit log: `~/.mcp-jira-dc/audit/` (was `~/.atlassian-dc-mcp/audit/`);
  * the settings every server reads: `MCP_DC_CONFIG_FILE`, `MCP_DC_KEYCHAIN`, `MCP_DC_AUDIT`, `MCP_DC_AUDIT_FILE`
    and `MCP_DC_REQUEST_TIMEOUT_MS` (were `ATLASSIAN_DC_MCP_*`);
  * `install` lists the server under its package name, `mcp-jira-dc`, instead of `jira`, which another server may
    already use. In Claude Desktop, an entry an earlier version added as `jira` is replaced; in Claude Code, remove
    it yourself with `claude mcp remove jira`.

  Nothing needs redoing: the first time a server starts, it copies the settings and token an earlier version saved
  to its own file and keychain entry. It never changes or deletes the old ones, which the other project may still
  use. The `ATLASSIAN_DC_MCP_*` settings still work when the `MCP_DC_*` one isn't set. The internal workspace is
  now `@mcp-dc/common`.

### Bug fixes

* **all servers:** settings in the file `setup` writes (`~/.mcp-<product>-dc/settings.env`) and in the file named by
  `MCP_DC_CONFIG_FILE` now take effect beyond the connection: `TOOLSETS`, `READ_ONLY_MODE`, the opt-in
  flags and the attachment settings there used to be ignored, though the README said every setting could live in
  those files. The MCP client's environment still wins; the token and host stay out of the environment.

### Documentation

* the Jira README says plainly that the Jira Service Management toolsets are never offered through `jira_searchTools` and must be named in `TOOLSETS`, and explains how to check which apps detection found: `doctor`, Claude Desktop's server log, `jira_findAppGaps` and `JIRA_APPS`. A report that only Jira's own toolsets were offered on an instance with apps turned up no bug in detection: the toolsets it listed match a version before 0.49.0, and detection leaves out an app whose check fails, warning only on stderr, which Claude Desktop keeps in its log ([#147](https://github.com/tekthar/atlassian-data-center-mcp/issues/147)).

## [0.49.0](https://github.com/tekthar/atlassian-data-center-mcp/releases/tag/v0.49.0) (2026-12-03)

**The app tools, run for real.** Eleven apps and Jira Service Management's service desk tools are now
**Stable**: their tools were run against a live Jira 11.3.13, and the bugs those runs found are fixed below. Seventeen
more apps have tools, for 231 tools across 28 apps. When no tool can do a task, the agent drafts a GitHub issue asking
for one, for you to review and submit.

| What your teams use | Stable | New in 0.49.0 |
|---|---|---|
| Service management | Jira Service Management, Assets, Refined for JSM, Time to SLA | Assets (with creating and updating objects), Refined for JSM, Time to SLA, Extension for JSM, and JSM requests, approvals and participants |
| Planning | BigPicture, Advanced Roadmaps | Advanced Roadmaps, Tempo Capacity Planner, Gantt Charts for Structure, WBS Gantt-Chart, BigGantt, BigTemplate |
| Test management and automation | Zephyr, ScriptRunner 10, JMWE | Jira Workflow Toolbox |
| Tables, checklists and dashboards | STAGIL Tables and Checklists, Rich Filters | STAGIL Tables and Checklists, Smart Checklists, Rich Filters |
| Code, notifications and email | Inbox for Jira | Git Integration for Jira, Inbox for Jira, Email This Issue |

The other apps' tools are still beta: built from each app's newest Data Center build, not yet run against a live
instance. [Supported apps](docs/supported-apps.md) records each app's status and how it was checked.

On Jira 11, the servers no longer offer tools for apps that aren't installed: Jira 11 answers an unknown REST path with
its login page, which the servers now read as a 404 ([#67](https://github.com/tekthar/atlassian-data-center-mcp/issues/67)).

### Dependencies

* `@inquirer/prompts` 8.8.1.

### Bug fixes

* **jira:** BigPicture calls made at the same moment each fetched their own token from `/system/auth`; they now share
  one fetch.
* **jira:** a BigPicture call refused for its token was reported as refused without fetching a new token and trying
  once more, as the client meant to; it now retries first.
* **jira:** `refined_findInPortal` never found a request type: Refined 4 answers the search with a bare list. It also
  explains Refined's 500 for a portal the user may not view as a refusal
  ([#128](https://github.com/tekthar/atlassian-data-center-mcp/issues/128)).
* **jira:** STAGIL select cells couldn't be set: STAGIL 4.0.13 takes option names only as a list. They are sent as a
  list, matched to the column's options in any case, and an unknown option is refused with the options there are; a
  table whose checklist is switched off is explained
  ([#126](https://github.com/tekthar/atlassian-data-center-mcp/issues/126)).
* **jira:** Advanced Roadmaps fixes from a live run ([#124](https://github.com/tekthar/atlassian-data-center-mcp/issues/124)):
  `roadmaps_getPlans` failed while there were no plans and on a page past the last, which the app answers with a 500;
  errors carried the app's 75 KB stack traces; `roadmaps_getPerson` found no one by username; and a plan's sources
  are named.
* **jira:** `tts_getSlaDefinitions` read Time to SLA's older `/sla` routes, which describe Time to SLA 12's SLAs
  without their goals or rules; it now reads `/sla-configurations`, with each SLA's start, stop, pause and reset rules
  and goals by name. An SLA that doesn't apply to an issue no longer reads as running in `tts_getIssueSlaHistory`
  ([#122](https://github.com/tekthar/atlassian-data-center-mcp/issues/122)).
* **jira:** Assets fixes from a live run ([#119](https://github.com/tekthar/atlassian-data-center-mcp/issues/119)):
  * `assets_getObjectTypes` found nothing by `search`, which Assets ignores; the tool matches names itself;
  * `assets_getObjectTickets` gave its JQL URL-encoded, now decoded as `unresolvedJql`, and never said there were more;
  * objects repeated their key and dates in display format, and dates came as `30/Nov/26`; system attributes are left
    out, and dates are ISO 8601;
  * history now marks an object's creation.
* **jira:** on Jira 11, the server found apps that weren't installed and offered their tools, which then returned
  Jira's login page. Jira 11 answers a REST path that nothing serves with a redirect to the login page instead of a
  404, even for a valid token, and the server read the login page as a success. Such a redirect now counts as a 404
  ([#67](https://github.com/tekthar/atlassian-data-center-mcp/issues/67)).
* **confluence, bitbucket:** the same login-page redirect is now read as a 404 in the Confluence and Bitbucket servers,
  whose request cores are separate copies of Jira's: a REST call that lands on Confluence's `login.action` or
  Bitbucket's `login` page. Confluence app detection no longer counts draw.io or Gliffy as installed when the
  instance answers that way, and a call no longer returns a login page as its result. The question was left open in
  [#67](https://github.com/tekthar/atlassian-data-center-mcp/issues/67).
* **jira:** `jira_createCustomerRequest` sent priority and component names as plain strings, which Jira Service
  Management refuses. They are now mapped to ids, like select options
  ([#68](https://github.com/tekthar/atlassian-data-center-mcp/issues/68)).
* **jira:** `scriptrunner_listBuiltInScripts` gave no class names on ScriptRunner 10.20, which sends them as `class`,
  so the built-in script tools couldn't be called. Both spellings are read now
  ([#70](https://github.com/tekthar/atlassian-data-center-mcp/issues/70)).
* **jira:** `scriptrunner_validateBuiltInScript` reported refused values as a failed call with a 500, which is how
  ScriptRunner 10.20 answers them. It now returns `valid: false` with the errors by field, or `valid: true`
  ([#71](https://github.com/tekthar/atlassian-data-center-mcp/issues/71)).
* **jira:** ScriptRunner behaviours can be changed the way the tools describe: a behaviour read with
  `scriptrunner_getBehaviours` can be sent back to `scriptrunner_saveBehaviour`, which refused its `null` values. One
  behaviour now reads with its real on/off state, and the initialiser's shape is described, since ScriptRunner keeps
  no script given any other way ([#72](https://github.com/tekthar/atlassian-data-center-mcp/issues/72)).
* **jira:** an unknown scripted field, scheduled job, REST endpoint or fragment id is reported as not found, instead
  of a success with no data ([#73](https://github.com/tekthar/atlassian-data-center-mcp/issues/73)).

* **jira:** `jmwe_getWorkflowExtensions` listed every workflow and showed no JMWE extensions on any. It now reads JMWE's
  configuration export, lists only the workflows that have JMWE extensions, and gives one workflow's extensions by
  transition with their settings ([#103](https://github.com/tekthar/atlassian-data-center-mcp/issues/103)).
* **jira:** the JMWE tools no longer pass on the admin pages' markup, XML and stack traces. Extensions come without
  their `html`, with their settings as `args` instead of XML; lists that skip content leave out the emptied lists;
  `jmwe_getLogs` leaves out stack traces, which `jmwe_getLogDetails` keeps
  ([#104](https://github.com/tekthar/atlassian-data-center-mcp/issues/104)).
* **jira:** `jmwe_runScheduledAction` refuses an unknown action, where it reported it started; `jmwe_getLogs` takes a
  username in `triggeredBy`, where JMWE matched only user keys; and an unknown shared script is reported as not found
  ([#105](https://github.com/tekthar/atlassian-data-center-mcp/issues/105)).

* **jira:** `zephyr_createTestPlan` refused Zephyr 12's test cycle keys, such as `QA-C1`, expecting the older `QA-R1`.
  Both are accepted now, and the examples use `QA-C`
  ([#108](https://github.com/tekthar/atlassian-data-center-mcp/issues/108)).
* **jira:** a Zephyr result recorded without `executedBy` had no executor, and a username there was refused. The tools
  now send the token's own user when it is left out, and look up the user key for a username
  ([#109](https://github.com/tekthar/atlassian-data-center-mcp/issues/109)).

* **jira:** every BigPicture tool failed with a personal access token, and detection left BigPicture out: BigPicture's
  own JWT filter guards its public API and answered 500. The tools now get BigPicture's token from `/system/auth`,
  send it as `bp-authorization`, and renew it before it expires
  ([#114](https://github.com/tekthar/atlassian-data-center-mcp/issues/114)).
* **jira:** BigPicture 8.70 wraps its answers in `cargo`, which broke the box hierarchy's archived filter, the issues a
  box plans, and capacity. The tools unwrap it, report BigPicture's 410 for a box as not found, and give single-value
  fields such as a summary as their value ([#115](https://github.com/tekthar/atlassian-data-center-mcp/issues/115)).
* **jira:** BigPicture refused the issue keys `bigpicture_getIssueBoxes`, `bigpicture_getIssueFields` and
  `bigpicture_updateIssueField` sent. They now send BigPicture's task key for the issue. `bigpicture_getIssueFields`
  reads every field when none are named, which BigPicture refused, and an issue no box plans is told as such
  ([#116](https://github.com/tekthar/atlassian-data-center-mcp/issues/116)).

### Documentation

* Rich Filters for Jira Dashboards was run again with static, dynamic and smart filters, views, a queue and a
  dashboard gadget configured. Rich Filters checks JQL only when it is saved, so a clause whose field was deleted later
  still reads as valid: the docs said otherwise, and `richfilters_getRichFilter` now tells the agent to check such a
  clause with `richfilters_validateJqlClause` ([#132](https://github.com/tekthar/atlassian-data-center-mcp/issues/132)).
* Refined for Jira Service Management, Rich Filters for Jira Dashboards and Inbox for Jira are **Stable**: their tools
  were run against Refined 4.0.13, Rich Filters 4.1.0-jira11 and Inbox 6.1.1 on Jira 11.3.13. See
  [Supported apps](docs/supported-apps.md#refined-for-jira-service-management).
* STAGIL Tables and Checklists is **Stable**: its 8 tools were run against STAGIL 4.0.13 on Jira 11.3.13. See
  [Supported apps](docs/supported-apps.md#stagil-tables-and-checklists).
* Advanced Roadmaps is **Stable**: its 6 tools were run against the Advanced Roadmaps bundled with Jira Software
  11.3.13. See [Supported apps](docs/supported-apps.md#advanced-roadmaps).
* Time to SLA is **Stable**: its 5 tools were run against Time to SLA 12.1.1 on Jira 11.3.13. See
  [Supported apps](docs/supported-apps.md#time-to-sla).
* Assets is **Stable**: its 9 tools were run against Assets 21.3.13 on Jira Service Management 11.3.13. See
  [Supported apps](docs/supported-apps.md#assets).
* BigPicture is **Stable**: its 23 tools were run against BigPicture 8.70.11.6 on Jira 11.3.13, as an administrator
  and as an ordinary user. See [Supported apps](docs/supported-apps.md#bigpicture).
* Zephyr is **Stable**: its 15 tools were run against Zephyr 12.12.1-jira11 on Jira 11.3.13, as an administrator and
  as an ordinary user. See [Supported apps](docs/supported-apps.md#zephyr).
* JMWE is **Stable**: its 8 tools were run against JMWE 10.1.3 on Jira 11.3.13, as an administrator and as an
  ordinary user. See [Supported apps](docs/supported-apps.md#jmwe).
* Jira Service Management is **Stable**: its 6 tools were run against Jira Service Management 11.3.13 on Jira
  11.3.13. Apps whose tools have been run against a live instance are now marked Stable instead of Tested. See
  [Supported apps](docs/supported-apps.md#jira-service-management).
* ScriptRunner is **Stable** on ScriptRunner 10: its 21 tools were run against ScriptRunner 10.20.0 on Jira
  11.3.13, as an administrator and as an ordinary user. ScriptRunner 9 stays beta. See
  [Supported apps](docs/supported-apps.md#scriptrunner).

### Features

* **jira:** Smart Checklists for Jira by Railsware, the next popular Data Center app, read-only for now:
  * `smartchecklist_getChecklists` reads an issue's checklists, one per tab, with each item's status, assignees and mandatory flag, and how many items are done and how many mandatory ones are still open;
  * `smartchecklist_getHistory` reads who changed an issue's checklists and how, newest first;
  * `smartchecklist_getAssignedItems` lists the items assigned to you or someone else across issues;
  * `smartchecklist_getStatuses` and `smartchecklist_getTemplates` list the item statuses and a project's or the global templates.

  See [Supported apps](docs/supported-apps.md#smart-checklists-for-jira).
* **jira:** Jira Workflow Toolbox by Decadis, the next popular Data Center app, read-only for now:
  * `jwt_searchAuditLog` finds why one of its post-functions, conditions or validators failed or did something on an issue, optionally with the expressions it ran and what they evaluated to;
  * `jwt_getAutomationRules` and `jwt_getAutomationRule` list its automation rules and read one, with its trigger, selectors, conditions and actions;
  * `jwt_getConnections` and `jwt_getRemoteActions` list the web service connections and remote actions its functions call, without tokens or header values.

  See [Supported apps](docs/supported-apps.md#jira-workflow-toolbox).
* **jira:** Extension for Jira Service Management by Deviniti, the next popular Data Center app, read-only for now:
  * `jsdext_getRequestTypeVisibility` and `jsdext_getPortalVisibility` show which customer groups each request type and portal is restricted to;
  * `jsdext_getFieldVisibility` shows the fields only some groups see on the portal, or that are hidden from everyone;
  * `jsdext_getDynamicForms` shows which fields each option of a trigger field brings onto the request form;
  * `jsdext_getSlaVisibility` shows which SLAs customers see.

  See [Supported apps](docs/supported-apps.md#extension-for-jira-service-management).
* **jira:** BigGantt, BigPicture's Gantt module sold on its own, the next popular Data Center app, read-only for now:
  * `biggantt_getBoxHierarchy` and `biggantt_getBox` read the plan's boxes with their dates;
  * `biggantt_getBoxSchedule` lists the issues a box plans with their start and end dates, or other fields such as how far they moved from the baseline;
  * `biggantt_getIssuesScheduledBetween` finds the issues scheduled in a date range, across all boxes;
  * `biggantt_getIssueFields` and `biggantt_getAvailableFields` read an issue's Gantt fields and list them.

  BigGantt serves BigPicture's public API from BigPicture's own code, so these are BigPicture's reads made against BigGantt, with its own token. See [Supported apps](docs/supported-apps.md#biggantt).
* **jira:** BigTemplate, BigPicture's document export templates, read-only for now ([#88](https://github.com/tekthar/atlassian-data-center-mcp/issues/88)):
  * `bigtemplate_getTemplates` lists the Word, Excel, MS Project and CSV templates for every project and program, one Jira project or one program box, with the BigPicture module each exports and whether it is turned on;
  * `bigtemplate_getTemplate` reads one;
  * `bigtemplate_getConfiguration` says which Jira projects BigTemplate is turned on for and what each scope can hold.

  BigPicture and BigTemplate share one client for SoftwarePlant's token, each app with its own token. See [Supported apps](docs/supported-apps.md#bigtemplate).
* **jira:** Agents can ask for the tools they're missing ([#130](https://github.com/tekthar/atlassian-data-center-mcp/issues/130)).
  `jira_reportToolGap` drafts a GitHub issue for a task no tool can do, as a link to the app support or feature
  request form filled in with the task and the Jira and app versions; `jira_findAppGaps` lists the installed apps and
  links a request for each one without tools. Nothing is sent: the user reviews the issue and submits it. The tool
  search points to `jira_reportToolGap`, and the Jira address, emails and the token are masked in what the agent
  writes. Each app now names its Marketplace plugin keys.
* **jira:** Assets objects can be created and updated, by attribute name, with `assets_createObject` and
  `assets_updateObject`: people by username, statuses by name, referenced objects by key, and `null` to clear an
  attribute ([#120](https://github.com/tekthar/atlassian-data-center-mcp/issues/120)).
* **jira:** WBS Gantt-Chart for Jira by Ricksoft, the next popular Data Center app, read-only for now:
  * `wbsgantt_getSchedule` reads a project's, saved filter's or WBS Gantt board's work breakdown: each task's level, start and end, baseline, progress, status, assignee, milestone, alert and predecessors, optionally only the alerts, milestones or unresolved issues;
  * `wbsgantt_getDependencies` gives an issue's predecessors and successors in a chart, with their dates, kind and lag;
  * `wbsgantt_getCalendar` reads a project's working calendar or the default one: weekend, working hours and holidays;
  * `wbsgantt_getLinkSettings` names the Jira link types the chart reads as its hierarchy and dependencies.

  See [Supported apps](docs/supported-apps.md#wbs-gantt-chart-for-jira).
* **jira:** Email This Issue by Meta-Inf, the next popular Data Center app, read-only for now:
  * `jeti_getIssueEmails` reads the emails sent from and received on an issue: kind, how it was sent, date, from, to, cc, subject, text and attachments, optionally by kind, way of sending or dates;
  * `jeti_countIssueEmails` counts them;
  * `jeti_getEmailTemplates` and `jeti_getFromAddresses` list the templates and sender addresses that apply to the issue.

  See [Supported apps](docs/supported-apps.md#email-this-issue).
* **jira:** Gantt Charts for Structure by Tempo, the next popular Data Center app, read-only for now:
  * `gantt_getCharts` lists Gantt charts, one per structure;
  * `gantt_getSchedule` reads a chart's schedule: each row's start and finish, milestone date, duration, progress, total slack, whether it is on the critical path, and any scheduling error, optionally only the critical rows, errors or milestones;
  * `gantt_getBaselines` lists a chart's baselines, and `gantt_compareToBaseline` says how many days each row moved since one;
  * `gantt_getLevelingStatus` gives the latest resource leveling run.

  See [Supported apps](docs/supported-apps.md#gantt-charts-for-structure).
* **jira:** Rich Filters for Jira Dashboards, read-only, from the team's live testing ([#89](https://github.com/tekthar/atlassian-data-center-mcp/issues/89)):
  * `richfilters_searchRichFilters` finds rich filters by name;
  * `richfilters_getRichFilter` reads one: its saved filter's JQL, its static filters, smart filter clauses and their JQL, and its dynamic filters, views and queues, to explain a dashboard number;
  * `richfilters_getRichFilterDashboards` lists the dashboards that use it;
  * `richfilters_validateJqlClause` checks JQL the way Rich Filters does.

  See [Supported apps](docs/supported-apps.md#rich-filters-for-jira-dashboards).
* **jira:** STAGIL Tables and Checklists, the table and checklist fields teams keep acceptance criteria, deployment checklists and cost breakdowns in ([#85](https://github.com/tekthar/atlassian-data-center-mcp/issues/85)):
  * `stagil_getIssueTables` lists an issue's STAGIL fields with their columns and select options;
  * `stagil_getTableRows` reads a table's rows, cells by column name, and its sums;
  * `stagil_getTableHistory` reads a table's change history;
  * `stagil_addTableRow`, `stagil_updateTableRow` and `stagil_deleteTableRow` add, change and delete rows, and an update keeps the cells it doesn't name;
  * `stagil_checkTableRow` ticks or unticks a checklist item;
  * `stagil_copyTableRows` copies rows to another issue.

  See [Supported apps](docs/supported-apps.md#stagil-tables-and-checklists).
* **jira:** Advanced Roadmaps, which ships with Jira Software Data Center, read-only for now
  ([#86](https://github.com/tekthar/atlassian-data-center-mcp/issues/86)):
  * `roadmaps_getTeams` finds teams by name, and `roadmaps_getTeam` gets a team's members with their weekly hours, availability and the team's current weekly hours;
  * `roadmaps_getPerson` gets a person's absences and teams, yours by default;
  * `roadmaps_getPlans` and `roadmaps_getPlan` get plans and what is in one: its projects, boards and filters, releases left out, and working and non-working days;
  * `roadmaps_getHierarchy` gets the issue hierarchy, with the levels above epics.

  See [Supported apps](docs/supported-apps.md#advanced-roadmaps).
* **jira:** Time to SLA by Appfire (formerly Snapbytes), SLAs for any Jira project, read-only for now ([#84](https://github.com/tekthar/atlassian-data-center-mcp/issues/84)):
  * `tts_getIssueSlas` checks an issue's SLAs: running, paused, met, breached or about to breach, with goal, working time elapsed and remaining, and deadline;
  * `tts_findIssueSlas` reports the SLAs of the issues a JQL search finds, counted by state, optionally only the breached or at-risk ones;
  * `tts_getIssueSlaHistory` explains one SLA on an issue: its start and stop conditions and a timeline of its events;
  * `tts_getSlaDefinitions` lists the SLA definitions: goals, the statuses that start, pause and stop the clock, projects, JQL and calendar;
  * `tts_getCalendars` lists the business calendars with their working hours and holidays.

  See [Supported apps](docs/supported-apps.md#time-to-sla).
* **jira:** Refined for Jira Service Management, read-only, in the new `refined_portal` toolset ([#87](https://github.com/tekthar/atlassian-data-center-mcp/issues/87)):
  * `refined_getSites` and `refined_getCategories` list the portal sites and categories you may view;
  * `refined_getSiteStructure` shows a site's categories and the service desks, projects and links in each;
  * `refined_findInPortal` finds which site and category hold a request type, a service desk, a project or anything by name.

  See [Supported apps](docs/supported-apps.md#refined-for-jira-service-management).
* **jira:** Assets, the CMDB that comes with Jira Service Management (formerly Insight), read-only for now
  ([#82](https://github.com/tekthar/atlassian-data-center-mcp/issues/82)):
  * `assets_searchObjects` finds objects with AQL a page at a time, with their attribute values and how many match;
  * `assets_getObject` gets one object by key or id, with the objects it references and the objects that reference it;
  * `assets_getObjectTickets` gets the Jira issues linked to an object, and `assets_getObjectHistory` its change
    history;
  * `assets_getSchemas`, `assets_getObjectTypes` and `assets_getObjectTypeAttributes` describe the schemas behind
    them. See [Supported apps](docs/supported-apps.md#assets).
* **jira:** Inbox for Jira, from the team's live testing ([#90](https://github.com/tekthar/atlassian-data-center-mcp/issues/90)):
  * `inbox_getUnreadCount` counts your unread messages;
  * `inbox_openInbox` reads your inbox 25 messages a page, with starred messages, due reminders and pending approvals, and says whether Inbox marked them read on opening, as it does by default;
  * `inbox_getIssueMessages` reads your messages about one issue without marking them;
  * `inbox_markRead` marks messages read or unread, or all read;
  * `inbox_setReminder`, `inbox_getReminder` and `inbox_deleteReminder` manage your reminder on an issue, due in a while (`2h`, `3d`) or at a time.

  See [Supported apps](docs/supported-apps.md#inbox-for-jira).
* **jira:** Jira Service Management requests, in the new `jira_service_desk_requests` toolset ([#83](https://github.com/tekthar/atlassian-data-center-mcp/issues/83)):
  * `jira_searchCustomerRequests` searches requests by text, open or closed, owned or participated, service desk and request type;
  * `jira_getRequestSlas` gets a request's SLAs, breached or paused, with the time elapsed and remaining;
  * `jira_getRequestComments` and `jira_addRequestComment` read and add comments, each public or internal, which you always choose;
  * `jira_getRequestApprovals` and `jira_answerApproval` read and answer approvals;
  * `jira_getRequestParticipants` and `jira_updateRequestParticipants` read, add and remove participants;
  * `jira_getCustomerTransitions` and `jira_performCustomerTransition` read and take the transitions a customer sees;
  * `jira_getOrganizations` lists customer organizations and their customers.

  See [Supported apps](docs/supported-apps.md#working-requests).
* **jira:** Git Integration for Jira by GitKraken, the next popular Data Center app, read-only for now:
  * `gitintegration_getIssueCommits` gets the commits linked to an issue, with author, date, repository and branches, and optionally the changed files;
  * `gitintegration_getIssueBranches` gets an issue's branches by repository, with how far each is ahead of and behind the main branch;
  * `gitintegration_getIssuePullRequests` gets an issue's pull and merge requests;
  * `gitintegration_getRepositories` lists the connected repositories, without their credentials.

  See [Supported apps](docs/supported-apps.md#git-integration-for-jira).
* **jira:** Git Integration for Jira builds and deployments: `gitintegration_getIssueBuilds` gets the CI builds of an issue's commits with their state, branch and link, and `gitintegration_getIssueDeployments` where they were deployed, by environment. See [Supported apps](docs/supported-apps.md#git-integration-for-jira).
* **jira:** Git Integration for Jira, more to read:
  * `gitintegration_getCommit` gets one commit by repository and hash, with its changed files;
  * `gitintegration_getRepositoryBranches` lists a repository's branches and tags, optionally by name;
  * `gitintegration_getIssueTags` gets the tags that contain an issue's commits.

  See [Supported apps](docs/supported-apps.md#git-integration-for-jira).

* **jira:** Tempo Capacity Planner (formerly Tempo Planner), the next popular Data Center app, read-only for now:
  * `tempoplanner_getPlans` gets plans for a period, for people, a Tempo team, an issue or a project, or your own: what each is for, its dates, hours a day and in total, and its approval;
  * `tempoplanner_getPlan` gets one plan;
  * `tempoplanner_getPlansForReview` lists the plans awaiting your approval, or the ones you approved or rejected.

  Tempo Timesheets serves the same planning API, so the tools are offered with either app. See [Supported apps](docs/supported-apps.md#tempo-capacity-planner).
* **jira:** Tempo Capacity Planner approvals:
  * `tempoplanner_getPlanApprovers` lists who may review a person's plans;
  * `tempoplanner_requestPlanApproval` asks one of them to approve a plan;
  * `tempoplanner_approveOrRejectPlan` approves or rejects a plan, as its reviewer.

  See [Supported apps](docs/supported-apps.md#tempo-capacity-planner).
* **jira:** Tempo Capacity Planner plan changes:
  * `tempoplanner_updatePlan` changes a plan's dates, hours a day (a person's plan) or percent of the team (a team's plan), description, or whether it covers non-working days, keeping the rest;
  * `tempoplanner_deletePlan` deletes a plan. It is destructive, so it is listed only when `TOOLSETS` names the toolset.

  Creating plans waits until the scope a new plan needs is confirmed on a live instance. See [Supported apps](docs/supported-apps.md#tempo-capacity-planner).
* **jira:** Tempo Capacity Planner capacity: `tempoplanner_getCapacity` gives the hours people or a Tempo team have, have planned and have free in a period, with each day's required and planned hours and holidays. Like Tempo, the totals count from today on. See [Supported apps](docs/supported-apps.md#tempo-capacity-planner).

* **jira:** Zephyr Essential cycles, folders and coverage. Three more read tools:
  * `zephyressential_getCycles` lists a version's test cycles, with their build, environment and dates, and how many executions each has, how many ran and how they ended;
  * `zephyressential_getCycleFolders` lists a cycle's folders, with their executions by status;
  * `zephyressential_getRequirementCoverage` checks which tests cover a story or other requirement, with their executions by status and their defects.

  See [Supported apps](docs/supported-apps.md#zephyr-essential).
* **jira:** Zephyr Essential test results. Two write tools:
  * `zephyressential_recordResult` sets an execution's status, such as PASS or FAIL, with a comment and the defects to link;
  * `zephyressential_recordStepResult` does the same for one step of an execution.

  Statuses are taken by name, including ones an administrator added. `zephyressential_getStepResults` now gives each step result's id. See [Supported apps](docs/supported-apps.md#zephyr-essential).
* **jira:** Zephyr Essential cycles you can build. Two more write tools:
  * `zephyressential_createCycle` creates a test cycle in a version, with its build, environment and dates;
  * `zephyressential_addTestsToCycle` adds tests to a cycle or one of its folders, and says which were added and why any were not.

  See [Supported apps](docs/supported-apps.md#zephyr-essential).

## [0.48.0](https://github.com/tekthar/atlassian-data-center-mcp/releases/tag/v0.48.0) (2026-11-24)

**Your agent now works with the Marketplace apps your teams run on Data Center.** The Jira and Confluence servers find
the apps installed on your instance at startup and add their tools: 126 tools for 11 apps, reached through the tool
search so they cost nothing until used.

| What your teams use | Apps | What the agent can do |
|---|---|---|
| Test management | Xray, Zephyr, Zephyr Essential | Find tests, runs and executions, read steps and results, record results, and plan and track test cycles |
| Automation | ScriptRunner, JMWE | Read scripts, listeners, jobs, behaviours and workflow extensions, and their logs. Running or saving code is off unless you turn it on |
| Time tracking | Tempo Timesheets, Timesheet Tracking | Search worklogs with totals, log time, review timesheets, and read planned work and running timers |
| Planning | Structure, BigPicture | Read and reorganize structures and their history, and read and plan boxes, teams, capacity and resources |
| Diagrams | draw.io (Jira and Confluence), Gliffy | Find diagrams and read them as shapes and connections, with their history |

Each app's tools were built from its newest Data Center build and checked as [Supported apps](docs/supported-apps.md)
records. They are beta: not yet run against a live instance of every app. [Open an issue](https://github.com/tekthar/atlassian-data-center-mcp/issues)
with your app's version if something doesn't work.

### Dependencies

* `@inquirer/prompts` 8.8.0, which needs Node.js 22.22.2 or later, as the servers already do; `dotenv` 18.0.10.

### Bug fixes

* **jira:** the Xray tools that add tests or test executions (`xray_addTestsToTestExecution`, `xray_addTestsToTestPlan`, `xray_addTestsToTestSet` and `xray_addTestExecutionsToTestPlan`) reported every key as added. Xray answers success even when it leaves keys out, such as ones that aren't tests, and lists a message for each. The tools now return `requested`, `allAdded`, and `notAdded` with those messages, in place of `added` and `response`.

### Features

* **jira:** Zephyr Essential (formerly Zephyr Squad) support, starting with reading. Three tools, reached through `jira_searchTools` when the app is installed:
  * test executions found with ZQL, a page at a time: each one's test, cycle, version, status, who ran it and when, and its defects;
  * a test's steps, with their data and expected results;
  * an execution's step results, with each status by name.

  It is a different app from Zephyr (formerly Zephyr Scale). Built from Zephyr Essential 11.1.0. See [Supported apps](docs/supported-apps.md#zephyr-essential).
* **jira:** Timesheet Tracking for Jira support, starting with reading. Three tools, reached through `jira_searchTools` when the app is installed:
  * a person's planned work between two days, with hours and the total, optionally narrowed by JQL;
  * the work planned on one issue, by anyone;
  * running timers, everyone's for Jira administrators, or the timers on one issue.

  Built from Timesheet Tracking 9.3.8-jira-11. See [Supported apps](docs/supported-apps.md#timesheet-tracking).
* **confluence:** Gliffy Diagrams support, starting with reading. Four tools, reached through `confluence_searchTools` when Gliffy is installed:
  * find diagrams by name, space or creator;
  * list the diagrams a page shows, including ones from other pages;
  * read a diagram, by its id or by page and name, as its shapes and the connections between them by label, or as Gliffy's own JSON, at the latest or an earlier version;
  * a diagram's versions, with who saved each and when.

  Built from Gliffy 13.5.0. See [Supported apps](docs/supported-apps.md#gliffy).
* **jira:** Structure by Tempo support. Ten tools, reached through `jira_searchTools` when Structure is installed:
  * find the structures shared with you by name, and get one with its owner and sharing rules;
  * read a structure's hierarchy a page at a time: each row's depth, item type and values such as the issue key, summary and status, for the whole structure, one row's subtree or down to a depth, with the rows you may not read marked;
  * a structure's change history, newest first: who added, copied, moved or removed rows, or which synchronizer, and the issues they were;
  * list the structures an issue is in;
  * create a structure, owned by you, and add folders to group its rows;
  * add issues to a structure and move rows, under a row or at the top level, after a row or last; and remove rows, which is destructive, so the tool search never offers it. In a structure built by generators these can also change issues, and the tools return what Structure did.

  Built from Structure 9.14.1. See [Supported apps](docs/supported-apps.md#structure).
* **jira:** JMWE (Jira Misc Workflow Extensions) support. Seven read tools, reached through `jira_searchTools` when JMWE is installed, and one opt-in tool:
  * the workflows that use JMWE, and one workflow's JMWE post-functions, conditions and validators by transition;
  * shared actions, conditions, validators and scripts;
  * event-based and scheduled actions, and how the scheduled ones last ran;
  * execution logs by issue, extension or user, errors and warnings by default;
  * `jmwe_runScheduledAction` starts a scheduled action now (`JIRA_JMWE_SCHEDULED_ACTION_RUN_ENABLED`). Like ScriptRunner's tools that run code, it is destructive, shown only to Jira administrators, listed only when `TOOLSETS` names `jmwe_actions`, and never offered by the tool search or `jira_runCode`.

  JMWE's run route for scheduled actions is a `GET`, so the read tools never call it. Built from JMWE 10.1.3. See [Supported apps](docs/supported-apps.md#jmwe).
* **jira:** Tempo Timesheets support. Nineteen tools, reached through `jira_searchTools` when Tempo is installed:
  * worklogs between two dates, by person, issue, project, epic, Tempo team, account or saved filter, with the total and billable hours of every match;
  * one worklog;
  * timesheet periods, and timesheet approval statuses for a person, a team or a reviewer;
  * logging and changing time on an issue, in hours, as you or someone else, and deleting a worklog, which is destructive, so the tool search never offers it;
  * submitting a timesheet to a reviewer Tempo suggests, and approving, rejecting or reopening one;
  * Tempo accounts, and the account of an issue; Tempo teams, their members with roles and availability, and the teams a person is in.

  Built from Tempo 20.0.1. See [Supported apps](docs/supported-apps.md#tempo-timesheets).
* **jira:** `xray_getTests` takes a saved Jira filter as `filterId`, as well as keys and JQL.

* **jira:** BigPicture support (Appfire). Twenty-three tools, reached through `jira_searchTools` when BigPicture is installed:
  * the box hierarchy of portfolios, programs, projects and iterations, without archived boxes unless asked;
  * one box and the Jira issues it plans, box types and statuses, and adding a box;
  * the boxes a Jira issue is in, and reading and setting its BigPicture fields;
  * teams and their members, and adding and changing team members. Removing one is destructive, so the tool search
    never offers it;
  * resource planning: skills, people's skills and absences, holiday and workload plans and who they apply to, and
    people's capacity between two dates.

  Built from BigPicture 8.70.11.6. See [Supported apps](docs/supported-apps.md#bigpicture).
* **jira:** Zephyr support (SmartBear, formerly Zephyr Scale). Fifteen tools, reached through `jira_searchTools` when Zephyr is installed:
  * test cases, found with TQL, with their latest result, and the test cases covering a Jira issue;
  * test cycles and their execution results, and a project's environments;
  * test plans;
  * recording a test result (with step results and linked defects), or many at once, such as an automated run, and creating test cases, test cycles and test plans.

  Built from Zephyr 12.12.1. See [Supported apps](docs/supported-apps.md#zephyr).
* **jira:** draw.io for Jira, with two read tools reached through `jira_searchTools`:
  * `drawio_listIssueDiagrams` lists an issue's diagrams;
  * `drawio_getDiagram` reads one as its shapes and connections, by label, or as XML.

  The draw.io file decoding and the summary are now in the common package and shared with the Confluence server. Built from draw.io for Jira 11.2.1. Creating and editing diagrams isn't offered for either product yet, because draw.io saves need a preview image this server can't render. See [Supported apps](docs/supported-apps.md#drawio-for-jira).
* **confluence:** app support, as the Jira server has. Apps are found at startup, and `CONFLUENCE_APPS` names the ones to offer without checking. The first app is draw.io, with three read tools reached through `confluence_searchTools`:
  * `drawio_searchDiagrams` finds diagrams by name, space or who changed them last;
  * `drawio_listPageDiagrams` lists the diagrams a page shows, including embedded ones;
  * `drawio_getDiagram` reads a diagram as its shapes and connections, by label, or as draw.io XML.

  It reads compressed diagrams too. Files and page bodies are read in one pass, so a crafted diagram can't stall the server. Reading never writes: draw.io saves a backup attachment when its editor opens an older revision, and the tool turns that off. Built from draw.io 16.1.12. See [Supported apps](docs/supported-apps.md#drawio-for-confluence).
* **jira:** ScriptRunner for Jira support. Twelve read tools, reached through `jira_searchTools` when ScriptRunner is installed:
  * the script editor's roots and files;
  * built-in scripts, and the parameters each asks for;
  * script listeners, scripted fields, scheduled jobs, REST endpoints, UI fragments and workflow functions;
  * the JQL functions ScriptRunner adds;
  * behaviours.

  ScriptRunner decides who may use them, mostly Jira administrators. Built from ScriptRunner 9.46.0. See [Supported apps](docs/supported-apps.md#scriptrunner).
* **jira:** opt-in ScriptRunner tools that run or save code. Each is off until its own setting is `true`:
  * `scriptrunner_runConsoleScript` runs Groovy in the script console (`JIRA_SCRIPTRUNNER_CONSOLE_ENABLED`);
  * `scriptrunner_runBuiltInScript` runs a built-in script, and `scriptrunner_validateBuiltInScript` and `scriptrunner_previewBuiltInScript` check the values and show what it would do first, as ScriptRunner's own page does (`JIRA_SCRIPTRUNNER_BUILTIN_RUN_ENABLED`);
  * `scriptrunner_saveScriptFile` creates a script file, or replaces one when asked (`JIRA_SCRIPTRUNNER_FILE_SAVE_ENABLED`);
  * `scriptrunner_saveBehaviour`, `scriptrunner_setBehaviourEnabled`, `scriptrunner_mapBehaviour` and `scriptrunner_unmapBehaviour` create or replace a behaviour, switch it on or off, and add or remove where it applies (`JIRA_SCRIPTRUNNER_BEHAVIOURS_EDIT_ENABLED`). Replacing a behaviour requires its fields, so it can't lose its rules by accident, and removing a mapping names exactly one.

  They are destructive and shown only to Jira administrators. Each is listed only when `TOOLSETS` names its toolset, and the tool search and `jira_runCode` never offer them.

### Documentation

* [Supported apps](docs/supported-apps.md#checking-newer-builds) records the newest Data Center build each app's tools were checked against, route by route. ScriptRunner's tools match ScriptRunner 10.20, the line for Jira 11, as well as 9.46 for Jira 10. Xray 8.6.1 and draw.io for Confluence 16.1.13 changed none of the routes the tools call.

## [0.47.1](https://github.com/tekthar/atlassian-data-center-mcp/releases/tag/v0.47.1) (2026-11-06)

Two security fixes from a security review. **Upgrade promptly**, and see the first entry if you kept settings in a `.env` file.

### Security

* **configuration:** a `.env` in the working directory is no longer read. MCP clients often start servers inside the project you have open, so the author of a project's `.env` could set the host while the token came from your keychain or home file, and the Jira server sent that token to their host when it started. Settings now come only from the environment, a file named by `ATLASSIAN_DC_MCP_CONFIG_FILE`, the file `setup` writes, and the OS keychain. **If you relied on `.env`:** set `ATLASSIAN_DC_MCP_CONFIG_FILE` to its absolute path in your MCP client's configuration; a server that finds an ignored `.env` with product settings says so.
* **tool search:** with saving downloaded attachments to disk turned on, and the attachments toolset reached through the tool search rather than listed, `jira_downloadAttachment` and `confluence_downloadAttachment` ran through `<product>_runReadTool`, which tells the client it only reads. A client that approves read-only tools without asking could save a file without asking. They now run through `<product>_runWriteTool`, as the directly listed tool already declared. Files were never written outside the configured folders, and never over an existing file.

## [0.47.0](https://github.com/tekthar/atlassian-data-center-mcp/releases/tag/v0.47.0) (2026-11-06)

The first release since the repository went public. The token moves into the OS keychain on every platform and is masked in everything the servers write; `doctor` checks a setup step by step, `install` registers a server with Claude Code or Claude Desktop, and an opt-in audit log records every tool call. The Jira server gains support for Jira apps, starting with Xray. There is no 0.46.0.

**Upgrading on Windows or Linux:** run `npx -y mcp-jira-dc setup` (and the Confluence and Bitbucket equivalents) again to move your token from the home file into the keychain. Until you do, everything keeps working with the token where it is, and `doctor` reminds you.

### Security

* **credentials:** `setup` stores the token in Windows Credential Manager on Windows and in the desktop keyring (Secret Service) on Linux, as it already did in the macOS Keychain. On Linux the token is never put in the kernel keyring, which is cleared at every reboot: without a Secret Service, it stays in the home file. Run `setup` again to move an existing token into the keychain. `ATLASSIAN_DC_MCP_KEYCHAIN=off` keeps the keychain out of it.
* **credentials:** on Windows, the home file is limited to your account (`icacls`), instead of inheriting the profile folder's permissions. `setup` doesn't save the token in a file it couldn't limit.
* **credentials:** each server masks its token in every tool result and in everything written to stderr, including a token an error message echoes back.

### Features

* **install:** `npx -y mcp-jira-dc install --claude-code` runs `claude mcp add` for you, and `--claude-desktop` adds the server to Claude Desktop's configuration after backing it up. A configuration it can't parse is left untouched. The client starts the server with `npx`; nothing secret goes into its configuration.
* **audit log:** `ATLASSIAN_DC_MCP_AUDIT=1` writes one JSON line per tool call, with the time, server, tool, outcome and duration, and never the arguments or results, to `~/.atlassian-dc-mcp/audit/<server>.jsonl` (or `ATLASSIAN_DC_MCP_AUDIT_FILE`). Tools run through the tool search or from code are recorded with `via`. It rotates at 5 MB, and a failed write never fails a tool call.
* **doctor:** `npx -y mcp-jira-dc doctor` (and the Confluence and Bitbucket equivalents) checks the setup one step at a time and says how to fix the first problem: the Node.js version, where each setting comes from, the OS keychain, signing in, and the tools an MCP client will see. It starts the server as a client would, so the tool count, context size, tool search, code tool and any startup warnings (such as tools the permission filter hid) are what the agent really gets. The token is masked. `setup` now also says who the token signs in as.
* **jira apps:** the Jira server can now use Jira apps from the Atlassian Marketplace. An app's tools are offered only when it is installed: at startup the server makes one request per app to check, in parallel with the permission check, and skips it when no app tool could be offered. `JIRA_APPS` names apps to offer without checking, or `off` turns apps off. App toolsets are off by default and reached through the tool search.
* **xray:** 15 tools for Xray test management in five toolsets: tests, test executions, test plans, test sets and test runs. Read tests, steps and relations; list and add tests to executions, plans and sets; read, search and record test runs. Paths and request bodies come from the Xray 8.6 Data Center app's own REST resources.

### Documentation

* the repository is now [tekthar/atlassian-data-center-mcp](https://github.com/tekthar/atlassian-data-center-mcp); old links redirect
* [Supported apps](docs/supported-apps.md) lists the Jira apps with tools, the exact version each was built from, and how it was checked; each README shows a short table
* the README opens with the project's positioning, and credits the projects its code comes from

### Project

* a security policy ([SECURITY.md](SECURITY.md)) with private vulnerability reporting, a [Code of Conduct](CODE_OF_CONDUCT.md), issue forms for bugs, features and Jira app support, a pull request template and code owners
* CodeQL code scanning, dependency review on pull requests, the OpenSSF Scorecard, and Dependabot for npm and GitHub Actions with a 7-day cooldown
* every GitHub Action is pinned to a commit SHA, checkouts don't keep the token, and CI runs with read-only permissions
* the test and development tools use `glob` 14.0.3 and `minimatch` 11.0.3 (npm overrides), fixing GHSA-3g3m-2fjr-6pw4 and GHSA-g3hv-75wg-m249 in the versions Jest and nodemon pull in. Neither package ships with the servers

## [0.45.0](https://github.com/tekthar/atlassian-data-center-mcp/releases/tag/v0.45.0) (2026-11-06)

Jira and Confluence list fewer tools and reach more: everyday tools are listed directly, the rest are one search away, and a sandbox lets the model combine many reads into one answer. The default Jira tool list changes; see **Breaking changes** to keep the old one.

### Features

* **tool gateway:** Jira and Confluence list only their everyday tools directly. The other tools are reached through `<product>_searchTools`, `<product>_runReadTool` and `<product>_runWriteTool`, so their schemas cost tokens only when the model looks them up. This makes 43 more Jira tools and 17 more Confluence tools available without turning on their toolsets. `TOOL_GATEWAY=off` turns the gateway off, and it is also off while `ENABLED_TOOLS` is set. The gateway never offers destructive tools.

* **code execution:** `<product>_runCode` runs model-written JavaScript in a sandbox that can call the server's read tools, so a question that takes many calls returns only its answer. The sandbox is QuickJS (WebAssembly) in a worker thread, with no network, file or process access, a 30-second limit and a 50-call limit. Tools that change Jira or Confluence cannot be called from code. On by default; `CODE_EXECUTION=off` removes it.

### Breaking changes

* **jira:** `jira_links`, `jira_watchers`, `jira_versions` and `jira_development` are no longer listed directly by default; they are reached through the gateway. `jira_unlinkIssues` is destructive, so it now needs `TOOLSETS`. To list these tools directly as before, set `TOOLSETS=default,jira_links,jira_watchers,jira_versions,jira_development`.
* **jira:** `jira_service_desk` is still off by default and is not offered through the gateway. Turn it on with `TOOLSETS`.

### Documentation

* the repository README is now a landing page for the three servers; maintainer notes moved to `CONTRIBUTING.md`, and the full configuration reference to `docs/configuration.md`
* the three server READMEs on npm are restyled, with a Commands table, settings grouped by purpose and a "What it guarantees" section
* **confluence:** the README's tool search section no longer uses Jira examples or mentions a permission filter Confluence doesn't have
* `ATLASSIAN_DC_MCP_REQUEST_TIMEOUT_MS` is documented in each server's README

### Build

* each server depends on `quickjs-emscripten-core` and `@jitl/quickjs-wasmfile-release-sync` (about 1.4 MB, WebAssembly, no native build). Bitbucket lists them too because it bundles the same shared code, though it has no code tool
* the release waits for npm to serve a new version before registering it with the MCP Registry

## [0.44.1](https://github.com/tekthar/atlassian-data-center-mcp/releases/tag/v0.44.1) (2026-11-06)

First release from this repository's Release workflow, published with npm trusted publishing. The servers' code is unchanged from 0.44.0.

### Build

* publish to npm, GitHub releases and the MCP Registry when a version bump is merged to `main`
* remove the Lerna release tooling; `scripts/set-version.js` sets the version of all three servers
* point every package's repository, homepage and issue links at tekthar/atlassian-data-center-mcp

## [0.44.0](https://www.npmjs.com/package/mcp-jira-dc/v/0.44.0) (2026-11-06)

First release as `mcp-jira-dc`, `mcp-confluence-dc` and `mcp-bitbucket-dc`: the DC tools ported from sooperset/mcp-atlassian, toolset and read-only filtering, and Jira permission-aware tool lists.

## Earlier versions

Versions 0.43.2 and earlier were released as `@atlassian-dc-mcp/*` by [b1ff/atlassian-dc-mcp](https://github.com/b1ff/atlassian-dc-mcp), which parts of these servers' code come from. Those versions are listed in [its changelog](https://github.com/b1ff/atlassian-dc-mcp/blob/master/CHANGELOG.md).
