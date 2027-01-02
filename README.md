# Atlassian Data Center MCP: Jira, Confluence and Bitbucket MCP servers for Data Center and Server

[![mcp-jira-dc on npm](https://img.shields.io/npm/v/mcp-jira-dc.svg?label=mcp-jira-dc&logo=npm)](https://www.npmjs.com/package/mcp-jira-dc)
[![mcp-confluence-dc on npm](https://img.shields.io/npm/v/mcp-confluence-dc.svg?label=mcp-confluence-dc&logo=npm)](https://www.npmjs.com/package/mcp-confluence-dc)
[![mcp-bitbucket-dc on npm](https://img.shields.io/npm/v/mcp-bitbucket-dc.svg?label=mcp-bitbucket-dc&logo=npm)](https://www.npmjs.com/package/mcp-bitbucket-dc)
[![CI](https://github.com/tekthar/atlassian-data-center-mcp/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/tekthar/atlassian-data-center-mcp/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/github/license/tekthar/atlassian-data-center-mcp.svg)](https://github.com/tekthar/atlassian-data-center-mcp/blob/main/LICENSE)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/tekthar/atlassian-data-center-mcp/badge)](https://scorecard.dev/viewer/?uri=github.com/tekthar/atlassian-data-center-mcp)

**Open-source MCP servers for Jira Data Center, Confluence Data Center and Bitbucket Data Center, and for Jira,
Confluence and Bitbucket Server: the self-hosted, on-premise editions of Atlassian's tools.**

Three [Model Context Protocol](https://modelcontextprotocol.io) (MCP) servers,
[`mcp-jira-dc`](https://www.npmjs.com/package/mcp-jira-dc),
[`mcp-confluence-dc`](https://www.npmjs.com/package/mcp-confluence-dc) and
[`mcp-bitbucket-dc`](https://www.npmjs.com/package/mcp-bitbucket-dc), let Claude, Cursor, VS Code and any other MCP
client work in your self-hosted Atlassian tools: search and update Jira issues, read and write Confluence pages, review
Bitbucket pull requests, without flooding the model's context. They also work with the Marketplace apps your teams run
on top: Xray, Zephyr, ScriptRunner, Tempo, Structure, BigPicture, JMWE, draw.io, Gliffy and more. Each is one `npx`
command. Your agent signs in with your personal access token, so it can do what you can, and nothing more.

Your teams chose Data Center for control over their data. They shouldn't have to give up the best AI models to keep
it.

```bash
npx -y mcp-jira-dc setup                    # ← saves your Jira address and token
claude mcp add jira -- npx -y mcp-jira-dc   # ← connects Claude Code
```

Claude now sees 17 Jira tools: the everyday ones for issues, comments, transitions and attachments, plus a search that
reaches 135 more when it needs them, and a sandbox where it can combine many reads into one answer.

> A community project. Not affiliated with or endorsed by Atlassian. Jira, Confluence and Bitbucket are trademarks of
> Atlassian.

## Why you'll like it

- **Your Marketplace apps too**: at startup the servers find the apps installed on your instance and add their tools,
  474 of them for 84 apps: test management, requirements, automation, time tracking, planning, story maps, code,
  notifications, Slack conversations, IT assets, service portals, service levels, tables and checklists, dashboards,
  customer email, reply templates, progress roll-ups, issue templates, configuration management, release notes, release trees, scheduled exports, issue sync, estimation, retrospectives, recurring issues, calendars, OKRs, external data fields, form rules, risk registers, document approval, draft and public spaces, document versions and read requests, page analytics, spreadsheets on pages, page statuses, dropdown menus, forms, API descriptions, questions and answers, and diagrams. See
  [Works with your Marketplace apps](#works-with-your-marketplace-apps).
- **One command, nothing to host**: `npx` runs each server on your machine. No Python, no Docker, no server to run.
  Built for Data Center and Server, the editions Atlassian's hosted MCP server doesn't cover.
- **A small tool list, with nothing out of reach**: every listed tool costs tokens in every request, so the everyday
  tools are listed and the rest wait behind a search. The agent sees 17 Jira tools instead of 148, and can still use all
  of them.
- **Answers, not pages of JSON**: for a question that takes many calls, the agent writes a short script that makes the
  calls in a sandbox and returns only the answer. One example below returns 226 characters instead of 1,215.
- **Only the tools you can use**: at startup the Jira server reads your permissions and hides what your account could
  never run.
- **Writes stay visible**: every tool tells the client whether it reads, changes or deletes, so the client can ask you
  first. Scripts can only read, and deleting always needs a setting you turn on.
- **An audit trail when you need one**: turn on the audit log to record every tool the agent calls, including the ones
  it reaches through the search or from a script, without recording what it read or wrote.
- **Locked down when you need it**: read-only mode, an exact tool allowlist, merges only on the repositories and target
  branches you name, and attachments only inside folders you name.
- **Credentials in the right place**: `setup` checks your token against the server, then stores it in your OS keychain
  (macOS Keychain, Windows Credential Manager, or the Linux desktop keyring), or in a file only your user can read.
  The token is masked in everything the servers write.

## Why run it on your machine?

Data Center usually lives behind a firewall or a VPN. A server that runs where you work reaches it the way your
browser does.

| | A hosted MCP connector | **These servers** |
|---|---|---|
| Reaches instances behind your firewall or VPN | only if the instance is exposed to the service | **yes**: wherever your machine can reach |
| Where your token lives | with the service | **on your machine**: your OS keychain, or a file only your user can read |
| Who decides which tools the agent sees | the service | **you**, with a few settings |
| Something to host, approve or pay for | the service | **nothing**: `npx` runs it |

[Atlassian's official MCP server](https://github.com/atlassian/atlassian-mcp-server) is a hosted server for Atlassian
Cloud. These servers are for Data Center and Server. For Bitbucket Data Center, Atlassian also offers
[MCP for Bitbucket DC](https://confluence.atlassian.com/bitbucketserver/mcp-for-bitbucket-dc-1822723926.html), an app
your admin installs on the Bitbucket server; `mcp-bitbucket-dc` needs nothing installed on the instance.

## The three servers

| Server | npm package | What the agent can do |
|---|---|---|
| **Jira** | [`mcp-jira-dc`](https://www.npmjs.com/package/mcp-jira-dc) | Search with JQL, create, update and transition issues, comments, links, versions, sprints, worklogs, service desk queues and requests, statuses and workflows, fields and users, and workflow, screen, field and scheme administration. 148 tools in 29 toolsets, plus 405 tools for 70 apps when they're installed. |
| **Confluence** | [`mcp-confluence-dc`](https://www.npmjs.com/package/mcp-confluence-dc) | Search with CQL, read, create and update pages, page trees, version history and diffs, labels, comments, restrictions and attachments. 28 tools in 11 toolsets, plus draw.io and Gliffy diagrams, Comala page workflows, ScriptRunner scripts, Scroll Content Manager documents, Viewtracker page analytics, Elements Spreadsheet spreadsheets, Handy Macros statuses, Easy Dropdown Menu option sets, ConfiForms forms, Open API Documentation descriptions, Requirement Yogi requirements, Excel-like Tables tables and Comala Publishing draft and public spaces when they're installed. |
| **Bitbucket** | [`mcp-bitbucket-dc`](https://www.npmjs.com/package/mcp-bitbucket-dc) | Browse projects, repositories, files, branches and commits, search code, and review and comment on pull requests. Merging and declining are opt-in. 27 tools plus 2 opt-in. |

Install only the ones you use. They share one configuration format, so a single settings file can serve all three.

## Works with your Marketplace apps

Your teams don't run plain Jira and Confluence: they test with Xray or Zephyr, automate with ScriptRunner, log time in
Tempo and plan in Structure. The servers find the apps installed on your instance at startup, one request per app, and
add their tools. Like the servers' own, they wait behind the tool search, so an app costs nothing until the agent needs
it, and every write or delete is marked as one.

| What your teams use | Apps | What the agent can do |
|---|---|---|
| **Test management** | Xray, Zephyr, Zephyr Essential, AIO Tests, Capture for Jira, QMetry Test Management, Requirements & Test Management, easeRequirements, QAlity Plus | Find tests, runs and executions with JQL, ZQL or filters, read steps and results, browse test case folders, check which tests cover a story or requirement, record results, create test cases, cycles and plans, read exploratory test sessions with their notes and the issues raised in them, and read requirements trees, child requirements and baselines |
| **Automation** | ScriptRunner (Jira and Confluence), JMWE, Jira Workflow Toolbox, SIL Engine, Power Scripts for Jira | Read script files, built-in scripts, listeners, jobs, REST endpoints, behaviours, workflow extensions and automation rules, and why they did or didn't run, the SIL language's documentation, where scripts use a custom field, and where Power Scripts runs SIL scripts, down to a workflow's transitions. Running or saving code is off unless you turn it on |
| **Time tracking** | Tempo Timesheets, Timesheet Tracking, Timetracker, Reports and Timesheets for Jira | Search worklogs with totals, log and change time, submit and review timesheets, read planned work and running timers, and find work logged by person or project with the attributes people picked |
| **Planning** | Structure, BigPicture, Tempo Capacity Planner, Advanced Roadmaps, Gantt Charts for Structure, WBS Gantt-Chart for Jira, BigTemplate, BigGantt, DevSamurai Resource Planning, Agile User Story Map, Capacity Tracker, Portfolio Roadmaps, Easy Agile Roadmaps, Planyway | Read structures, their rows and history, and add, move and remove rows; read boxes, teams, capacity and resources, and plan them; read who is planned on what and who has time free, change plans, and ask for, approve and reject plan approvals; read teams and their members' hours, people's absences, and what is in a plan; read a Gantt chart's schedule, critical path, slack and scheduling errors, and how it moved against a baseline; read a WBS Gantt-Chart's work breakdown with dates, baselines, progress, alerts and dependencies, and its working calendar; list the Word, Excel and MS Project templates BigPicture exports with; read BigGantt's boxes and the start and end dates of the issues they plan or that fall in a date range; read DevSamurai's teams, who is planned on which issue and for how many hours, an issue's planning history, time off, holiday calendars and capacity profiles; read a project's story map: its goals and the issues on each, its personas, milestones and notes; read how much work each person on a board has left in its sprints or versions against the time they have, the multi-project reports saved and the capacity templates; read Portfolio Roadmaps' roadmaps with their lanes, containers and milestones, the issues on their timeline with their dates, and their releases of Jira versions; read Easy Agile Roadmaps' board roadmaps with their themes and markers, and the issues scheduled on them with their dates; read Planyway's planned dates and parts of issues, epic and project milestones, and your timesheet approvals and those submitted to you |
| **Code** | Git Integration for Jira, TFS4JIRA Azure DevOps integration | Read the commits, branches, pull requests, tags, builds and deployments linked to an issue, a commit's changed files, and the connected repositories and their branches; read the Azure DevOps and Team Foundation Server check-ins linked to an issue or a project, with their files |
| **Notifications** | Inbox for Jira | Count and read your in-app notifications, mark them read, and set reminders on issues |
| **Chat** | Slack for Jira Data Center | Read the Slack messages that mention an issue, in the channels Slack shows you, the Slack channel dedicated to an issue, and the linked workspaces |
| **IT assets** | Assets (Jira Service Management), AssetIT (IT Assets, License) | Search configuration items such as servers, laptops and services with AQL, read an object's attributes, what it references and what references it, its linked issues and history, and the schemas, types and attributes behind them |
| **Service portals** | Refined for Jira Service Management, Extension for Jira Service Management | Read the portal's sites and categories, and find where customers raise a request type, a service desk or a project; see who sees each portal, request type and field, and what dynamic forms show |
| **Service levels** | Time to SLA | Check whether an issue is about to breach its SLA, report breached and at-risk SLAs across a JQL search, explain an SLA's timeline, and read SLA goals and business calendars |
| **Tables and checklists** | STAGIL Tables and Checklists, Smart Checklists for Jira | Read the tables and checklists on an issue with their sums and history, add, change and copy rows, and tick checklist items; read whether an issue's checklists are done, who owns the open items, and their templates |
| **Reply templates** | Canned Responses Pro Templates for Jira | List the reply templates offered to you in a project, your own, the global ones and the project's, and read one's text with the macros it fills in when used |
| **Progress roll-ups** | ESU - Progress Bars, Budget & Hierarchy Sum-Up | Read the time, estimates, story points, progress and budgets summed up an epic's or other issue's hierarchy, and list the issues those sums cover |
| **Issue templates** | Issue Templates for Jira, Default Values for 'Create Issue' screen, Easy Templates | See which templates are offered when creating an issue of a type in a project, each project's default templates and the transitions they run, and the templates by category; read the tree of issues a template creates, the values it fills in and the variables it asks for; see what the create screen fills in for a project and issue type, and the schemes and templates behind it |
| **Dashboards** | Rich Filters for Jira Dashboards | Explain a dashboard number: read the rich filter behind a gadget, with the JQL of its saved, static and smart filters, the dashboards that use it, and check JQL |
| **Customer email** | Email This Issue, Enterprise Mail Handler for Jira (JEMH) | Read the emails sent from and received on an issue, to see whether a customer was emailed and what they replied, and the templates and sender addresses that apply to the issue; check that incoming mail is being turned into issues, list the mail profiles, and see what happened to each mail a project received |
| **Configuration management** | Configuration Manager for Jira, Project Configurator for Jira | See which configuration snapshots exist, read the audit log of what was deployed, when and by whom, and what a deployment changed or warned about, and the history of configuration exports and imports with their saved settings |
| **Release notes** | Automated Release Notes & Reports for Jira | See which rules build a project's release notes and what triggers them, where each one sends or publishes them, read the templates they use, and check what each run built, sent or failed to send |
| **Release trees** | Versions Hierarchy: Cross-Project Release Tree for Jira | Read a project's tree of versions nested under other versions and folders, with each version's dates and whether it is released, or just the branch under one version, and list the project's folders |
| **Scheduled exports** | Exporter for Jira | List the scheduled exports of issues to Excel, CSV or PDF, what each exports, when and to whom, and whether its recent runs made and mailed the file or what went wrong |
| **Issue sync** | Exalate, Backbone Work Sync, Elements Copy & Sync | Check whether an issue is synced with another tracker or Jira and where its twin is, find out why a change didn't arrive from the sync errors and queue, and see each connection's or synchronization's health, settings and configuration conflicts; for administrators, read which copy operations, synchronisations and field mappings copy issues to other projects, Jira instances or Confluence pages |
| **Estimation** | Planning Poker, Agile Poker for Jira | Find how an issue was estimated, with every player's vote and the estimate the team accepted, and see which issues a game still has to estimate and who has voted in the current round; read a board's estimation sessions, their participants and reference issues, and each round's votes once it has ended |
| **Retrospectives** | Easy Agile TeamRhythm | Read a board's retrospectives with their cards, votes, comments and mood, follow up on the action items they raised, and see how its story map is set up |
| **Recurring issues** | The Scheduler | See which issues a project creates on a schedule and with what fields, when each will next be created, and which runs created what or failed and why |
| **Calendars** | Calendar for Jira, Event Calendar for Jira | List the calendars shared with you and read what one shows between two days: issues by their dates, the team's own events with who takes part, events from subscribed calendars, sprints and versions; find where an issue is on the calendars; and read who is out of office and what's planned on team and personal calendars of events |
| **OKRs** | OKR in Jira | Find the objectives and key results in your OKR workspaces by interval, name, owner, group or label, with their progress, status, values and owners, and read their check-ins and comments |
| **External data fields** | Elements Connect | Read a connected field's values on an issue as people see them, and the options it offers from its database, REST API or directory; for administrators, find why a field is empty from its state, data source, query, templates and dependencies |
| **Form rules** | Dynamic Forms for Jira | Find out why a field or tab appeared, disappeared or became required on an issue screen: list the app's fields, and, for administrators, read which fields each option shows and requires, with their tooltips and messages, which tabs each option shows, how the rules chain, and the rules the app finds broken |
| **Risk registers** | Risk Register | List a project's risks with each one's inherent and residual probability, impact and level of risk, read one risk with its treatment and plans, and read the risk models that score them, with their scales and matrix |
| **Document approval** | Comala Document Management | Find the pages waiting in a workflow state or on an approver, read where a page stands with every approver's vote and comment, its tasks and read confirmations, and the history of who approved, rejected or moved it and when |
| **Draft and public spaces** | Comala Publishing | See which public space a draft space publishes to and with which settings, whether a page is published and in sync with its draft, and which pages the next publish would copy, change or delete, with who changed them last |
| **Document versions** | Scroll Content Manager | List a space's documents with the versions, variants and languages they are kept in, read where a page stands in its workflow and who must approve it, and see who was asked to read a version and who hasn't confirmed |
| **Page analytics** | Viewtracker | Count how often a page was viewed and by how many people, its edits, comments, likes and watches, and read a space's status, its busiest pages and how it grew, without naming viewers |
| **Spreadsheets on pages** | Elements Spreadsheet, Excel-like Tables for Confluence | Find the pages that show a spreadsheet or table and read a sheet's rows as the page shows them, with formulas worked out, or its stored cells and formulas; list a page's tables with who last saved them, and read a sheet's cells, formulas and links as of its last save |
| **Page statuses** | Handy Macros for Confluence | Find pages by their status or a Handy Status value on them, read a page's status and the current value of each Handy Status on it, and who changed them and when |
| **Dropdown menus** | Easy Dropdown Menu | Find pages by the option chosen in a dropdown or status menu on them, and read the option sets the menus choose from, their options, and who changed them and when |
| **Forms** | ConfiForms for Confluence | Find the pages that hold a form, read a form's fields and who may read its entries, and search and read its entries as the form shows them to you, with people by display name |
| **API descriptions** | Open API Documentation for Confluence | Find the pages that show an OpenAPI or Swagger description, and read one's operations, an operation's parameters, request body and responses, and its schemas, without fetching anything, and replace one to keep a page in step with its API |
| **Requirements on pages** | Requirement Yogi for Confluence | Search the requirements written on pages with the app's own syntax, now or as frozen in a baseline, read one with its properties, the pages that refer to it, the keys of its Jira issues and the requirements it depends on, and list a space's baselines |
| **Diagrams** | draw.io (Jira and Confluence), Gliffy | Find diagrams and read them as shapes and connections an agent can explain, with their history |

Every app's version and status:

| App | Server | Versions | Status |
|---|---|---|---|
| Xray, test management | Jira | 8 | Beta |
| ScriptRunner, scripting and automation | Jira | 9 and 10 | Stable on 10, beta on 9 |
| Jira Service Management | Jira | 11.3 | Stable; request tools beta |
| draw.io, diagrams | Confluence | 16 | Beta, read-only |
| draw.io, diagrams | Jira | 11 | Beta, read-only |
| Gliffy, diagrams | Confluence | 13 | Beta, read-only |
| Zephyr, test management | Jira | 12 | Stable |
| BigPicture, portfolio and project management | Jira | 8 | Stable |
| Tempo Timesheets, time tracking | Jira | 20 | Beta |
| JMWE, workflow extensions | Jira | 10 | Stable |
| Structure, hierarchies and portfolio planning | Jira | 9 | Beta |
| Timesheet Tracking, planned work and timers | Jira | 9 | Beta, read-only |
| Tempo Capacity Planner, resource planning | Jira | 20 | Beta |
| Git Integration for Jira, commits, branches and pull requests | Jira | 6 | Beta, read-only |
| Inbox for Jira, in-app notifications and reminders | Jira | 6 | Stable |
| Assets, the JSM CMDB (formerly Insight) | Jira | 21, with JSM 11.3 | Stable |
| Refined for Jira Service Management, portal sites and categories | Jira | 4 | Stable, read-only |
| Time to SLA, SLAs and business calendars | Jira | 12 | Stable, read-only |
| Advanced Roadmaps, teams and plans (bundled with Jira Software) | Jira | 11.3 | Stable, read-only |
| STAGIL Tables and Checklists, tables and checklists on issues | Jira | 4 | Stable |
| Rich Filters for Jira Dashboards, dashboard gadgets | Jira | 4 | Stable, read-only |
| Gantt Charts for Structure, schedules, baselines and critical path | Jira | 5 | Beta, read-only |
| Email This Issue, customer email on issues | Jira | 10 | Beta, read-only |
| WBS Gantt-Chart for Jira, work breakdown and schedules | Jira | 9 | Beta, read-only |
| BigTemplate, BigPicture's export templates | Jira | 8 | Beta, read-only |
| BigGantt, BigPicture's Gantt module | Jira | 8 | Beta, read-only |
| Extension for Jira Service Management, portal visibility and dynamic forms | Jira | 9 | Beta, read-only |
| Jira Workflow Toolbox, workflow functions and automation | Jira | 3 | Beta, read-only |
| Smart Checklists for Jira, checklists on issues | Jira | 7 | Beta, read-only |
| Issue Templates for Jira, templates offered when creating issues | Jira | 8 | Beta, read-only |
| Configuration Manager for Jira, configuration snapshots and deployments | Jira | 9 | Beta, read-only |
| Exalate, issue sync with other trackers | Jira | 5 | Beta, read-only |
| Planning Poker, estimation games and votes | Jira | 4 | Beta, read-only |
| AIO Tests, test cases, cycles and runs | Jira | 4 | Beta, read-only |
| Easy Agile TeamRhythm, retrospectives and story maps | Jira | 16 | Beta, read-only |
| The Scheduler, recurring scheduled issues | Jira | 6 | Beta, read-only |
| DevSamurai Resource Planning, resource planning and Gantt charts | Jira | 10 | Beta, read-only |
| Backbone Work Sync, issue sync between Jira projects | Jira | 5 | Beta, read-only |
| Calendar for Jira, team calendars of issues and events | Jira | 4 | Beta, read-only |
| OKR in Jira, objectives, key results and check-ins | Jira | 10 | Beta, read-only |
| Elements Connect, fields from external data sources | Jira | 7 and 8 | Beta, read-only |
| Default Values for 'Create Issue' screen, create screen defaults | Jira | 7 | Beta, read-only |
| Dynamic Forms for Jira, field and tab visibility rules | Jira | 8 | Beta, read-only |
| Elements Copy & Sync, issue copy and sync between projects, Jira instances and Confluence | Jira | 4 and 5 | Beta, read-only |
| Risk Register, risks scored by probability and impact | Jira | 9 | Beta, read-only |
| Timetracker, worklog reports and attributes | Jira | 7 | Beta, read-only |
| Reports and Timesheets for Jira, saved reports, teams and timesheet approvals | Jira | 8 | Beta, read-only |
| Capture for Jira, exploratory test sessions, their notes and raised issues | Jira | 11 | Beta, read-only |
| Event Calendar for Jira, team and personal calendars of events | Jira | 1 | Beta, read-only |
| QMetry Test Management for Jira, test cases, cycles and their results | Jira | 4 | Beta, read-only |
| Easy Templates for Jira, templates that create trees of issues | Jira | 3 | Beta, read-only |
| SIL Engine, the SIL scripting language behind Power Scripts | Jira | 8 | Beta, read-only |
| Requirements & Test Management for Jira, requirements, test cases, plans and executions | Jira | 11 | Beta, read-only |
| Canned Responses Pro Templates for Jira, reply templates for comments | Jira | 4 | Beta, read-only |
| ESU - Progress Bars, Budget & Hierarchy Sum-Up, sums rolled up an issue hierarchy | Jira | 4 | Beta, read-only |
| Agile User Story Map, Portfolio Roadmaps & Persona for Jira, story map goals, personas, milestones and notes | Jira | 8 | Beta, read-only |
| easeRequirements - Requirements Management for Jira, requirements trees, child requirements and baselines | Jira | 5 | Beta, read-only |
| Agile Poker for Jira, estimation sessions, rounds and votes | Jira | 5 and 6 | Beta, read-only |
| Power Scripts for Jira, where SIL scripts run: listeners, jobs, panels, Live Fields and workflows | Jira | 8 | Beta, read-only |
| Slack for Jira Data Center, Slack messages that mention issues and issues' own channels | Jira | 5 and 6 | Beta, read-only |
| Enterprise Mail Handler for Jira (JEMH), mail turned into issues: status, profiles and each project's mail audit | Jira | 7 | Beta, read-only |
| Automated Release Notes & Reports for Jira, release note rules, templates and the log of their runs | Jira | 8 | Beta, read-only |
| Project Configurator for Jira, the history of configuration exports and imports and their saved settings | Jira | 5 | Beta, read-only |
| Capacity Tracker, the work each person on a board has left against their time | Jira | 1 | Beta, read-only |
| QAlity Plus - Test Management for Jira, test cycles, test case folders, test steps and executions | Jira | 3 | Beta, read-only |
| IT Assets, License - Asset Management for Jira, hardware assets, software licences with their seats, and stock | Jira | 2 | Beta, read-only |
| TFS4JIRA Azure DevOps integration, the Azure DevOps and Team Foundation Server check-ins linked to issues | Jira | 13 | Beta, read-only |
| Portfolio Roadmaps, Kanban & Timeline Structure for Jira, roadmaps with their lanes, timeline issues, milestones and releases | Jira | 2 | Beta, read-only |
| Easy Agile Roadmaps for Jira, board roadmaps with their themes, markers and scheduled issues | Jira | 5 | Beta, read-only |
| Planyway (Resource Capacity Planning, Advanced Roadmaps, Time Tracking), issues' planned dates and parts, milestones and timesheet approvals | Jira | 2 | Beta, read-only |
| Exporter for Jira (Export issues to Excel & CSV), scheduled exports and the log of their runs | Jira | 5 | Beta, read-only |
| Versions Hierarchy: Cross-Project Release Tree for Jira, versions nested under versions and folders | Jira | 2 | Beta, read-only |
| Zephyr Essential, test management (formerly Zephyr Squad) | Jira | 11 | Beta |
| Comala Document Management, page workflows, approvals and read confirmations | Confluence | 10 | Beta, read-only |
| ScriptRunner for Confluence, scripting and automation | Confluence | 10 | Beta, read-only |
| Questions for Confluence, questions and answers | Confluence | 9 | Beta, read-only |
| Scroll Content Manager, document versions, variants, translations and read requests | Confluence | 4 | Beta, read-only |
| Viewtracker, page and space analytics | Confluence | 11 | Beta, read-only |
| Elements Spreadsheet, spreadsheets on pages | Confluence | 5 | Beta, read-only |
| Handy Macros for Confluence, page statuses and Handy Status values | Confluence | 6 | Beta, read-only |
| ConfiForms for Confluence, forms on pages and their entries | Confluence | 3 | Beta, read-only |
| Open API Documentation for Confluence, OpenAPI descriptions on pages | Confluence | 5 | Beta |
| Easy Dropdown Menu, dropdown and status menus on pages and their option sets | Confluence | 8 | Beta, read-only |
| Requirement Yogi for Confluence, requirements on pages, their links, dependencies and baselines | Confluence | 4 | Beta, read-only |
| Excel-like Tables for Confluence, spreadsheet tables on pages | Confluence | 2 | Beta, read-only |
| Comala Publishing, draft and public spaces, and what the next publish would change | Confluence | 5 | Beta, read-only |

Stable means the tools were run against a live instance of that app version and worked. Beta means built and
checked, but not yet run against a live instance of the app. [Supported apps](docs/supported-apps.md) lists the
exact versions each app's tools were built from and how they were checked.

## Install

```bash
npx -y mcp-jira-dc setup
```

Requires Node.js 22.22.2 or later, a Data Center or Server instance, and a personal access token. Swap in
`mcp-confluence-dc` or `mcp-bitbucket-dc` for the other servers.

## Crash course

### 1. Save your address and token

`setup` asks for your host and token, makes one authenticated request to check them, and saves them:

```bash
npx -y mcp-jira-dc setup
```

To create a token in Jira or Confluence, open your profile picture, then **Personal Access Tokens** > **Create token**.
In Bitbucket it's **Manage account** > **HTTP access tokens**. In scripts and CI, `setup --non-interactive` takes
everything as flags and exits non-zero when the token doesn't work.

### 2. Connect your agent

`install` registers the server with [Claude Code](https://claude.com/claude-code) or Claude Desktop for you:

```bash
npx -y mcp-jira-dc install --claude-code      # runs claude mcp add
npx -y mcp-jira-dc install --claude-desktop   # edits Claude Desktop's config, after backing it up
```

Cursor, VS Code and other clients with an `mcpServers` file:

```json
{
  "mcpServers": {
    "mcp-jira-dc": { "command": "npx", "args": ["-y", "mcp-jira-dc"] },
    "mcp-confluence-dc": { "command": "npx", "args": ["-y", "mcp-confluence-dc"] },
    "mcp-bitbucket-dc": { "command": "npx", "args": ["-y", "mcp-bitbucket-dc"] }
  }
}
```

Then ask something like *"Which issues in our current sprint are blocked, and who owns them?"*

### 3. Choose what's listed

Every setting is optional. Unset, Jira and Confluence list their everyday tools and offer the rest through the search.

| Setting | What it does |
|---|---|
| `TOOLSETS` | Lists whole toolsets directly, e.g. `default,jira_agile` for a team that lives in sprints. `all` lists everything. |
| `READ_ONLY_MODE=true` | Offers only tools that never change anything. |
| `ENABLED_TOOLS` | An exact allowlist of tool names, for locked-down setups. |
| `TOOL_GATEWAY=off` | Turns the search off: tools outside the selected toolsets are left out. |
| `CODE_EXECUTION=off` | Removes the code sandbox. |
| `PERMISSION_FILTER=off` | Lists Jira tools without checking your permissions first. Left on, tools you can't use are hidden, including app tools the app answers only to Jira administrators. |
| `MCP_DC_AUDIT=1` | Keeps an audit log: one line per tool call, with the tool, outcome and duration, never the arguments or results. Tools run through the search or from code are recorded too. |

Each server's README lists its toolsets and the settings that turn on risky tools:
[Jira](packages/jira/README.md), [Confluence](packages/confluence/README.md),
[Bitbucket](packages/bitbucket/README.md).

### 4. Check your setup

`doctor` checks each step in turn and says how to fix what's wrong. It starts the server the way your MCP client does,
so it shows exactly what the agent will get:

```text
$ npx -y mcp-jira-dc doctor
mcp-jira-dc doctor

✓ Node.js   22.22.2
✓ Settings  everything needed is set
            JIRA_HOST: jira.example.com, from C:\Users\alice\.mcp-jira-dc\settings.env
            JIRA_API_BASE_PATH: (not set)
            JIRA_API_TOKEN: ••••HcU1, from Windows Credential Manager
            JIRA_DEFAULT_PAGE_SIZE: 25 (default)
✓ Keychain  token kept in Windows Credential Manager
✓ Sign-in   signed in as Alice Smith (alice)
✓ Tools     11 listed, about 2,900 tokens of context
            32 more through jira_searchTools
            jira_runCode is on
            server: Permission filter hid 14 Jira tools: jira_transitionIssue, jira_linkIssues, ...
```

The token is masked, so the output is safe to paste into a bug report.

## What the agent sees

These are real responses from the Jira server, run against a test Jira. The tool list holds the everyday tools and four
more:

```text
jira_searchIssues, jira_getIssue, jira_getIssueComments, jira_createIssue, jira_updateIssue,
jira_postIssueComment, jira_updateIssueComment, jira_getTransitions, jira_transitionIssue,
jira_downloadAttachment, jira_searchTools, jira_runReadTool, jira_runWriteTool, jira_runCode
```

Asked about a sprint, the agent searches for a tool. `jira_searchTools` returns the matches with their input schemas
(left out here), and says whether each one reads or writes:

```json
[
  { "name": "jira_getSprintIssues", "toolset": "jira_agile", "access": "read",
    "description": "List the issues in a sprint in the JIRA Data Center edition instance, in rank order, optionally narrowed by JQL. Returns key, summary, status, type, priority and assignee per issue." },
  { "name": "jira_addIssuesToSprint", "toolset": "jira_agile", "access": "write",
    "description": "Move issues into a future or active sprint in the JIRA Data Center edition instance, taking them out of any other sprint. At most 50 issues per call." },
  { "name": "jira_moveIssuesToBacklog", "toolset": "jira_agile", "access": "write",
    "description": "Move issues to the backlog in the JIRA Data Center edition instance, removing them from their future or active sprint. At most 50 issues per call." }
]
```

It can run the read tool with `jira_runReadTool`, or, to answer the question in one step, write a script for
`jira_runCode`:

```js
const { issues } = await tools.jira_getSprintIssues({ sprintId: 42 });
const blocked = issues.filter((issue) => issue.status === 'Blocked');
console.log(`${blocked.length} of ${issues.length} issues are blocked`);
return blocked.map((issue) => `${issue.key} ${issue.summary} (${issue.assignee?.displayName ?? 'unassigned'})`);
```

```json
{
  "result": [
    "PAY-102 Migrate payouts to new ledger (Ben Okafor)",
    "PAY-104 Upgrade payment SDK (Amira Haddad)",
    "PAY-106 Refund API returns 500 on partial refunds (Ben Okafor)"
  ],
  "logs": ["3 of 7 issues are blocked"],
  "toolCalls": 1
}
```

That answer is 226 characters. The full sprint listing it came from is 1,215, and on a real sprint the gap grows with
every issue.

## How it works

Each server runs on your machine as a child process of your MCP client, and calls your Atlassian instance's REST API
with your token:

```mermaid
sequenceDiagram
    autonumber
    participant Agent as 🤖 Claude / Cursor / any MCP client
    participant Server as mcp-jira-dc<br/>(on your machine)
    participant Sandbox as Code sandbox<br/>(QuickJS, own thread)
    participant Jira as 🏢 Jira Data Center

    Agent->>Server: tools/list
    Server-->>Agent: everyday tools, search, run tools, runCode

    Agent->>Server: jira_searchTools "sprint issues"
    Server-->>Agent: matching tools with their schemas

    Agent->>Server: jira_runCode (a short script)
    Server->>Sandbox: run the script
    Sandbox->>Server: tools.jira_getSprintIssues(...)
    Server->>Jira: GET /rest/agile/1.0/sprint/42/issue
    Jira-->>Server: the sprint's issues
    Server-->>Sandbox: issue data
    Sandbox-->>Server: the script's return value
    Server-->>Agent: the answer, and console output
```

The script runs in [QuickJS](https://github.com/justjake/quickjs-emscripten), a JavaScript engine compiled to
WebAssembly, in its own worker thread. It can't reach the network, files or your processes, only the read tools. It is
stopped after 30 seconds or 50 tool calls, and if it crashes the engine, only that run fails.

### Compared with listing every tool

The same Jira server with `TOOLSETS=all`, against the defaults:

| | Defaults | Every tool listed |
|---|---|---|
| Tools in every request | 14 (about 13,900 characters of schema) | 61 (about 56,000 characters) |
| Reaching a less common tool | One search, then a call | A direct call |
| A question that takes many calls | One script, returning only the answer | One call per step, every result in context |
| Writes | One at a time, each visible to the client | One at a time, each visible to the client |
| Deleting | Only toolsets you turn on | Listed with everything else |

## What it guarantees

- **It never widens access.** Every request carries your token, so Jira, Confluence and Bitbucket decide what you can
  do. Hiding a tool trims what the agent sees; it never unlocks anything.
- **Scripts only read.** Code in the sandbox can call read tools and nothing else. Every change goes through a tool
  call your client can see and ask you about.
- **Deleting is always your decision.** The tool search never offers a tool that deletes, and the sandbox can't reach
  one. Delete tools appear only in toolsets you turn on, and some need their own setting too, like
  `JIRA_VERSION_DELETE_ENABLED`.
- **It never retries a call on its own.** If a request fails, the agent sees the error and decides what to do.
- **It never waits forever.** Every request to your instance times out after 30 seconds by default
  (`MCP_DC_REQUEST_TIMEOUT_MS`), and every script after 30 seconds or 50 tool calls.
- **It stays out of your files.** Attachments are read from and saved to only the folders you name, and a saved file
  never overwrites an existing one.

Content in your instance is written by other people, so issue text, comments, pages and attachments reach the agent as
data, not instructions. Tool descriptions say so where it matters.

## How do we know it works?

An agent acts with your account, so a tool that does more than it says is a real problem. More than 1,000 automated
tests run on every pull request, on Ubuntu and on Windows:

- **Every tool is accounted for**: a tool missing from its server's catalog stops the server from starting. Tests check
  that read-only mode offers only read tools, that every Jira tool that changes data names the permission it needs
  (apart from the few anyone can run, like watching an issue yourself), and that the search never offers a destructive
  tool.
- **The sandbox is attacked on purpose**: tests try to reach `require`, `process` and the network, and run busy loops,
  promises that never settle, runaway recursion, a native stack overflow and unbounded memory. Each must fail cleanly
  while the server keeps working.
- **The shipped package is checked**: CI bundles each server the way npm receives it and loads the bundle, so a missing
  dependency fails the build, not your install.
- **Careful with dependencies**: every version is pinned exactly, new releases must be at least seven days old before we
  take them, and npm packages are published from CI with npm trusted publishing, with no long-lived token.
- **Scanned for security problems**: CodeQL checks the code and the workflows on every pull request, dependency review
  blocks a pull request that adds a dependency with a known vulnerability, Dependabot keeps dependencies and actions
  current, every action is pinned to a commit, and the [OpenSSF Scorecard](https://scorecard.dev/viewer/?uri=github.com/tekthar/atlassian-data-center-mcp)
  tracks the project against open-source security practices. [SECURITY.md](SECURITY.md) explains how to report a
  problem.

## Common questions

**Does it work with Jira Server, or only Jira Data Center?** Both, and the same goes for Confluence and Bitbucket. The
servers call the REST API and sign in with a personal access token (an HTTP access token in Bitbucket), which the Data
Center and Server editions both offer.

**Does it work with Jira Cloud or Confluence Cloud?** No. Atlassian Cloud doesn't accept these tokens. For Cloud, use
[Atlassian's hosted MCP server](https://github.com/atlassian/atlassian-mcp-server).

**Does anything need to be installed on the Atlassian server?** No. Each MCP server runs on your machine and calls your
instance's REST API with your token, the way a script would. Nothing is installed in Jira, Confluence or Bitbucket.

**Which AI tools does it work with?** Any MCP client that starts servers over stdio: Claude Code, Claude Desktop,
Cursor, VS Code and others. `install` sets up Claude Code and Claude Desktop for you, and the
[configuration reference](docs/configuration.md) has full client configurations.

**Is it an official Atlassian product?** No. It's a community project, not affiliated with or endorsed by Atlassian.

## Documentation

| Guide | What it covers |
|---|---|
| [Jira server](packages/jira/README.md) | Settings, the 29 toolsets, the permission filter, attachments, deleting versions, administration |
| [Confluence server](packages/confluence/README.md) | Settings, the 11 toolsets, attachments |
| [Bitbucket server](packages/bitbucket/README.md) | Settings, the tools, allowing merges for named repositories |
| [Supported apps](docs/supported-apps.md) | The apps with tools, the exact versions they were built from, and how they were checked |
| [Configuration reference](docs/configuration.md) | Every `setup` flag, where credentials are stored, the order settings are read in, full client configurations |
| [Contributing](CONTRIBUTING.md) | Building and testing, how tool selection, the search and the sandbox work, releasing |
| [Changelog](CHANGELOG.md) | What each release changed |

## Status and roadmap

This is **0.51**: users with their last sign-in, screens, field configurations, statuses and project schemes, and
tools for 41 more apps, on top of 0.50's files you attach with your OK and workflow administration. That makes
tools for 70 apps in the Jira server and 15 in the Confluence server, all listed in
[Supported apps](docs/supported-apps.md). 11 apps, and Jira Service Management's service desk tools, are **Stable**
after running against a live Jira 11. The [changelog](CHANGELOG.md) lists every change and what to do when upgrading.
Until 1.0, minor versions may include breaking changes, and the changelog describes them. Coming next:

- more apps, one at a time, chosen from the Marketplace's most popular Data Center apps;
  [Supported apps](docs/supported-apps.md#roadmap) records each choice and why
- running the app tools against live instances of each app, to move them out of beta
- more Jira administration: creating and editing workflow schemes, moving a project with issues to another workflow
  scheme, replacing a workflow in place from its XML, and more of Jira's admin pages

## Have a question? Want to help?

Questions, ideas and bug reports are welcome as [issues](https://github.com/tekthar/atlassian-data-center-mcp/issues). To contribute
code or docs, read the [contributing guide](CONTRIBUTING.md) first; everyone taking part follows the
[Code of Conduct](CODE_OF_CONDUCT.md). Please report security problems through
[private reporting](SECURITY.md), not in public issues.

Running a supported Jira app's tools against your own instance is one of the most useful contributions: it's what
moves an app from Beta to Stable. The **Jira app support** issue form asks for what we need.

Thank you to [everyone who has contributed](https://github.com/tekthar/atlassian-data-center-mcp/graphs/contributors),
and to the open-source projects this one builds on.

```
packages/jira/          mcp-jira-dc
packages/confluence/    mcp-confluence-dc
packages/bitbucket/     mcp-bitbucket-dc
packages/common/        shared code (configuration, setup, tool selection, the tool search, the code sandbox),
                        bundled into each server and never published on its own
scripts/                bundling, versioning and release scripts
docs/                   guides
```

To run the tests:

```bash
npm install
npm run build
npm test
```

## Credits and licence

MIT licence.

Parts of the code come from two MIT-licensed projects, [b1ff/atlassian-dc-mcp](https://github.com/b1ff/atlassian-dc-mcp)
and [sooperset/mcp-atlassian](https://github.com/sooperset/mcp-atlassian). Their notices are in [LICENSE](LICENSE).
Thank you to both. It is built on the official
[MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) and
[quickjs-emscripten](https://github.com/justjake/quickjs-emscripten), and maintained by
[Tekthar](https://github.com/tekthar).

**Sister projects:** [abp-mcp](https://github.com/tekthar/abp-mcp), your ABP app, ready for AI agents, with the
permissions you already have; and [CASL .NET](https://github.com/tekthar/casl-net), permissions you can read out loud,
for .NET.
