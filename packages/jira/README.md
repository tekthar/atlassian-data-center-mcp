# mcp-jira-dc: MCP server for Jira Data Center and Jira Server

**Connect Claude, Cursor and any other MCP client to your self-hosted Jira Data Center or Jira Server, signed in as you.**

The server runs on your machine. Your MCP client starts it and talks to it over stdio; it calls Jira's REST API with
your personal access token, lists the everyday issue tools, and keeps 67 more one search away, plus the tools of
supported Jira apps such as Xray, Zephyr, ScriptRunner, BigPicture, Tempo, JMWE, Structure, Timesheet Tracking, Zephyr Essential, Tempo Capacity Planner, Git Integration, Inbox, Assets, Refined, Time to SLA, Advanced Roadmaps, STAGIL, Rich Filters, Gantt Charts, Email This Issue, WBS Gantt-Chart, BigTemplate, BigGantt, Extension for JSM, Jira Workflow Toolbox, Smart Checklists, Issue Templates, Configuration Manager, Exalate, Planning Poker, AIO Tests, TeamRhythm, The Scheduler, DevSamurai Resource Planning, Backbone Work Sync, Calendar for Jira, OKR in Jira, Elements Connect, Default Values, Dynamic Forms, Elements Copy & Sync, Risk Register, Timetracker, Reports and Timesheets, Capture for Jira, Event Calendar, QMetry, Easy Templates, SIL Engine, Requirements & Test Management, Canned Responses, ESU, Agile User Story Map, easeRequirements, Agile Poker, Power Scripts, Slack for Jira, JEMH, Automated Release Notes, Project Configurator, Capacity Tracker, QAlity Plus, AssetIT (IT Assets, License), TFS4JIRA, Portfolio Roadmaps, Easy Agile Roadmaps, Planyway, Exporter, Versions Hierarchy and draw.io when they're installed. Jira's own
permissions decide what you can do: the server can hide tools, never unlock them.

**Works with your Marketplace apps:** 405 more tools for test management (Xray, Zephyr, Zephyr Essential, AIO Tests, Capture for Jira, QMetry, Requirements & Test Management, QAlity Plus), requirements (easeRequirements), automation
(ScriptRunner, JMWE, Jira Workflow Toolbox, SIL Engine, Power Scripts), time tracking (Tempo Timesheets, Timesheet Tracking, Timetracker, Reports and Timesheets), planning (Structure, BigPicture, Tempo Capacity Planner, Advanced Roadmaps, Gantt Charts, WBS Gantt-Chart, BigTemplate, BigGantt, DevSamurai Resource Planning, Agile User Story Map, Capacity Tracker, Portfolio Roadmaps, Easy Agile Roadmaps, Planyway), code
(Git Integration, TFS4JIRA), notifications (Inbox), chat (Slack for Jira), IT assets (Assets, AssetIT), service portals (Refined, Extension for JSM), service levels (Time to SLA), tables and checklists on issues (STAGIL, Smart Checklists), dashboards (Rich Filters), customer email (Email This Issue, JEMH), reply templates (Canned Responses), progress roll-ups (ESU), issue templates (Issue Templates, Default Values, Easy Templates), configuration management (Configuration Manager, Project Configurator), release notes (Automated Release Notes), release trees (Versions Hierarchy), scheduled exports (Exporter), issue sync (Exalate, Backbone Work Sync, Elements Copy & Sync), estimation (Planning Poker, Agile Poker), retrospectives (TeamRhythm), recurring issues (The Scheduler), calendars (Calendar for Jira, Event Calendar), OKRs (OKR in Jira), external data fields (Elements Connect), form rules (Dynamic Forms), risk registers (Risk Register) and diagrams (draw.io), found on your instance at startup. See [Jira apps](#jira-apps).

```bash
npx -y mcp-jira-dc setup                    # saves your Jira address and token
claude mcp add jira -- npx -y mcp-jira-dc   # connects Claude Code
```

> Not affiliated with or endorsed by Atlassian. Jira is a trademark of Atlassian.

## Why run it on your machine?

| | A hosted MCP connector | **mcp-jira-dc** |
|---|---|---|
| Works with Jira Data Center and Server | depends on the service | **yes** |
| Reaches a Jira behind your firewall or VPN | only if Jira is exposed to the service | **yes**: wherever your machine can reach |
| Where your token lives | with the service | **on your machine**: your OS keychain, or a file only your user can read |
| Hides tools your account can't use | depends on the service | **yes**: reads your Jira permissions at startup |
| Who decides which tools the agent sees | the service | **you**, with a few settings |
| Something to host, approve or pay for | the service | **nothing**: `npx` runs it |

[Atlassian's official MCP server](https://github.com/atlassian/atlassian-mcp-server) is a hosted server for Atlassian
Cloud.

## Install

You need Node.js 22.22.2 or later, Jira Data Center or Jira Server, and a personal access token. To create one, open
your profile picture in Jira, then **Personal Access Tokens** > **Create token**.

**1. Save your address and token.** `setup` asks for them, checks them with one request to Jira, and saves them:

```bash
npx -y mcp-jira-dc setup
```

The token goes to your OS keychain: the macOS Keychain, Windows Credential Manager, or on Linux the desktop
keyring (GNOME Keyring or KWallet). Everything else goes to `~/.mcp-jira-dc/settings.env`
(`%USERPROFILE%\.mcp-jira-dc\settings.env` on Windows), which only your user can read. Without a keychain, such as
on a Linux server, the token goes in that file too.

Coming from 0.49 or earlier? The server copies the settings and token those versions saved
(`~/.atlassian-dc-mcp/jira.env`, keychain service `atlassian-dc-mcp`) the first time it starts, so
there is nothing to redo. The old ones are left as they are.

**2. Connect your client.** `install` registers the server with Claude Code or Claude Desktop for you:

```bash
npx -y mcp-jira-dc install --claude-code      # runs claude mcp add
npx -y mcp-jira-dc install --claude-desktop   # edits Claude Desktop's config, after backing it up
```

Cursor, VS Code and other clients with an `mcpServers` file:

```json
{
  "mcpServers": {
    "mcp-jira-dc": { "command": "npx", "args": ["-y", "mcp-jira-dc"] }
  }
}
```

To skip `setup`, put the settings in that entry instead:
`"env": { "JIRA_HOST": "jira.example.com", "JIRA_API_TOKEN": "<personal access token>" }`.

## Commands

| Command | Does |
|---|---|
| `npx -y mcp-jira-dc` | Serves Jira over stdio. This is what your MCP client runs. |
| `npx -y mcp-jira-dc setup` | Asks for your address and token, checks them against Jira, and saves them. |
| `setup --non-interactive --host <host> --token <token>` | The same from flags, for scripts and CI. Exits non-zero if the token doesn't work. Values you leave out come from your existing settings. |
| `setup --help` | Lists every option. |
| `npx -y mcp-jira-dc install --claude-code [--scope user\|project\|local]` | Registers the server with Claude Code by running `claude mcp add`. |
| `npx -y mcp-jira-dc install --claude-desktop` | Adds the server to Claude Desktop's configuration, after backing it up. |
| `npx -y mcp-jira-dc doctor` | Checks Node.js, where each setting comes from, the keychain, signing in, and the tools your client will see, and says how to fix what's wrong. The token is masked. |

## What the agent sees

The tool list holds the everyday tools for issues, comments, transitions and attachments, plus four more:

| Tool | What it's for |
|---|---|
| `jira_searchTools` | Finds any other tool by keyword, such as "sprint issues", and returns its description and input schema. Its own description names every toolset it can reach. |
| `jira_runReadTool` | Runs a found tool that only reads Jira. |
| `jira_runWriteTool` | Runs a found tool that changes Jira. Your client can ask you first, as for any write. |
| `jira_runCode` | Runs a short JavaScript snippet that combines several read calls and returns only the answer. |

A tool the search marks `"elevated": true` needs a Jira administrator's session: run it, and it asks you to approve one
in your browser first. See [Administration](#administration).

A tool that's switched off still turns up in the search, marked `"available": false`, with the reason and numbered
steps to turn it on: which line to add to which file, then restart your AI app. That covers a tool a setting keeps off
(such as `jira_deleteVersion`), a delete tool whose toolset isn't in `TOOLSETS`, a write tool in read-only mode, and a
tool your Jira account lacks the permission for. The agent passes the steps on, so nobody has to guess.

When no tool can do a task, the tool search points the agent to `jira_reportToolGap`, and administrators can ask
`jira_findAppGaps` which installed apps have no tools. See [Asking for missing tools](#asking-for-missing-tools).

For a question that takes many calls, `jira_runCode` keeps the intermediate results out of the context:

```js
const { issues } = await tools.jira_getSprintIssues({ sprintId: 42 });
const blocked = issues.filter((issue) => issue.status === 'Blocked');
return blocked.map((issue) => `${issue.key} ${issue.summary}`);
```

The snippet runs in QuickJS, a JavaScript engine compiled to WebAssembly, in its own worker thread. It sees only
`tools`, `callTool` and `console`: no network, files, processes or timers. It can call read tools only, and stops after
30 seconds or 50 tool calls (4 at a time), at 64 MB of memory, or with a result over 100,000 characters. If it crashes
the engine, only that run fails.

## Files

The server keeps one folder for files: **Jira files** in your Documents folder. On Windows that's the Documents folder
Explorer shows, even when OneDrive has moved it. The server creates it on first use, and `setup` and `doctor` print
where it is. No setting is needed.

- **Attaching a file from anywhere.** Ask for it by its path: "attach C:\Users\me\Desktop\bug.mp4 to ACS-123". The
  agent calls `jira_requestFile`, and the server asks you itself: in the chat when your client can show the question,
  otherwise on a page it opens in your browser. "Allow the agent to send bug.mp4 (54 MB, from C:\Users\me\Desktop) to
  Jira?" On **Allow**, it copies the file into the folder, and the agent attaches it with `jira_uploadAttachment`. The
  copy is removed once it's attached; the original is never touched.
- **Not asked every time.** Next to **Allow** (this file) and **Deny**, the question offers **Allow until restart**:
  the files the agent asks for later are copied without a question until your AI app restarts. **Always allow** does
  the same from then on, by saving `JIRA_FILES_ASK=never` in your settings file; delete that line to be asked again.
  The checks below still apply to every file, and the agent is told the file was sent without a question.
- **No path?** The page has a **Choose file** button instead.
- **Files you put in the folder yourself** can be attached without a question. `jira_listFiles` lists the folder.
- **Saving attachments.** `jira_downloadAttachment` with `save: true` saves into the folder: as
  `Jira files\ACS-123\name` when asked for by issue key, in the folder itself when asked for by attachment id. A name that's taken gets " (2)"; nothing is overwritten. Videos are written to disk as
  they arrive.
- **The user list.** `jira_exportUsers` saves it here as an Excel file; see [Users and last sign-in](#users-and-last-sign-in).

Before it asks you, the server checks the file:

- **Its type.** From outside the folder it reads only documents, images, videos, audio, logs and zip files: pdf, doc,
  docx, xls, xlsx, ppt, pptx, odt, ods, odp, rtf, txt, md, csv, png, jpg, jpeg, gif, webp, bmp, tif, tiff, heic, svg,
  mp4, mov, m4v, avi, mkv, webm, wmv, mp3, wav, m4a, log and zip. Config and secret files such as `.json`, `.env`,
  `.yaml`, `.pem` and `id_rsa` are refused, and the answer gives the steps to allow a type: `JIRA_FILES_TYPES=default,json`
  adds `.json`. For a one-off, put the file in the folder yourself instead.
- **Its size.** Jira's own attachment limit, which the server asks Jira for, and its own: 100 MB by default. A file
  that's too big is refused before you're asked.
- **That it's one ordinary file**, not a folder or a link.

The question shows the file's name, folder, size and what it's for. The server can't tell what's inside a file:
sending it is your call. With **Allow until restart** or **Always allow** there's no question, so the agent could send
any document it's led to, for example by an issue someone else wrote; use them where you trust what the agent reads.

## Toolsets

**On** toolsets are listed directly. **Gateway** toolsets are reached through `jira_searchTools`. **Off** toolsets need
`TOOLSETS`.

| Toolset | Default | Tools |
|---|---|---|
| `jira_issues`: search, read, create and update issues | on | `jira_searchIssues`, `jira_getIssue`, `jira_createIssue`, `jira_updateIssue` |
| `jira_comments`: read, add and edit issue comments | on | `jira_getIssueComments`, `jira_postIssueComment`, `jira_updateIssueComment` |
| `jira_transitions`: list and run workflow transitions | on | `jira_getTransitions`, `jira_transitionIssue` |
| `jira_attachments`: download and upload issue attachments, through your [files folder](#files) | on | `jira_downloadAttachment`, `jira_uploadAttachment`, `jira_requestFile`, `jira_listFiles` |
| `jira_links`: issue link types, link and unlink issues | gateway | `jira_getIssueLinkTypes`, `jira_linkIssues`, `jira_unlinkIssues` (destructive) |
| `jira_watchers`: watch and unwatch issues as yourself | gateway | `jira_watchIssue`, `jira_unwatchIssue` |
| `jira_versions`: project versions (releases) | gateway | `jira_getProjectVersions`, `jira_getVersion`, `jira_createVersion`, `jira_updateVersion`, `jira_deleteVersion` (destructive, opt-in) |
| `jira_development`: branches, commits and pull requests linked to issues | gateway | `jira_getIssueDevelopmentInfo` |
| `jira_issue_management`: list a project's issues, bulk-create, assign and delete issues | gateway | `jira_getProjectIssues`, `jira_batchCreateIssues`, `jira_assignIssue`, `jira_deleteIssue` (destructive) |
| `jira_watcher_management`: list an issue's watchers and add or remove other users | gateway | `jira_getIssueWatchers`, `jira_addWatcher`, `jira_removeWatcher` |
| `jira_users`: look up user profiles and assignable users, and [list users with when they last signed in](#users-and-last-sign-in), in the chat or as an Excel file | gateway | `jira_getUserProfile`, `jira_searchAssignableUsers`, `jira_listUsers`, `jira_exportUsers` |
| `jira_fields`: find fields, issue-type create schemas and allowed values | gateway | `jira_searchFields`, `jira_getFieldOptions`, `jira_getCreateFields`, `jira_getProjectIssueTypes`, `jira_getProjectFields` |
| `jira_projects`: list and search projects, list components, create versions in bulk | gateway | `jira_getAllProjects`, `jira_searchProjects`, `jira_getProjectComponents`, `jira_batchCreateVersions` |
| `jira_workflows`: statuses and their categories, a project's workflow scheme, a workflow's statuses and transitions | gateway | `jira_getStatuses`, `jira_getProjectWorkflowScheme`, `jira_getWorkflow` |
| `jira_agile`: boards and sprints, their issues, sprint planning | gateway | `jira_getAgileBoards`, `jira_getBoardIssues`, `jira_getSprintsFromBoard`, `jira_getSprintIssues`, `jira_createSprint`, `jira_updateSprint`, `jira_addIssuesToSprint`, `jira_moveIssuesToBacklog` |
| `jira_worklog`: read and log work time | gateway | `jira_getWorklog`, `jira_addWorklog` |
| `jira_remote_links`: add web links to issues and move issues into epics | gateway | `jira_createRemoteIssueLink`, `jira_linkToEpic` |
| `jira_gaps`: ask for tools that don't exist yet | gateway | `jira_reportToolGap`, `jira_findAppGaps` |
| `jira_analytics`: issue timelines, SLAs, epic hierarchy, cross-project links, development info in bulk | gateway | `jira_getIssueDates`, `jira_getIssueSla`, `jira_getProjectEpicHierarchy`, `jira_getCrossProjectDependencies`, `jira_getIssuesDevelopmentInfo` |
| `jira_service_desk`: Jira Service Management desks, queues, request types and requests | off | `jira_getServiceDeskForProject`, `jira_getServiceDeskQueues`, `jira_getQueueIssues`, `jira_getRequestTypes`, `jira_getRequestTypeGroups`, `jira_getRequestTypeFields`, `jira_createCustomerRequest` |
| `jira_admin`: a short administrator session a person approves with their password | gateway | `jira_requestAdminAccess`, `jira_getAdminAccess`, `jira_endAdminAccess` |
| `jira_admin_workflows`: workflows and their conditions, validators and post functions; elevated, so each tool asks for an approved session | gateway | `jira_getWorkflowDefinition`, `jira_getWorkflowRuleTypes`, `jira_addWorkflowRule`, `jira_deleteWorkflowRule`, `jira_createWorkflow`, `jira_copyWorkflow`, `jira_updateWorkflow`, `jira_importWorkflowXml`, `jira_deleteWorkflow` (destructive) |
| `jira_admin_workflow_designer`: a workflow's statuses and transitions, and an active workflow's draft, with your own token through Jira's workflow designer | gateway | `jira_addWorkflowStatus`, `jira_updateStatus`, `jira_removeWorkflowStatus` (destructive), `jira_addWorkflowTransition`, `jira_updateWorkflowTransition`, `jira_deleteWorkflowTransition` (destructive), `jira_publishWorkflowDraft` (destructive), `jira_discardWorkflowDraft` (destructive) |
| `jira_admin_fields`: field configurations, and custom field contexts and options, with your own token; options and defaults one at a time, elevated | gateway | `jira_getFieldConfiguration`, `jira_updateFieldConfigurationItem`, `jira_getCustomFieldContexts`, `jira_getCustomFieldOptions`, `jira_replaceCustomFieldOptions` (destructive), `jira_createCustomFieldContext`, `jira_updateCustomFieldContext`, `jira_deleteCustomFieldContext` (destructive), `jira_setCustomFieldOptions`, `jira_setCustomFieldDefault` |
| `jira_admin_field_configurations`: field configurations and their schemes, a field's description and renderer; elevated | gateway | `jira_getFieldConfigurations`, `jira_createFieldConfiguration`, `jira_updateFieldConfiguration`, `jira_deleteFieldConfiguration` (destructive), `jira_setFieldDescriptionAndRenderer`, `jira_getFieldConfigurationSchemes`, `jira_createFieldConfigurationScheme`, `jira_updateFieldConfigurationScheme`, `jira_deleteFieldConfigurationScheme` (destructive) |
| `jira_admin_screens`: screens with their tabs and fields, with your own token; screen schemes and issue type screen schemes, elevated | gateway | `jira_getScreens`, `jira_getScreen`, `jira_addScreenField`, `jira_removeScreenField`, `jira_setScreenLayout`, `jira_createScreen`, `jira_updateScreen`, `jira_deleteScreen` (destructive), `jira_getScreenSchemes`, `jira_createScreenScheme`, `jira_updateScreenScheme`, `jira_deleteScreenScheme` (destructive), `jira_getIssueTypeScreenSchemes`, `jira_createIssueTypeScreenScheme`, `jira_updateIssueTypeScreenScheme`, `jira_deleteIssueTypeScreenScheme` (destructive) |
| `jira_admin_issue_constants`: statuses, resolutions and priorities; changing them is elevated | gateway | `jira_getIssueConstants`, `jira_createIssueConstant`, `jira_updateIssueConstant`, `jira_deleteIssueConstant` (destructive) |
| `jira_admin_projects`: the schemes a project uses; screens, field configurations and workflows are elevated | gateway | `jira_getProjectSchemes`, `jira_setProjectSchemes`, `jira_getProjectScreenAndFieldSchemes`, `jira_setProjectScreenAndFieldSchemes`, `jira_setProjectWorkflowScheme` |
| `jira_service_desk_requests`: work Jira Service Management requests: search them, read SLAs, comment in public or internally, answer approvals, manage participants, take customer transitions, list organizations | off | `jira_searchCustomerRequests`, `jira_getRequestSlas`, `jira_getRequestComments`, `jira_addRequestComment`, `jira_getRequestApprovals`, `jira_answerApproval`, `jira_getRequestParticipants`, `jira_updateRequestParticipants`, `jira_getCustomerTransitions`, `jira_performCustomerTransition`, `jira_getOrganizations` |

The tool search never offers a destructive tool. To use one, turn on its toolset with `TOOLSETS`.

The two Jira Service Management toolsets, `jira_service_desk` and `jira_service_desk_requests`, are never offered
through `jira_searchTools` either, even when Jira Service Management is installed. Name them in `TOOLSETS` to use them,
for example `TOOLSETS=default,jira_service_desk,jira_service_desk_requests`.

### Workflows

`jira_workflows` reads how a project's workflows run, so they can be written up without the admin pages:

- `jira_getStatuses` lists every status with its category (To Do, In Progress or Done), or with `projectKey` a
  project's statuses and which ones each issue type uses. Anyone who can browse the project may read them.
- `jira_getProjectWorkflowScheme` names the workflow each of a project's issue types uses. Jira serves the workflow
  scheme to the project's administrators and to Jira administrators. Anyone else gets the statuses each issue type uses,
  with a note saying why.
- `jira_getWorkflow` reads a workflow from the workflow designer behind Jira's diagram editor: its statuses with their
  categories, and each transition with its id, name, source statuses, target status and screen. Initial, global
  ("from any status") and looped transitions are marked as such. With `draft`, it reads an active workflow's draft
  when it has one. Jira shows a workflow to Jira administrators, and to the administrators of a project that uses it
  (or users with the View Read-Only Workflow permission there).

The workflow designer and the project settings route that `jira_getProjectWorkflowScheme` falls back to are Jira's own
internal REST APIs, which Atlassian doesn't document. Their routes and responses were read from the plugins bundled with
Jira Software 11.3.13, so a later Jira release could change them.

### Users and last sign-in

`jira_listUsers` lists Jira's users with when each last signed in, newest first, for questions like "who are our active
users and when did they last log in?" or a licence review. It lists active users unless `includeInactive` is set, and
`signedInWithinDays` or `notSignedInForDays` keep only the users who did or didn't sign in in that time. `lastLogin` is
`null` for someone who never signed in. The answer counts all of them (signed in in the last 30 and 90 days, ever,
never) and shows 50 at a time.

`jira_exportUsers` saves the whole list, with the same filters, as an Excel file in your [files folder](#files):
`Jira users 2026-12-29.xlsx`, with last sign-ins in your computer's time zone. It holds names and email addresses, so
share it with care. It doesn't change Jira, but it writes a file, so your client asks you as for a write.

Jira gives a last sign-in one user at a time, so a large directory takes several calls: about three minutes for 6,000
users. Each call reads for up to 40 seconds, answers how far it got, and the next one carries on from there. What was
read is kept for 15 minutes, in memory only, so another filter or the export after it is answered at once; `asOf` says
when it was read. Both use your own token, and Jira shows the last sign-in to anyone who may browse users.

## Asking for missing tools

Agents find the gaps: a task no tool can do, or an app no tool covers. Two tools in `jira_gaps` turn a gap into a link
to this project's GitHub issue forms, filled in. **Nothing is sent.** The agent gives you the link, and you review the
issue, add what's missing and submit it from your own GitHub account, or close the tab.

| Tool | What it does |
|---|---|
| `jira_reportToolGap` | Drafts an issue for a task: the [app support](https://github.com/tekthar/atlassian-data-center-mcp/issues/new?template=app_support.yml) form when it belongs to a Marketplace app, the [feature request](https://github.com/tekthar/atlassian-data-center-mcp/issues/new?template=feature_request.yml) form otherwise. It fills in the Jira version, and for an administrator the app's installed version. The tool search's description, and its answer when nothing matches, point to it. |
| `jira_findAppGaps` | Lists the Marketplace apps installed on Jira, whether this server has tools for them and whether they're offered, and a link asking for tools for each app without. It reads Jira's plugin manager, which only administrators may read. Atlassian's own plugins and language packs are left out. |

The issue is public, so the agent is told to describe the task in general terms. The tools also mask the Jira address,
email addresses and the token in what the agent writes. Read the issue before you submit it all the same.

## Administration

Some of Jira's administration has no REST API that a token may use: workflow conditions, validators and post
functions, creating, copying and importing workflows, and [screen schemes, field configurations, statuses and the
like](#screens-field-configurations-statuses-and-project-schemes). These are Jira's admin pages, and Jira asks for the
administrator's password again before opening them ("Administrator Access"). A token can't answer that, so these
tools are **elevated**: each one asks a person to approve a short session before it does anything. A workflow's
statuses and transitions need no session: see [Statuses, transitions and drafts](#statuses-transitions-and-drafts).
Neither do field configurations and custom field options: see [Fields and options](#fields-and-options).

The elevated tools are in the tool search, marked `"elevated": true`, and only Jira administrators see them.
`jira_deleteWorkflow` deletes, so like every delete tool it needs `TOOLSETS`. `jira_runCode` never calls an elevated
tool, not even one that only reads.

1. The agent runs an elevated tool, say `jira_addWorkflowRule`. With no session yet, the server opens a one-time page
   on your computer in your browser and waits up to 40 seconds. The agent shows you a four-letter code.
2. Check that the code on the page matches the one the agent showed. The page also shows the Jira address, the
   account and the purpose. Then type your Jira password.
3. The server signs a Jira session in with it, the way Jira's own login page does, and passes "Administrator Access".
   It then clears the password. **The password never reaches the agent**, and it isn't stored or logged.
4. The tool carries on with its task. If you take longer than 40 seconds, it answers that nothing was done yet, with
   the code and the link, and the agent runs it again once you've approved.
5. Later elevated tools use the same session until its time limit. The agent ends it sooner with
   `jira_endAdminAccess`, which drops "Administrator Access" and signs the session out.

The agent can also ask for a session up front with `jira_requestAdminAccess`, and check it with `jira_getAdminAccess`.
With `JIRA_ADMIN_ACCESS_OPEN_BROWSER=false` the server doesn't open the page itself, and the agent gives you the link.

| Rule | Why |
|---|---|
| The session is always the token's own account, and the page has no username field | The person can't approve a more powerful account than the one the server is set up with, and Jira's audit log names the same person |
| It lasts `JIRA_ADMIN_ACCESS_MINUTES` at most (10 unless set); a tool may ask for less | A hard stop, whatever Jira does |
| Every few minutes it opens a small admin page, so Jira's own idle time doesn't end it early. Set `JIRA_ADMIN_ACCESS_KEEPALIVE_MINUTES=0` to let Jira end it when idle | Jira doesn't say how long "Administrator Access" lasts |
| `jira_getAdminAccess` with `checkJira` asks Jira whether its admin pages still open, and any tool that meets Jira's password page instead ends the session and says so | Jira can end the session on its own |
| Only the admin pages these tools use are reachable through the session, each named in the server: workflows, and the issue configuration pages for statuses, resolutions, priorities, screens, field configurations, their schemes, custom field options and a project's screen, field configuration and workflow schemes. Never the script console, users and groups, apps, licences or system settings | Least privilege |
| Rule types that run a script (ScriptRunner's, JMWE's Groovy types and the like), settings that hold code, and workflow XML whose rules run inline code are refused before anything is sent, unless `JIRA_ADMIN_ALLOW_SCRIPTED_RULES=true` | A script runs on the Jira server and can change anything there |
| The link expires after 10 minutes, the page refuses posts from any other site, and a second wrong password ends the request | |

What the tools do. As in Jira's own editor, the rules of an active workflow change in its draft, which Jira creates on
the first change; projects keep the published workflow until `jira_publishWorkflowDraft` publishes it, and
`jira_discardWorkflowDraft` throws it away (both in [`jira_admin_workflow_designer`](#statuses-transitions-and-drafts)).
An inactive workflow changes directly.

| Tool | Does |
|---|---|
| `jira_getWorkflowDefinition` | Steps with their status ids, and every transition with its conditions, validators and post functions, from the workflow's XML; with `draft`, an active workflow's draft; with `includeXml`, the XML too |
| `jira_getWorkflowRuleTypes` | The condition, validator or post function types Jira offers for a transition, Jira's own and every app's (ScriptRunner, JMWE, Assets…), by type key |
| `jira_addWorkflowRule` | Adds a rule by type key, in the draft when the workflow is active. A type with settings first returns its settings form and adds nothing; call again with `params` |
| `jira_deleteWorkflowRule` | Deletes a rule by its index. `jira_addWorkflowRule` adds it back |
| `jira_createWorkflow`, `jira_copyWorkflow`, `jira_updateWorkflow` | Create an empty workflow, copy one under a new name, rename one or change its description |
| `jira_importWorkflowXml` | Creates a workflow from OSWorkflow XML. Jira allows it only for system administrators |
| `jira_deleteWorkflow` | Deletes an inactive workflow that no scheme uses (destructive) |

Statuses and transitions themselves are changed with `jira_admin_workflow_designer`, or written into the XML for
`jira_importWorkflowXml`. Every change is read back from the workflow's XML before the tool answers.

Limits:
- The server must run on the computer of the person who approves, since the link is on `127.0.0.1`.
- Jira must sign in with a password: two-step verification and single sign-on are not supported yet.
- After several failed sign-ins, Jira asks for a captcha; sign in once in a browser to clear it.
- Tested on Jira Data Center 10.3.18 and 11.3.13.

### Statuses, transitions and drafts

`jira_admin_workflow_designer` changes a workflow's statuses and transitions through the REST API behind Jira's
workflow designer, the diagram editor. It needs only your token: no password and no session to approve. Only Jira
administrators see its tools. The tool search offers the four that add or change; the four destructive ones need
`TOOLSETS=default,jira_admin_workflow_designer`.

| Tool | Does |
|---|---|
| `jira_addWorkflowStatus` | Adds an existing status, by id or name, or creates one in a category and adds it; with `globalTransition`, every status can move to it |
| `jira_updateStatus` | Renames a status or changes its description or category. Statuses are shared, so this changes it in every workflow |
| `jira_removeWorkflowStatus` | Removes a status and its transitions, once Jira's own check allows it: no issues in it, and not the status issues start in (destructive) |
| `jira_addWorkflowTransition` | Adds a normal, global or looped transition, with a screen if given, and answers its id |
| `jira_updateWorkflowTransition` | Changes a transition's name, description or screen; for a normal one also the status it goes to and the statuses it leaves from |
| `jira_deleteWorkflowTransition` | Deletes a transition, or takes a shared one off one of the statuses it leaves from (destructive) |
| `jira_publishWorkflowDraft` | Publishes an active workflow's draft to every project that uses it. Jira keeps no copy of the version it replaces (destructive) |
| `jira_discardWorkflowDraft` | Throws an active workflow's draft away (destructive) |

As in Jira's own editor, an active workflow is changed in its draft. Jira creates the draft on the first change, and
projects keep the published workflow until `jira_publishWorkflowDraft`. `jira_getWorkflow` with `draft` reads it. An
inactive workflow is changed directly. Jira's own "jira" workflow can't be changed.

Each tool reads the workflow back to check that the change is there, and answers with the problems the diagram editor
would show, such as a status no transition leads to. `jira_publishWorkflowDraft` publishes nothing while the draft has
a critical problem, unless `ignoreProblems` is set. To keep the published version, copy it first with
`jira_copyWorkflow`.

Which toolset to use:
- Statuses, transitions, their screens, and drafts: `jira_admin_workflow_designer`, with your token.
- Conditions, validators and post functions, and creating, copying, renaming, importing or deleting workflows:
  `jira_admin_workflows`, elevated.

Atlassian doesn't document the workflow designer's REST API. Its routes were read from the plugin bundled with Jira
Software 11.3.13, so a later Jira release could change them. These tools haven't run against a live Jira yet.

### Fields and options

`jira_admin_fields` changes which fields a field configuration requires or hides, and sets a custom field's contexts
and options, with your token. Jira answers all of these only for Jira administrators. The tool search offers all but
the destructive ones, `jira_replaceCustomFieldOptions` and `jira_deleteCustomFieldContext`, which need
`TOOLSETS=default,jira_admin_fields`.

| Tool | Does |
|---|---|
| `jira_getFieldConfiguration` | A field configuration's fields, a page at a time: required or hidden, whether Jira lets either change, the renderer and the screens that show it, and the projects that use the configuration |
| `jira_updateFieldConfigurationItem` | Makes a field required or optional, or hides or shows it, for every project and issue type that uses the configuration |
| `jira_getCustomFieldContexts` | A custom field's contexts: the projects and issue types each applies to, and its default value |
| `jira_getCustomFieldOptions` | A context's options in order, with their ids and which are disabled |
| `jira_replaceCustomFieldOptions` | Replaces every option of a context with the list given (destructive) |
| `jira_createCustomFieldContext`, `jira_updateCustomFieldContext` | Adds a context for some projects and issue types, or all of them, or changes one. Jira refuses a project that another context of the field already covers |
| `jira_deleteCustomFieldContext` | Deletes a context and its options; issues in its projects lose the values they held (destructive) |
| `jira_setCustomFieldOptions` | Elevated. Renames, adds, enables, disables and reorders a context's options one at a time on Jira's options page, so option ids stay and issues keep their values. With `dryRun`, lists the steps |
| `jira_setCustomFieldDefault` | Elevated. Sets a context's default option, or clears it |

`-1` is the default field configuration. Jira has no REST route that names a project's field configuration, so the id
of another one is in the address of its page under Jira administration > Issues > Field configurations.
`jira_getFieldConfiguration` lists the projects that use it. Jira won't hide or make optional the fields it always
needs, such as Summary, or change a field an app locks. The tool says so before sending anything. Hiding a required
field takes `required: false` as well, and making a hidden field required takes `hidden: false`.

Jira's REST API can't add, rename, disable or reorder one option at a time. Its only change replaces the whole list:
Jira deletes the context's options and creates the list again, with new ids. Issues keep the ids of the options they
held, so they lose those values, and disabled options come back enabled. `jira_replaceCustomFieldOptions` therefore
counts the issues that hold a value of the field, in any context, and refuses while there are any, unless
`issuesMayLoseValues` is set. It always refuses a cascading select's child options, which it can't set. It suits a
new field, or one no issue uses yet.

To change the options of a field in use, `jira_setCustomFieldOptions` is the safe way: it works through Jira's own
options page in an approved session, so nothing is deleted.

Each change is read back before the tool answers. The field configuration and context routes are Jira's internal REST
APIs, and the options change comes from Jira's project configuration plugin. Atlassian doesn't document them. They
were read from the plugins bundled with Jira Software 11.3.13, so a later Jira release could change them. Tested on
Jira Data Center 11.3.13.

### Screens, field configurations, statuses and project schemes

These toolsets cover the rest of Jira's issue configuration. Reading and changing a screen's tabs and fields, and a
project's permission, notification, issue security and priority schemes, take your token alone. Everything that Jira
only offers on its admin pages is elevated: it runs in a session you approve, as described in
[Administration](#administration). Only Jira administrators see these tools. The tool search offers all but the
destructive ones, which need their toolset in `TOOLSETS`, for example `TOOLSETS=default,jira_admin_screens`.

| Toolset | With your token | Elevated |
|---|---|---|
| `jira_admin_screens` | `jira_getScreens` lists screens with the screen schemes and workflows that use each. `jira_getScreen` reads a screen's tabs and fields. `jira_addScreenField` and `jira_removeScreenField` change one field. `jira_setScreenLayout` makes the tabs and fields exactly the layout given, and with `dryRun` lists the steps first | Create, copy, rename and delete screens; screen schemes (a screen for the default, create, edit and view operations); issue type screen schemes (a screen scheme per issue type) |
| `jira_admin_field_configurations` | | Create, copy, rename and delete field configurations; set a field's description and renderer (wiki or plain text) in one; field configuration schemes (a field configuration per issue type) |
| `jira_admin_issue_constants` | `jira_getIssueConstants` lists statuses with their category, resolutions, and priorities with their icon and colour | Add, change and delete statuses, resolutions and priorities. Deleting a resolution or priority in use moves its issues to `replaceWith` |
| `jira_admin_projects` | `jira_getProjectSchemes` reads a project's permission, notification, issue security, priority and workflow schemes. `jira_setProjectSchemes` chooses the first four | `jira_getProjectScreenAndFieldSchemes` and `jira_setProjectScreenAndFieldSchemes`: the project's issue type screen scheme and field configuration scheme. `jira_setProjectWorkflowScheme`: the workflow scheme of a project with no issues |

Things to know:
- The tools that change a scheme's issue types (`jira_updateScreenScheme`, `jira_updateIssueTypeScreenScheme`,
  `jira_updateFieldConfigurationScheme`) change only the entries given; `null` takes one back to the default. Each
  has `dryRun`.
- A delete is refused while something still uses the item, and the answer names what does. Jira 11 deletes a screen
  that a screen scheme uses even though its page says it can't, so the tools check first instead of relying on Jira.
- Jira's REST API leaves out statuses that no workflow uses, so the elevated status tools read Jira's statuses page.
- Every change is read back before the tool answers.
- `jira_setProjectWorkflowScheme` changes the workflow scheme of a project with no issues, such as a new one. With
  issues, Jira moves each issue to its new workflow, mapping statuses on the way, so the tool refuses and points to
  Jira's own Switch scheme page. Editing workflow schemes themselves isn't covered yet.
- Tested on Jira Data Center 11.3.13.

## Jira apps

The server also works with Jira apps from the Atlassian Marketplace. An app's tools are offered only when the app is
installed: at startup the server makes one request per app to check, and leaves out the apps that aren't there. Their
toolsets are off by default, so their tools are reached through `jira_searchTools` and cost nothing until used. Jira
Service Management's tools are the `jira_service_desk` and `jira_service_desk_requests` toolsets in
[Toolsets](#toolsets). They aren't found by detection or offered through `jira_searchTools`: turn them on with
`TOOLSETS`.

| App | Versions | Status |
|---|---|---|
| Xray, test management | 8 | Beta |
| ScriptRunner, scripting and automation | 9 and 10 | Stable on 10, beta on 9 |
| draw.io, diagrams | 11 | Beta, read-only |
| Zephyr, test management | 12 | Stable |
| BigPicture, portfolio and project management | 8 | Stable |
| Tempo Timesheets, time tracking | 20 | Beta |
| JMWE, workflow extensions | 10 | Stable |
| Structure, hierarchies and portfolio planning | 9 | Beta |
| Timesheet Tracking, planned work and timers | 9 | Beta, read-only |
| Tempo Capacity Planner, resource planning | 20 | Beta |
| Git Integration for Jira, commits, branches and pull requests | 6 | Beta, read-only |
| Inbox for Jira, in-app notifications and reminders | 6 | Stable |
| Assets, the JSM CMDB (formerly Insight) | 21, with JSM 11.3 | Stable |
| Refined for Jira Service Management, portal sites and categories | 4 | Stable, read-only |
| Time to SLA, SLAs and business calendars | 12 | Stable, read-only |
| Advanced Roadmaps, teams and plans (bundled with Jira Software) | 11.3 | Stable, read-only |
| STAGIL Tables and Checklists, tables and checklists on issues | 4 | Stable |
| Rich Filters for Jira Dashboards, dashboard gadgets | 4 | Stable, read-only |
| Gantt Charts for Structure, schedules, baselines and critical path | 5 | Beta, read-only |
| Email This Issue, customer email on issues | 10 | Beta, read-only |
| WBS Gantt-Chart for Jira, work breakdown and schedules | 9 | Beta, read-only |
| BigTemplate, BigPicture's export templates | 8 | Beta, read-only |
| BigGantt, BigPicture's Gantt module | 8 | Beta, read-only |
| Extension for Jira Service Management, portal visibility and dynamic forms | 9 | Beta, read-only |
| Jira Workflow Toolbox, workflow functions and automation | 3 | Beta, read-only |
| Smart Checklists for Jira, checklists on issues | 7 | Beta, read-only |
| Issue Templates for Jira, templates offered when creating issues | 8 | Beta, read-only |
| Configuration Manager for Jira, configuration snapshots and deployments | 9 | Beta, read-only |
| Exalate, issue sync with other trackers | 5 | Beta, read-only |
| Planning Poker, estimation games and votes | 4 | Beta, read-only |
| AIO Tests, test cases, cycles and runs | 4 | Beta, read-only |
| Easy Agile TeamRhythm, retrospectives and story maps | 16 | Beta, read-only |
| The Scheduler, recurring scheduled issues | 6 | Beta, read-only |
| DevSamurai Resource Planning, resource planning and Gantt charts | 10 | Beta, read-only |
| Backbone Work Sync, issue sync between Jira projects | 5 | Beta, read-only |
| Calendar for Jira, team calendars of issues and events | 4 | Beta, read-only |
| OKR in Jira, objectives, key results and check-ins | 10 | Beta, read-only |
| Elements Connect, fields from external data sources | 7 and 8 | Beta, read-only |
| Default Values for 'Create Issue' screen, create screen defaults | 7 | Beta, read-only |
| Dynamic Forms for Jira, field and tab visibility rules | 8 | Beta, read-only |
| Elements Copy & Sync, issue copy and sync between projects, Jira instances and Confluence | 4 and 5 | Beta, read-only |
| Risk Register, risks scored by probability and impact | 9 | Beta, read-only |
| Timetracker, worklog reports and attributes | 7 | Beta, read-only |
| Reports and Timesheets for Jira, saved reports, teams and timesheet approvals | 8 | Beta, read-only |
| Capture for Jira, exploratory test sessions, their notes and raised issues | 11 | Beta, read-only |
| Event Calendar for Jira, team and personal calendars of events | 1 | Beta, read-only |
| QMetry Test Management for Jira, test cases, cycles and their results | 4 | Beta, read-only |
| Easy Templates for Jira, templates that create trees of issues | 3 | Beta, read-only |
| SIL Engine, the SIL scripting language behind Power Scripts | 8 | Beta, read-only |
| Requirements & Test Management for Jira, requirements, test cases, plans and executions | 11 | Beta, read-only |
| Canned Responses Pro Templates for Jira, reply templates for comments | 4 | Beta, read-only |
| ESU - Progress Bars, Budget & Hierarchy Sum-Up, sums rolled up an issue hierarchy | 4 | Beta, read-only |
| Agile User Story Map, Portfolio Roadmaps & Persona for Jira, story map goals, personas, milestones and notes | 8 | Beta, read-only |
| easeRequirements - Requirements Management for Jira, requirements trees, child requirements and baselines | 5 | Beta, read-only |
| Agile Poker for Jira, estimation sessions, rounds and votes | 5 and 6 | Beta, read-only |
| Power Scripts for Jira, where SIL scripts run: listeners, jobs, panels, Live Fields and workflows | 8 | Beta, read-only |
| Slack for Jira Data Center, Slack messages that mention issues and issues' own channels | 5 and 6 | Beta, read-only |
| Enterprise Mail Handler for Jira (JEMH), mail turned into issues: status, profiles and each project's mail audit | 7 | Beta, read-only |
| Automated Release Notes & Reports for Jira, release note rules, templates and the log of their runs | 8 | Beta, read-only |
| Project Configurator for Jira, the history of configuration exports and imports and their saved settings | 5 | Beta, read-only |
| Capacity Tracker, the work each person on a board has left against their time | 1 | Beta, read-only |
| QAlity Plus - Test Management for Jira, test cycles, test case folders, test steps and executions | 3 | Beta, read-only |
| IT Assets, License - Asset Management for Jira, hardware assets, software licences with their seats, and stock | 2 | Beta, read-only |
| TFS4JIRA Azure DevOps integration, the Azure DevOps and Team Foundation Server check-ins linked to issues | 13 | Beta, read-only |
| Portfolio Roadmaps, Kanban & Timeline Structure for Jira, roadmaps with their lanes, timeline issues, milestones and releases | 2 | Beta, read-only |
| Easy Agile Roadmaps for Jira, board roadmaps with their themes, markers and scheduled issues | 5 | Beta, read-only |
| Planyway (Resource Capacity Planning, Advanced Roadmaps, Time Tracking), issues' planned dates and parts, milestones and timesheet approvals | 2 | Beta, read-only |
| Exporter for Jira (Export issues to Excel & CSV), scheduled exports and the log of their runs | 5 | Beta, read-only |
| Versions Hierarchy: Cross-Project Release Tree for Jira, versions nested under versions and folders | 2 | Beta, read-only |
| Zephyr Essential, test management (formerly Zephyr Squad) | 11 | Beta |
| Jira Service Management | 11.3 | Stable; request tools beta |

Stable means the tools were run against a live instance of that app version and worked. Beta means built and
checked, but not yet run against a live instance of the app. [Supported apps](https://github.com/tekthar/atlassian-data-center-mcp/blob/main/docs/supported-apps.md) lists the
exact versions each app's tools were built from and how they were checked.

Some apps answer their configuration to Jira administrators only, whatever their own settings say: ScriptRunner's
script editor, built-in scripts and features, JMWE's workflow extensions and actions, Jira Workflow Toolbox,
Configuration Manager, Exalate's connections, errors, queue and triggers, Dynamic Forms' rules, Elements Copy & Sync,
Elements Connect's configuration, SIL Engine, Power Scripts, JEMH's status and profiles, Capacity Tracker's templates,
and Default Values' schemes and templates and Project Configurator, which answer system administrators only. Those read tools are offered only to the people the app answers, so nobody else is shown
tools that would only be refused. An administrator needs no setting for them; `PERMISSION_FILTER=off` offers them to
everyone.

### Checking which apps were found

When the MCP client starts the server, the server sends one request to each app it has tools for, and offers the tools
of the apps that answer. A 404 means the app isn't installed, and the app is left out without a word. Any other failure,
such as no answer within 5 seconds, a 401 or a 403, also leaves the app out, with a warning on the server's stderr.
Detection runs only at startup, so restart the server after installing an app (in Claude Desktop, quit and reopen it).

If `jira_searchTools` lists only Jira's own toolsets although apps are installed:

1. Run `npx -y mcp-jira-dc doctor`. It starts the server as your client does and prints the server's startup warnings,
   such as `Could not check whether ScriptRunner is installed (no answer within 5000 ms), so its tools are left out`,
   and how many tools the tool search reaches.
2. In Claude Desktop, the same warnings go to the server's log, not to the chat: `~/Library/Logs/Claude/mcp-server-<name>.log`
   on macOS and `%APPDATA%\Claude\logs\mcp-server-<name>.log` on Windows, where `<name>` is the server's name in
   Claude Desktop's configuration.
3. As a Jira administrator, ask the agent to run `jira_findAppGaps`. It lists the installed apps this server has tools
   for, with `toolsOffered: false` for any that detection left out.
4. To offer an app's tools without the check, name the app in `JIRA_APPS`, for example `JIRA_APPS=scriptrunner,jmwe`.
   If the app isn't there after all, its tools fail with the app's own error.

Jira Service Management is not detected this way: turn on its toolsets with `TOOLSETS` (see [Toolsets](#toolsets)).

**Xray** tools:

| Toolset | Tools |
|---|---|
| `xray_tests`: tests, their steps and relations, test statuses | `xray_getTests`, `xray_getTestSteps`, `xray_getTestRelations`, `xray_getTestStatuses` |
| `xray_test_executions`: a test execution's tests and runs | `xray_getTestExecutionTests`, `xray_addTestsToTestExecution` |
| `xray_test_plans`: a test plan's tests and executions | `xray_getTestPlanTests`, `xray_getTestPlanExecutions`, `xray_addTestsToTestPlan`, `xray_addTestExecutionsToTestPlan` |
| `xray_test_sets`: a test set's tests | `xray_getTestSetTests`, `xray_addTestsToTestSet` |
| `xray_test_runs`: test results | `xray_getTestRun`, `xray_searchTestRuns`, `xray_updateTestRun` |

With `jira_runCode`, one question like *"which tests failed in QA-20, and what defects did they raise?"* becomes one
script: list the execution's tests, then read the failed runs. Adding tests needs Edit Issues on the execution, plan or
set. Xray's own settings decide who may record test results. Removing tests isn't offered yet, because removing a test
from an execution deletes its results.

**ScriptRunner** tools:

| Toolset | Tools |
|---|---|
| `scriptrunner_script_editor`: the script roots and their files | `scriptrunner_listScriptFiles`, `scriptrunner_getScriptFile`, `scriptrunner_saveScriptFile` (destructive, opt-in) |
| `scriptrunner_builtin_scripts`: built-in scripts and the parameters they ask for | `scriptrunner_listBuiltInScripts`, `scriptrunner_getBuiltInScriptParams`, `scriptrunner_validateBuiltInScript`, `scriptrunner_previewBuiltInScript` and `scriptrunner_runBuiltInScript` (all three destructive, opt-in) |
| `scriptrunner_features`: listeners, scripted fields, scheduled jobs, REST endpoints, fragments, workflow functions, and the JQL functions ScriptRunner adds | `scriptrunner_getListeners`, `scriptrunner_getScriptedFields`, `scriptrunner_getScheduledJobs`, `scriptrunner_getRestEndpoints`, `scriptrunner_getFragments`, `scriptrunner_getWorkflowFunctions`, `scriptrunner_getJqlFunctions` |
| `scriptrunner_behaviours`: behaviours and where they apply | `scriptrunner_getBehaviours`, `scriptrunner_saveBehaviour`, `scriptrunner_setBehaviourEnabled`, `scriptrunner_mapBehaviour`, `scriptrunner_unmapBehaviour` (all four destructive, opt-in) |
| `scriptrunner_console`: run Groovy on the Jira server | `scriptrunner_runConsoleScript` (destructive, opt-in) |

ScriptRunner lets only Jira administrators use these, and its own permission settings can narrow that further, so
only they are offered them. Only the JQL function docs are open to every user. With `PERMISSION_FILTER=off`, anyone
else gets a 403 that says so.

Running Groovy, running a built-in script, saving a script file and changing behaviours can change anything on your
Jira, or everyone's screens, and nothing undoes them. Each of those tools is off until its own setting in [Turning on risky tools](#settings) is `true`,
appears only when `TOOLSETS` names its toolset, and is shown only to Jira administrators. The tool search and
`jira_runCode` never offer them, and your client can ask you before each run.

**draw.io** tools, in the `drawio_diagrams` toolset:

| Tool | What it's for |
|---|---|
| `drawio_listIssueDiagrams` | Lists the draw.io diagrams attached to an issue. |
| `drawio_getDiagram` | Reads one. By default it returns each of its pages as the shapes it holds and the connections between them, by label; `format: "xml"` returns draw.io's XML instead. |

Creating and editing diagrams isn't offered yet: draw.io saves need a preview image that this server can't render.

**Zephyr** tools:

| Toolset | Tools |
|---|---|
| `zephyr_test_cases`: test cases, their latest result, and the ones covering an issue | `zephyr_getTestCase`, `zephyr_searchTestCases`, `zephyr_getLatestTestResult`, `zephyr_getIssueTestCases`, `zephyr_createTestCase` |
| `zephyr_test_cycles`: test cycles, their results, and a project's environments | `zephyr_getTestCycle`, `zephyr_searchTestCycles`, `zephyr_getTestCycleResults`, `zephyr_getEnvironments`, `zephyr_createTestCycle`, `zephyr_recordTestResult`, `zephyr_recordTestResults` |
| `zephyr_test_plans`: test plans | `zephyr_getTestPlan`, `zephyr_searchTestPlans`, `zephyr_createTestPlan` |

Zephyr's own project permissions decide who may record results and create tests.

Searches take TQL, Zephyr's query language, such as `projectKey = "QA" AND folder = "/Regression"`. Zephyr's API calls a
test cycle a test run. Zephyr 12 keys cycles like `QA-C4`, older versions like `QA-R4`.

**BigPicture** tools:

| Toolset | Tools |
|---|---|
| `bigpicture_boxes`: portfolios, programs, projects and iterations | `bigpicture_getBoxHierarchy`, `bigpicture_getBox`, `bigpicture_getBoxIssues`, `bigpicture_getBoxTypesAndStatuses`, `bigpicture_addBox` |
| `bigpicture_issues`: a Jira issue's boxes and BigPicture fields | `bigpicture_getIssueBoxes`, `bigpicture_getIssueFields`, `bigpicture_getAvailableFields`, `bigpicture_updateIssueField` |
| `bigpicture_teams`: teams and their members | `bigpicture_getBoxTeams`, `bigpicture_getGlobalTeams`, `bigpicture_getTeamMembers`, `bigpicture_addTeamMember`, `bigpicture_updateTeamMember`, `bigpicture_removeTeamMember` (destructive) |
| `bigpicture_resources`: resource planning | `bigpicture_getSkills`, `bigpicture_getPersonSkills`, `bigpicture_getPersonAbsences`, `bigpicture_getHolidayPlans`, `bigpicture_getHolidayPlanPeople`, `bigpicture_getWorkloadPlans`, `bigpicture_getWorkloadPlanPeople`, `bigpicture_getCapacity` |

BigPicture's own permissions decide who may add boxes and change teams. Setting an issue's BigPicture fields is offered
only to people who can edit issues.

**Tempo Timesheets** tools:

| Toolset | Tools |
|---|---|
| `tempo_worklogs`: time logged, with total hours | `tempo_searchWorklogs`, `tempo_getWorklog`, `tempo_logTime`, `tempo_updateWorklog`, `tempo_deleteWorklog` (destructive) |
| `tempo_accounts`: accounts time is logged against | `tempo_getAccounts`, `tempo_getAccount`, `tempo_getIssueAccount` |
| `tempo_teams`: teams and their members | `tempo_getTeams`, `tempo_getTeam`, `tempo_getTeamMembers`, `tempo_getUserTeams` |
| `tempo_timesheets`: timesheet periods and approvals | `tempo_getPeriods`, `tempo_getTimesheetApproval`, `tempo_getTeamTimesheetApprovals`, `tempo_getPendingTimesheetApprovals`, `tempo_getSuggestedReviewers`, `tempo_submitTimesheet`, `tempo_reviewTimesheet` |

Tempo returns every worklog a search matches at once, so `tempo_searchWorklogs` totals them all and lists the first ones.
Logging, changing and deleting time are offered to people with Jira's matching worklog permissions; Tempo's own
permissions decide who may submit and review timesheets.

**JMWE** tools:

| Toolset | Tools |
|---|---|
| `jmwe_workflows`: JMWE's workflow extensions and shared items | `jmwe_getWorkflowExtensions`, `jmwe_getSharedItems` |
| `jmwe_actions`: event-based and scheduled actions | `jmwe_getEventBasedActions`, `jmwe_getScheduledActions`, `jmwe_getScheduledActionStatus`, `jmwe_runScheduledAction` (destructive, opt-in) |
| `jmwe_logs`: execution logs | `jmwe_getLogs`, `jmwe_getLogDetails` |

JMWE lets only Jira administrators read its workflow extensions, shared items and actions, so only they are offered
those tools, and decides itself who may read its logs. `jmwe_runScheduledAction` is off unless
`JIRA_JMWE_SCHEDULED_ACTION_RUN_ENABLED` is `true`, like ScriptRunner's tools that run code.

**Structure** tools:

| Toolset | Tools |
|---|---|
| `structure_hierarchies`: structures, their rows and their history | `structure_getStructures`, `structure_getStructure`, `structure_getStructureRows`, `structure_getStructureHistory`, `structure_getIssueStructures`, `structure_createStructure`, `structure_addFolder`, `structure_addIssues`, `structure_moveRows`, `structure_removeRows` (destructive) |

`structure_getStructureRows` reads a structure's hierarchy a page at a time, up to 500 rows, with each row's depth, item
type and values such as the issue key, summary and status. `structure_getStructureHistory` says who added, moved or
removed rows, newest first. Structure decides which structures and rows each user sees and changes. In a structure
built by generators, a change can also change issues, such as a grouping field or a link; the tools return what
Structure did.

**Timesheet Tracking** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `timesheettracking_work`: planned work and timers | `timesheettracking_getWorkPlans`, `timesheettracking_getIssueWorkPlans`, `timesheettracking_getTimers` |

Work plans are the time people plan on issues; the tools give hours and totals. The app shows each user the plans on
issues they may manage, and Jira administrators every running timer.

**Zephyr Essential** (formerly Zephyr Squad) tools:

| Toolset | Tools |
|---|---|
| `zephyressential_tests`: executions, test steps and step results, cycles and folders, coverage, recording results, and creating and filling cycles | `zephyressential_searchExecutions`, `zephyressential_getTestSteps`, `zephyressential_getStepResults`, `zephyressential_getCycles`, `zephyressential_getCycleFolders`, `zephyressential_getRequirementCoverage`, `zephyressential_recordResult`, `zephyressential_recordStepResult`, `zephyressential_createCycle`, `zephyressential_addTestsToCycle` |

`zephyressential_searchExecutions` takes ZQL, Zephyr's query language, such as
`project = "PROJ" AND fixVersion = "1.0" AND executionStatus = FAIL`. `zephyressential_recordResult` and
`zephyressential_recordStepResult` take a status by name, such as PASS or FAIL, including ones an administrator added.
Zephyr lets anyone who browses the project record results, create cycles and add tests unless its own permissions
are turned on. `zephyressential_createCycle` takes dates in this Jira's date picker format, as
`zephyressential_getCycles` shows them, such as `25/Nov/26`.

**Tempo Capacity Planner** (formerly Tempo Planner) tools:

| Toolset | Tools |
|---|---|
| `tempoplanner_plans`: plans by person, team, issue or project, capacity, approvals, and changing plans | `tempoplanner_getPlans`, `tempoplanner_getPlan`, `tempoplanner_getPlansForReview`, `tempoplanner_getCapacity`, `tempoplanner_getPlanApprovers`, `tempoplanner_requestPlanApproval`, `tempoplanner_approveOrRejectPlan`, `tempoplanner_updatePlan`, `tempoplanner_deletePlan` (destructive) |

Plans are the time Tempo allocates to people and teams on issues and projects; the tools give hours a day and in
total. Tempo Timesheets serves the same planning API, so these tools are offered with either app. Tempo decides whose
plans each user sees. `tempoplanner_getCapacity` gives the hours people or a team have, have planned and have free,
with each day; like Tempo, its totals count from today on. `tempoplanner_updatePlan` changes a plan's dates, hours a day
(a person's plan) or percent of the team (a team's plan), keeping the rest. `tempoplanner_approveOrRejectPlan` approves or
rejects a plan as you, its reviewer; approvals need plan approval turned on in Tempo.

**Git Integration for Jira** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `gitintegration_code`: an issue's commits, branches, pull requests, tags, builds and deployments, one commit's files, and the connected repositories and their branches | `gitintegration_getIssueCommits`, `gitintegration_getIssueBranches`, `gitintegration_getIssuePullRequests`, `gitintegration_getIssueTags`, `gitintegration_getIssueBuilds`, `gitintegration_getIssueDeployments`, `gitintegration_getCommit`, `gitintegration_getRepositories`, `gitintegration_getRepositoryBranches` |

The app shows each user the repositories and commits of the projects they may view. Repositories are listed without
their credentials.

**Inbox for Jira** tools:

| Toolset | Tools |
|---|---|
| `inbox_messages`: your in-app notifications, unread count, read marks and issue reminders | `inbox_getUnreadCount`, `inbox_openInbox`, `inbox_getIssueMessages`, `inbox_markRead`, `inbox_setReminder`, `inbox_getReminder`, `inbox_deleteReminder` |

Every tool acts on your own inbox. Inbox marks every message read when you open it, unless your Inbox setting keeps
them unread, so `inbox_openInbox` is a write tool and says whether it did; `inbox_getIssueMessages` reads one issue's
messages without marking them. Marking single messages sets your Inbox to keep messages unread on open, as Inbox's
own menu does. Reminders take `30m`, `2h`, `3d`, `1w` or `1M`, or a date and time. Sending messages to other people
is left out.

**Assets** tools (Jira Service Management's CMDB, formerly Insight), all read-only for now:

| Toolset | Tools |
|---|---|
| `assets_schemas`: object schemas, their object types, and each type's attributes | `assets_getSchemas`, `assets_getObjectTypes`, `assets_getObjectTypeAttributes` |
| `assets_objects`: AQL search for objects such as servers, laptops and services, one object with what it references and what references it, its linked Jira issues and history, and creating and updating objects | `assets_searchObjects`, `assets_getObject`, `assets_getObjectTickets`, `assets_getObjectHistory`, `assets_createObject`, `assets_updateObject` |

Assets shows each user only the object schemas its roles let them into. People are named by display name, not email
address. Reading an object with `assets_getObject` doesn't add it to your recently viewed objects, as opening it in
Assets does.

**Refined for Jira Service Management** tools, all read-only:

| Toolset | Tools |
|---|---|
| `refined_portal`: portal sites, categories, the service desks, projects and links in them, and where a request type or service desk appears | `refined_getSites`, `refined_getCategories`, `refined_getSiteStructure`, `refined_findInPortal` |

Refined shows each person the sites, categories and request types they may view, and the tools see the same.
`refined_findInPortal` answers "where do I ask for a new laptop?": it finds the request types with Refined's portal
search and names the sites and categories that show their service desk.

**Time to SLA** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `tts_issue_slas`: whether an issue's SLAs are running, paused, met, breached or about to breach, the SLAs of the issues a JQL search finds counted by state, and one SLA's history on an issue | `tts_getIssueSlas`, `tts_findIssueSlas`, `tts_getIssueSlaHistory` |
| `tts_configuration`: SLA definitions (goals, the statuses that start, pause and stop the clock, projects, JQL and calendar) and business calendars with working hours and holidays | `tts_getSlaDefinitions`, `tts_getCalendars` |

Times are working time in hours and minutes, as the SLA's calendar counts it, so a goal of `1d` on an 8-hour calendar
is 8 hours. Time to SLA has its own permissions: SLA definitions need View SLA, calendars View calendar, and an SLA's
history the SLA history tab, which a Jira administrator grants in Time to SLA's permission settings.

**Advanced Roadmaps** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `roadmaps_teams`: which team owns an issue, team members with their weekly hours and availability, and a person's absences and teams | `roadmaps_getTeams`, `roadmaps_getTeam`, `roadmaps_getPerson` |
| `roadmaps_plans`: what is in a plan (its projects, boards and filters, the releases it leaves out, and its working and non-working days) and the issue hierarchy above epics | `roadmaps_getPlans`, `roadmaps_getPlan`, `roadmaps_getHierarchy` |

Advanced Roadmaps (Plans) ships with Jira Software Data Center. Reading teams needs its shared team management global
permission; reading plans needs its viewer, user or administrator permission and access to the plan. An issue's Team
field holds a team id that `roadmaps_getTeam` reads. Plans name how many teams they have but not which, because Advanced
Roadmaps' API gives the plan's links to teams rather than the teams.

**STAGIL Tables and Checklists** tools:

| Toolset | Tools |
|---|---|
| `stagil_tables`: an issue's table and checklist fields, their columns and select options, rows, sums and change history; adding, changing, ticking, copying and deleting rows | `stagil_getIssueTables`, `stagil_getTableRows`, `stagil_getTableHistory`, `stagil_addTableRow`, `stagil_updateTableRow`, `stagil_checkTableRow`, `stagil_copyTableRows`, `stagil_deleteTableRow` |

`stagil_deleteTableRow` is destructive, so the tool search never offers it; turn on `stagil_tables` with `TOOLSETS` to use it.

**Rich Filters for Jira Dashboards** tools, all read-only:

| Toolset | Tools |
|---|---|
| `richfilters_dashboards`: rich filters with their saved filter, static, dynamic and smart filters and views, the dashboards that use them, and JQL checks | `richfilters_searchRichFilters`, `richfilters_getRichFilter`, `richfilters_getRichFilterDashboards`, `richfilters_validateJqlClause` |

To explain a number on a Rich Filters dashboard, read its rich filter: the base saved filter's JQL plus the JQL of the
static filter or smart filter clause the gadget shows, then run that JQL with `jira_searchIssues`. Rich Filters shows
each rich filter only to the people it is shared with. Reading one doesn't mark it as used.

**Gantt Charts for Structure** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `gantt_schedules`: Gantt charts, each row's scheduled start, finish, duration, progress, slack and critical path, scheduling errors, baselines and how the schedule moved against one, and resource leveling runs | `gantt_getCharts`, `gantt_getSchedule`, `gantt_getBaselines`, `gantt_compareToBaseline`, `gantt_getLevelingStatus` |

Each structure has at most one Gantt chart, and Gantt shows it only to people who may view the structure. Times are
ISO dates; durations and slack are working hours, as the chart's calendar counts them. `gantt_compareToBaseline` gives
how many calendar days each row's start and finish moved, later as positive.

**Email This Issue** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `jeti_emails`: the emails sent from and received on an issue, with their subjects, recipients and text, how many there are, and the templates and sender addresses that apply to the issue | `jeti_getIssueEmails`, `jeti_countIssueEmails`, `jeti_getEmailTemplates`, `jeti_getFromAddresses` |

Reading an issue's emails needs Email This Issue's permission to send email from the issue and to see its email audit
log; counting them needs the audit log permission. An HTML email's text comes back as plain text, cut to 1,000
characters unless you ask for more. Sending email is left out, since it reaches people outside Jira.

**WBS Gantt-Chart for Jira** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `wbsgantt_schedules`: a project's, saved filter's or WBS Gantt board's work breakdown structure with each task's start, end, baseline, progress, alert and predecessors, one issue's dependencies, the working calendar, and the Jira link types the chart builds its hierarchy and dependencies from | `wbsgantt_getSchedule`, `wbsgantt_getDependencies`, `wbsgantt_getCalendar`, `wbsgantt_getLinkSettings` |

Name a chart by `projectKey`, `filterId`, `boardId` (the number after `BOARD_` in a WBS Gantt board's address) or
`myIssues: true`. The chart shows the issues its search finds for you. Dependencies are given as finish-to-start,
start-to-start, finish-to-finish or start-to-finish, with WBS Gantt's lag.

**BigTemplate** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `bigtemplate_templates`: the Word, Excel, MS Project and CSV templates BigPicture exports its modules and issues with, for every project and program, one Jira project or one program box, and which projects and modules use them | `bigtemplate_getTemplates`, `bigtemplate_getTemplate`, `bigtemplate_getConfiguration` |

BigTemplate's templates are documents BigPicture fills when it exports a module (Gantt, Board, Risks, Overview and so
on) or an issue; they don't create boxes or issues. Name a scope as `global` (needs a Jira administrator), `project`
with `projectKey`, or `program` with a `boxId` from `bigpicture_getBoxHierarchy`. Like BigPicture, BigTemplate wants its
own token beside your personal access token; the server gets it from BigTemplate itself.

**BigGantt** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `biggantt_schedules`: the box hierarchy, one box, the issues a box plans with their start and end dates, the issues scheduled in a date range, and an issue's Gantt fields | `biggantt_getBoxHierarchy`, `biggantt_getBox`, `biggantt_getBoxSchedule`, `biggantt_getIssuesScheduledBetween`, `biggantt_getIssueFields`, `biggantt_getAvailableFields` |

BigGantt is BigPicture's Gantt module sold on its own, and serves BigPicture's public API from BigPicture's own code,
so these tools read it the way the BigPicture tools read BigPicture, with BigGantt's own token. Schedules come with
Start Date and End Date; name fields such as `Overdue (End Date)` or `Baseline End Date Discrepancy` for more, as
`biggantt_getAvailableFields` lists them.

**Extension for Jira Service Management** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `jsdext_portal`: who sees each customer portal and request type, the fields shown only to some groups, the dynamic form rules that show fields when an option is chosen, and the SLAs customers see | `jsdext_getRequestTypeVisibility`, `jsdext_getPortalVisibility`, `jsdext_getFieldVisibility`, `jsdext_getDynamicForms`, `jsdext_getSlaVisibility` |

These read the portal settings Extension for JSM keeps in its own tables, to answer why a customer can't find a
request type or a field. Every tool takes the service desk's Jira project key. Any licensed Jira user may read the
settings; Extension for JSM checks no permission of its own on these routes.

**Jira Workflow Toolbox** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `jwt_automation`: the audit log of its post-functions, conditions and validators, its automation rules, and the web service connections and remote actions they call | `jwt_searchAuditLog`, `jwt_getAutomationRules`, `jwt_getAutomationRule`, `jwt_getConnections`, `jwt_getRemoteActions` |

`jwt_searchAuditLog` answers why a Jira Workflow Toolbox post-function, condition or validator failed or did something
on an issue, with the expressions it ran when asked. Jira Workflow Toolbox answers all five to Jira administrators only,
so only they are offered them. Connections are listed without their tokens or header values, and remote actions without
their request bodies.

**Smart Checklists for Jira** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `smartchecklist_checklists`: an issue's checklists with each item's status, assignees and mandatory flag, their change history, the items assigned to someone across issues, item statuses, and checklist templates | `smartchecklist_getChecklists`, `smartchecklist_getHistory`, `smartchecklist_getAssignedItems`, `smartchecklist_getStatuses`, `smartchecklist_getTemplates` |

`smartchecklist_getChecklists` gives every checklist of an issue, one per tab, with how many items are done and how
many mandatory ones are still open. Like opening the issue in Jira, it gives an issue with no checklist an empty one.
Smart Checklists checks Jira's permissions itself; the history tool also checks the issue in Jira first, because the
app's history route doesn't.

**Issue Templates for Jira** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `issuetemplates_templates`: the issue templates by category, project or issue type, the templates offered when creating an issue of a type in a project, default templates, and template categories | `issuetemplates_getTemplates`, `issuetemplates_getAvailableTemplates`, `issuetemplates_getDefaultTemplates`, `issuetemplates_getCategories` |

Each template is a Jira issue the app marks as one, so read its fields with `jira_getIssue`. `issuetemplates_getAvailableTemplates`
answers what the create dialog's template picker offers for a project and issue type, or on an existing issue.

**Configuration Manager for Jira** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `cmj_configuration`: configuration snapshots, the audit log of snapshot creations and deployments with what each one changed, and a deployment's status | `cmj_getSnapshots`, `cmj_getAuditLog`, `cmj_getAuditLogEntry`, `cmj_getDeploymentStatus` |

Configuration Manager answers Jira administrators only, so for anyone else detection leaves its tools out. Start
with `cmj_getAuditLog` to see what was deployed, when and by whom, then read an entry's details with `cmj_getAuditLogEntry`.

**Exalate** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `exalate_sync`: sync connections and their health, sync errors, the outgoing and incoming sync queue, triggers, and an issue's sync status with its twin on the other side | `exalate_getConnections`, `exalate_getErrors`, `exalate_getError`, `exalate_getSyncQueue`, `exalate_getIssueSyncStatus`, `exalate_getTriggers` |

Anyone who may browse an issue can check its sync status with `exalate_getIssueSyncStatus`. Exalate answers the others
to Jira administrators only, so only they are offered them. To find out why a change didn't arrive on the other side,
start with `exalate_getErrors` for the issue, then `exalate_getSyncQueue`.

**Planning Poker** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `planningpoker_estimation`: estimation games, the issues each still has to estimate, the current round, finished rounds with every player's vote and the accepted estimate, and how an issue was estimated | `planningpoker_getGames`, `planningpoker_getGame`, `planningpoker_getRounds`, `planningpoker_findIssueEstimates` |

The tools read only the games Planning Poker shows you, as its own game list does: it leaves out private games and
games restricted to groups you aren't in. Votes in a round still being played stay hidden until the game shows the
cards. To find how an issue was estimated, start with `planningpoker_findIssueEstimates`.

**AIO Tests** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `aiotests_testing`: test cases with their steps, test cycles with run status totals, the runs in a cycle, and which cases cover a Jira issue with their latest results | `aiotests_getTestCases`, `aiotests_getTestCase`, `aiotests_getTestCycles`, `aiotests_getTestCycle`, `aiotests_getCycleRuns`, `aiotests_getRequirementCoverage` |

Every tool takes the Jira project, by key or id, and reads only projects that have AIO Tests turned on and that you
may browse. Cases and cycles are named by key (such as `PROJ-TC-12` and `PROJ-CY-4`) or id. People come back as Jira
user keys, and requirements and defects as Jira issue ids. To see which tests cover a story, start with
`aiotests_getRequirementCoverage`.

**Easy Agile TeamRhythm** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `teamrhythm_retros`: a board's retrospectives with their cards, votes, comments, groups and mood, the action items they raised, the retro templates the board can use, and how its story map is set up | `teamrhythm_getRetros`, `teamrhythm_getRetro`, `teamrhythm_getActionItems`, `teamrhythm_getRetroTemplates`, `teamrhythm_getStoryMap` |

Every tool takes the Jira Software board by its id, from `jira_getAgileBoards`, and reads only boards you may view.
People come back as Jira user keys. Who wrote an anonymous card or comment, and who voted or reacted, are left out.
To follow up on a team's retros, start with `teamrhythm_getActionItems`.

**The Scheduler** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `thescheduler_schedules`: recurring scheduled issues with their schedules, calendars and the fields they set, when they will next run, and the issues they created or failed to create | `thescheduler_getProjects`, `thescheduler_getScheduledIssues`, `thescheduler_getScheduledIssue`, `thescheduler_getUpcomingRuns`, `thescheduler_getRunHistory` |

The tools take the Jira project by key and read only projects that have The Scheduler switched on, where you have
access to it and may browse the project. Every project's scheduled issues and run history at once need a Jira
administrator. People come back as usernames with their display names. To find out why a recurring issue wasn't
created, start with `thescheduler_getRunHistory` and `failedOnly`.

**DevSamurai Resource Planning** tools (Project Management, Resource Planning & Gantt Chart for Jira), all read-only
for now:

| Toolset | Tools |
|---|---|
| `resourceplanning_planning`: teams, the work planned for people and issues day by day, an issue's planning history and task notes, time off, holiday calendars and capacity profiles | `resourceplanning_getTeams`, `resourceplanning_getPlannedWork`, `resourceplanning_getIssuePlan`, `resourceplanning_getTaskNotes`, `resourceplanning_getTimeOff`, `resourceplanning_getHolidayCalendars`, `resourceplanning_getCapacityProfiles` |

Projects and issues go by key and people by Jira username. Planned work is read only in projects you may browse, an
issue's plan needs permission to browse the issue, and a task's notes permission to schedule, assign or edit its issue.
Teams, time off, holiday calendars and capacity profiles are the app's own and any Jira user can read them, as in the
app. The notes people add to their time off are left out. To see who is planned on what next week, start with `resourceplanning_getPlannedWork` and the people or projects.

**Backbone Work Sync** tools, all read-only for now:

| Toolset | Tools |
|---|---|
| `backbone_sync`: synchronizations between Jira projects, their status, sync errors and configuration conflicts, and which issue each synced issue is paired with | `backbone_getSynchronizations`, `backbone_getSynchronization`, `backbone_getConflicts`, `backbone_getIssueSync`, `backbone_getSyncedIssues` |

Backbone answers Jira administrators, and administrators of a synchronized project when its settings let their group
use it; project administrators list synchronizations by naming their project. An issue's twin is read only for an
issue you may browse, and a synchronization's issue pairs leave out those whose issue you may not browse. The
connection's sync user, proxy and message queues, and the people its notifications go to, are left out. To find the
issue on the other side, start with `backbone_getIssueSync`.

**Calendar for Jira** tools (Doitbetter), all read-only for now:

| Toolset | Tools |
|---|---|
| `calendarforjira_calendars`: the calendars you may see, and the issues, events, sprints and versions on them in a date range or for one issue | `calendarforjira_getCalendars`, `calendarforjira_getCalendar`, `calendarforjira_getEvents`, `calendarforjira_getIssueEvents` |

Calendar for Jira needs the Calendar Users global permission, and a calendar answers only the people it is shared
with and Jira administrators. Issues, sprints and versions come from Jira as you, so only those you may see appear; an
issue linked to an event that you may not browse is counted as hidden. An imported event's attendees, the colours and
each calendar's export link are left out. Events are read up to 366 days at a time. To see what's on next month, start
with `calendarforjira_getCalendars`, then `calendarforjira_getEvents`.

**OKR in Jira** tools (Oboard), all read-only for now:

| Toolset | Tools |
|---|---|
| `oboard_okrs`: your OKR workspaces and their intervals, and the objectives and key results in them with progress, status, owners, check-ins and comments | `oboard_getWorkspaces`, `oboard_getIntervals`, `oboard_searchElements`, `oboard_getElement`, `oboard_getCheckins`, `oboard_getComments` |

The tools need the app's OBoard access global permission, the one that shows its menu item: each call first asks
Jira whether you have it, and reads nothing from the app without it. OKR in Jira then shows what your workspace roles
let you read: a private objective only to the people it is shared with, and an objective or key result linked to a
Jira issue only when you may browse the issue. People's email addresses and avatars, colours and custom field values
are left out. The app signs you in to its own accounts on every call, which the first time adds you to its public
workspaces, as opening its pages does. To report on this quarter's goals, start
with `oboard_getWorkspaces`, then `oboard_getIntervals` and `oboard_searchElements`.

**Elements Connect** tools (Elements), all read-only for now:

| Toolset | Tools |
|---|---|
| `elementsconnect_fields`: the fields connected to external data sources, their values on an issue and the options they offer, and, for administrators, each field's data source, query, templates and dependencies | `elementsconnect_getConnectedFields`, `elementsconnect_getFieldValue`, `elementsconnect_searchFieldOptions`, `elementsconnect_getFieldConfigurations`, `elementsconnect_getFieldConfiguration`, `elementsconnect_getDataSources` |

Jira's issue tools give a connected field's stored keys; `elementsconnect_getFieldValue` runs the field's query and
gives what people see, as plain text, to those who may browse the issue. `elementsconnect_searchFieldOptions` lists the
values the field offers, with the key to set through the issue tools, to those who may edit the issue or browse the
project an issue is being created in; it only reads. The configuration and data source tools answer Jira administrators
only, and only they are offered them. A data source's password, headers, certificate and OAuth tokens are never read,
and a password in a URL or a secret query parameter, such as `token` or `api_key`, is masked. To find why a connected
field is empty, start with `elementsconnect_getConnectedFields`, then `elementsconnect_getFieldConfigurations`.

**Default Values for 'Create Issue' screen** tools (Big Fig Tree), all read-only for now:

| Toolset | Tools |
|---|---|
| `defaultvalues_templates`: what the create screen fills in for a project and issue type, and, for system administrators, the schemes and templates behind it | `defaultvalues_getCreateDefaults`, `defaultvalues_getSchemes`, `defaultvalues_getTemplates` |

`defaultvalues_getCreateDefaults` gives what the create screen fills in for a project and issue type, with dates worked
out, to those who may create issues in the project: Default Values doesn't check the project itself, so the tool asks
Jira first. The assignee comes without an email address. `defaultvalues_getSchemes` and `defaultvalues_getTemplates`,
offered to Jira system administrators only, read the app's configuration export, which answers no one else: which
template each project's scheme gives each issue type, and each template's values as stored. To find why a new issue's
field was pre-filled, start with `defaultvalues_getCreateDefaults`.

**Dynamic Forms for Jira** tools (Deviniti), all read-only for now:

| Toolset | Tools |
|---|---|
| `dynamicforms_rules`: Dynamic Forms for Jira: its fields, and, for administrators, the rules that show, hide and require fields and tabs when an option is picked | `dynamicforms_getFields`, `dynamicforms_getVisibilityRules`, `dynamicforms_getTabRules`, `dynamicforms_getRuleGraph`, `dynamicforms_getRuleProblems` |

`dynamicforms_getFields` lists the app's fields from Jira's own field list, which anyone may read. The other tools,
offered to Jira administrators only, read the rules shown on the app's administration pages: the app's API doesn't check
who asks, so each tool asks Jira first, and reads nothing for anyone else. For a select field, which fields each option
shows and makes required, with their tooltips and messages; for a Tabs Visibility Control, which tabs each option shows;
how the rules chain; and the rules the app's own check finds broken. They read up to ten of a field's contexts at a
time. To find why a field appeared or became required, start with `dynamicforms_getFields`, then
`dynamicforms_getVisibilityRules`.

**Elements Copy & Sync** tools (Elements), all read-only for now:

| Toolset | Tools |
|---|---|
| `elementscopysync_configuration`: Elements Copy & Sync, for administrators: the operations that copy issues to other projects, Jira instances or Confluence pages, the synchronisations that keep linked issues alike, their field mappings, and the data panels | `elementscopysync_getOperations`, `elementscopysync_getOperation`, `elementscopysync_getSynchronisations`, `elementscopysync_getFieldMappings`, `elementscopysync_getDataPanels` |

The tools read the configuration shown on the app's administration pages, which are for Jira administrators, so only
they are offered them: each tool asks Jira first whether you are one, and reads nothing for anyone else. They read the
operations offered on issues, with what each creates, where, how it is linked, and where and to whom it is offered; one
operation in full, with what it copies and its field or page mapping; the synchronisations, with the link types they
follow, their JQL, and what they copy; the field and page mappings; and the data panels. Jira's ids are named from
Jira's own lists; another Jira's or Confluence's ids, reached through an application link, stay as they are. They never
run an operation or a synchronisation. To find why an issue was copied or a field changed on a linked issue, start with
`elementscopysync_getOperations` or `elementscopysync_getSynchronisations`.

**Risk Register** tools (ProjectBalm), all read-only for now:

| Toolset | Tools |
|---|---|
| `riskregister_risks`: Risk Register: the risk models (probability and impact scales, levels of risk and the matrix) and the risks in a project or issue, with their inherent and residual level of risk | `riskregister_getRiskModels`, `riskregister_getRiskModel`, `riskregister_getRisk`, `riskregister_findRisks` |

A risk is an issue whose Risk Register Impact and Probability fields are set. `riskregister_findRisks` lists a
project's risks and `riskregister_getRisk` reads one, with its inherent and residual probability, impact and level of
risk, worked out from the project's risk model as the app does, and its treatment and plans. Risks are read through
Jira's own issue and search APIs, so only issues you may browse. `riskregister_getRiskModels` and
`riskregister_getRiskModel` read the models: their scales, levels of risk and matrix. A model is shown only when it is
the default, applies to a project you may browse, or you are a Jira administrator, and only the projects you may browse
are named.

**Timetracker** tools (STAGIL by catworkx), all read-only for now:

| Toolset | Tools |
|---|---|
| `timetracker_worklogs`: Timetracker: the work logged in a date range, by person, group, project or issue, with the attributes the app adds to each worklog, and the attributes people may pick | `timetracker_findWorklogs`, `timetracker_getWorklog`, `timetracker_getWorklogAttributes` |

`timetracker_findWorklogs` finds the work logged between two days with Timetracker's reports, by person, group, project
or issue, with the attributes (such as Billable) people picked for each worklog; `timetracker_getWorklog` reads one
worklog by id, and `timetracker_getWorklogAttributes` lists the attributes. The reports are open to the groups the app's
settings name, and show other people's work only when those settings let you see it. A worklog is returned only once
Jira shows it to you, so one limited to a group or role you're not in is left out, and its author, start, time spent
and comment are Jira's. Costs and cost rates are left out.

**Reports and Timesheets** tools (Appfire), all read-only for now:

| Toolset | Tools |
|---|---|
| `reportstimesheets_reports`: Reports and Timesheets: your saved reports and those shared with you, your teams, and the timesheets waiting for your approval | `reportstimesheets_listReports`, `reportstimesheets_listTeams`, `reportstimesheets_listTimesheetApprovals` |

`reportstimesheets_listReports` lists the reports you saved and those shared with you, with their category, owner,
pages, and whether they are published or emailed on a schedule; `reportstimesheets_listTeams` lists your teams and
those shared with you, with their members; and `reportstimesheets_listTimesheetApprovals` lists the timesheets the
people you approve for submitted, waiting for your approval or already decided. The tools answer only Jira
administrators and the groups the app's settings open it to, as its menu does. People are named by username and
display name, without email; a report's published link and access code, and a timesheet's time data, are left out.

**Capture for Jira** tools (Atlassian), all read-only for now:

| Toolset | Tools |
|---|---|
| `capture_sessions`: Capture for Jira: exploratory test sessions, with their status, assignee, notes, participants and the issues raised in them | `capture_findSessions`, `capture_getSession` |

`capture_findSessions` finds test sessions a page at a time by project, assignee, status or name, with the app's own
search, which keeps to the projects you may browse; `capture_getSession` reads one session by id, with its additional
information, time spent, the issues it tests and those raised in it, its participants and its notes as text, a page at
a time. A session is shown only once Jira finds its project for you, as the app's own search does.
Raised issues are those Jira's search finds for you. People are named by username and display name, without avatars.

**Event Calendar for Jira** tools (Aldeva Digital), all read-only for now:

| Toolset | Tools |
|---|---|
| `eventcalendar_events`: Event Calendar for Jira: team and personal calendars, and their events with their type, dates, owner and participants | `eventcalendar_listCalendars`, `eventcalendar_findEvents`, `eventcalendar_getEvent` |

`eventcalendar_listCalendars` lists the calendars the app shows you: your personal calendar, the team calendars you
restricted to yourself and the open ones, with who may see each. `eventcalendar_findEvents` finds their events between
two days (from today for a month by default), by calendar, type such as Out of office or Vacations, or title, a page at
a time in order of start, with the events you're invited to; `eventcalendar_getEvent` reads one by uuid. The app's
actions that read events check nothing, so the tools keep to the calendars it lists for you, and show an event from
another calendar only when you're among its participants. People are named by display name only: participants from
outside Jira are counted without their email addresses, and avatars and reminders are left out.

**QMetry Test Management for Jira** tools (QMetry), all read-only for now:

| Toolset | Tools |
|---|---|
| `qmetry_tests`: QMetry Test Management: the projects it is on for, test cases with their steps, and test cycles with their test cases' results | `qmetry_listProjects`, `qmetry_findTestCases`, `qmetry_getTestCase`, `qmetry_findTestCycles`, `qmetry_getTestCycle` |

`qmetry_listProjects` lists the projects QMetry is switched on for. `qmetry_findTestCases` and `qmetry_findTestCycles`
search one project's test cases or test cycles, optionally by text, a page at a time. `qmetry_getTestCase` reads a test
case by key or id, at its latest version or the one you name, with its steps, test data and expected results as text,
including those of shared test cases it links. `qmetry_getTestCycle` reads a test cycle with its test cases and their
latest result, who ran them, environment, build and comment. QMetry checks its own permissions only in projects where
they're switched on, so the tools show a project, and anything in it, only when Jira gives you Browse projects there. A
cycle's test cases and a shared test case's steps can come from other projects; those from projects you may not browse
are left out and only counted. People are named by display name only; custom fields and attachment file names are left
out. The tools call the API QMetry's own pages use, which takes your Jira sign-in; QMetry's documented Open API also
needs an API key QMetry issues, which the tools don't use.

**Easy Templates for Jira** tools (AppLiger), all read-only for now:

| Toolset | Tools |
|---|---|
| `easytemplates_templates`: Easy Templates: issue templates, the issues each creates with their field values, and the variables it asks for | `easytemplates_listTemplates`, `easytemplates_getTemplate` |

`easytemplates_listTemplates` lists the templates, optionally those offered in one project or by name, with the
projects they're offered in, the issue types they're the default for and their variables. `easytemplates_getTemplate`
reads one with the variables it asks for and the tree of issues it creates, a page at a time, each with its summary,
issue type, project and the values it fills in, named as Jira names the fields. Easy Templates shows every template to
anyone signed in, so the tools show one only when it is open to all projects or kept to a project Jira lets you browse.
An issue created in a project you may not browse is left out and counted, as are fields that point at other issues or
projects. People are named by display name only.

**SIL Engine** tools (Appfire), all read-only for now:

| Toolset | Tools |
|---|---|
| `silengine_scripts`: SIL Engine (Power Scripts): the SIL Manager's script files, the SIL documentation of each routine, and custom field aliases with where scripts use them | `silengine_listScriptFiles`, `silengine_getScriptFile`, `silengine_searchHelp`, `silengine_getHelpArticle`, `silengine_getFieldAliases`, `silengine_findFieldUsage` |

`silengine_listScriptFiles` lists the SIL Manager's trees, such as `kepler.home`, and the directories and files in one,
a page at a time, each by its path on the Jira server, and `silengine_getScriptFile` reads a file's text as stored.
`silengine_searchHelp` looks up the SIL documentation by one word, such as a routine's name, and
`silengine_getHelpArticle` reads an article with a routine's syntax, parameters, return type and example.
`silengine_getFieldAliases` lists the aliases scripts can name custom fields by, and `silengine_findFieldUsage` finds
where scripts use a field, by file and line or by integration point. SIL Engine answers only Jira administrators and
checks that itself, so only they are offered the tools, and its own SIL security settings can keep a file even from
them. The tools send a path only when it is in the tree it names, checked against the tree's top directories, so a path
elsewhere on the Jira server is refused. Nothing is run, checked or saved.

**Requirements & Test Management for Jira** tools (Deviniti), all read-only for now:

| Toolset | Tools |
|---|---|
| `rtm_tests`: Requirements & Test Management for Jira: the folder trees of a project, requirements with the test cases covering them, test cases with their steps, test plans, and test executions with their results | `rtm_getTree`, `rtm_getRequirement`, `rtm_getTestCase`, `rtm_getTestPlan`, `rtm_getTestExecution`, `rtm_getTestCaseExecution` |

`rtm_getTree` reads one of a project's trees, of requirements, test cases, test plans, test executions or defects, with
its folders, a page at a time, and gives each item's test key, which the other tools take; it is usually the issue's
key. `rtm_getRequirement` reads a requirement with the test cases that cover it, and `rtm_getTestCase` a test case with
its steps and the requirements it covers. `rtm_getTestPlan` reads a test plan with its test cases and the test
executions made from it, and `rtm_getTestExecution` a test execution with its test case executions, a page at a time.
`rtm_getTestCaseExecution` reads one with each step's status, actual result and defects. The app lets Jira check the
item read, but not the issues it links to it, a test case execution's test case and test execution, or a project's
tree, so the tools ask for a tree only in a project Jira lets you browse, show a test case execution only when Jira
shows you both its test case and its test execution, and show each linked issue only when Jira's search finds it for
you, counting the others. Step groups shared from another test case are left out and counted, since the app doesn't
say which test case they come from. People are named by display name only.

**Canned Responses Pro Templates for Jira** tools (Appfire), all read-only for now:

| Toolset | Tools |
|---|---|
| `cannedresponses_templates`: Canned Responses Pro Templates for Jira: the reply templates offered to you, your own, the global ones and a project's, and their text | `cannedresponses_listTemplates`, `cannedresponses_getTemplate` |

`cannedresponses_listTemplates` lists the reply templates the app's comment editor offers you: your own personal
templates, and with a project, the global templates and the project's own, by name, a page at a time. Each is named by
its scope and id, such as `USER:4`, `GENERAL:7` or `PROJECT:SUP:12`, which `cannedresponses_getTemplate` takes to read
its text, unfilled, with the macros the app fills in when it is used, such as `$reporterName$`, as written. A project
is asked about only once Jira says you may browse it, and only templates the list gives you are read, so a global
template is read in a project and a project's template in its own project. Templates of other scopes in the app's
answer are counted, not named, and no template's owner is given.

**ESU - Progress Bars, Budget & Hierarchy Sum-Up** tools (APTIS), all read-only for now:

| Toolset | Tools |
|---|---|
| `esu_sumups`: ESU - Progress Bars, Budget & Hierarchy Sum-Up: the time, estimates, story points, progress and budgets summed up an issue's hierarchy, and the issues in it | `esu_getSumUp`, `esu_listHierarchy` |

`esu_getSumUp` reads what the app sums up an issue's hierarchy, such as an epic's, for each field its panel shows for
the issue's type: time spent and estimated, number fields such as story points split into resolved and unresolved
issues, budgets, issues counted by status category or fix version, progress bars, and counts of attachments, comments
and links. `esu_listHierarchy` lists the issues below the issue that those sums cover, at every level and in rank order,
with each one's parents, a page at a time. The app doesn't check that you may see the issue you name, so the tools ask
Jira first and ask the app only about an issue Jira shows you. The app finds the issues below it with Jira's search, as
you, and the tools also name an issue of the hierarchy only when Jira's search finds it for you, counting the others.

**Agile User Story Map, Portfolio Roadmaps & Persona for Jira** tools (DevSamurai), all read-only for now:

| Toolset | Tools |
|---|---|
| `storymap_maps`: Agile User Story Map, Portfolio Roadmaps & Persona for Jira: a project's story map goals and the issues on them, its personas, milestones and notes | `storymap_listGoals`, `storymap_listGoalIssues`, `storymap_listPersonas`, `storymap_listMilestones`, `storymap_listNotes` |

`storymap_listGoals` lists the goals on a project's story map in the map's order, with each one's description as plain
text, status, labels, dates, lead and related members by display name, the ids of its personas and its linked issue.
`storymap_listGoalIssues` lists the epics and stories placed on a goal, found with Jira's search as you.
`storymap_listPersonas` reads the project's personas and the shared ones, with their properties and the text of their
text, paragraph and tag modules; `storymap_listMilestones` and `storymap_listNotes` read the map's milestones and the
notes left on it, with their authors by display name. The app lists goals and personas without checking that you may
browse the project, so every tool asks Jira first and asks the app only about a project you may browse; a goal's
issues are listed only once Jira says you may browse its project, and a linked issue is named only when Jira's search
finds it for you. Listing goals can save new ranks for goals that share one, and listing personas can move a persona
tied to a portfolio board off the project, as the app's own story map does when it opens.

**easeRequirements - Requirements Management for Jira** tools (ease solutions), all read-only for now:

| Toolset | Tools |
|---|---|
| `easereq_requirements`: easeRequirements - Requirements Management for Jira (R4J): the projects it is on for, a project's requirements tree of folders and issues, child requirements, where an issue sits in the trees, and baselines | `easereq_listProjects`, `easereq_getTree`, `easereq_listChildRequirements`, `easereq_getRequirementPaths`, `easereq_listBaselines`, `easereq_getBaseline` |

`easereq_listProjects` lists the projects the app is on for that you may browse. `easereq_getTree` reads a project's
requirements tree, or one folder's part of it, depth first a page at a time: its folders with their descriptions as
plain text, and the issues filed in them, which may be in other projects, each with the path of folders above it.
`easereq_listChildRequirements` lists the child requirements below an issue at every level, and
`easereq_getRequirementPaths` finds where an issue is filed in the trees of the projects you may browse.
`easereq_listBaselines` lists a project's baselines with who took each by display name, and `easereq_getBaseline`
reads the issues a baseline froze with the values their fields had then. Every tool asks Jira first that you may
browse the project, and names an issue only when Jira's search finds it for you; the others are counted. A baseline's
fields that can name people, such as the reporter, the assignee and custom fields, are left out and listed by name.

**Agile Poker for Jira** tools (Appfire), all read-only for now:

| Toolset | Tools |
|---|---|
| `agilepoker_sessions`: Agile Poker for Jira: a board's estimation sessions (interactive, scoped and asynchronous), a session's participants and reference issues, its rounds with the votes cast once each round has ended, and a board's deck and estimation settings | `agilepoker_listSessions`, `agilepoker_getSession`, `agilepoker_getRounds`, `agilepoker_getBoardSettings` |

`agilepoker_listSessions` lists a board's estimation sessions with their kind, state and scrum masters, and
`agilepoker_getSession` reads one with its participants by display name and its reference issues.
`agilepoker_getRounds` reads a session's most recent rounds: for each issue, how many voted and whether its estimate
was saved, and once the round has ended, each vote and comment by display name. `agilepoker_getBoardSettings` reads a
board's deck and the fields estimates go to. The tools read only the sessions Agile Poker shows you, which are the
public ones and the private and asynchronous ones you run or take part in, and only on a board Jira shows you; an
issue is named only when Jira's search finds it for you, and the others are counted. Relative and bucket sizing keep
nothing of their own, as they save estimates straight to the issues.

**Power Scripts for Jira** tools (Appfire), all read-only for now:

| Toolset | Tools |
|---|---|
| `powerscripts_config`: Power Scripts for Jira: where SIL scripts run, in listeners, scheduled jobs, issue panels, Live Fields, startup and shutdown, and workflow conditions, validators and post functions | `powerscripts_getOverview`, `powerscripts_listListeners`, `powerscripts_listScheduledJobs`, `powerscripts_listIssuePanels`, `powerscripts_listLiveFields`, `powerscripts_getWorkflowScripts` |

`powerscripts_getOverview` sums up how many listeners, scheduled jobs, issue panels and Live Fields Power Scripts has,
and the scripts it runs when Jira starts and stops. `powerscripts_listListeners` lists the scripts it runs on Jira
events, with the events, projects and issue types each keeps to; `powerscripts_listScheduledJobs` the scripts it runs
on a schedule, with when each runs next, and one job's cron expression or interval; `powerscripts_listIssuePanels` the
panels scripts fill in on the issue view; and `powerscripts_listLiveFields` the scripts that change fields on issue
screens. `powerscripts_getWorkflowScripts` reads the workflow a project uses for an issue type, as Power Scripts'
Workflow Viewer shows it: each transition's conditions, validators and post functions, with the script each SIL one
runs. Scripts are named by their path on the Jira server, which `silengine_getScriptFile` reads. Power Scripts answers
only Jira administrators and checks that itself, so only they are offered the tools. People are named by display name,
and a job's arguments are counted but not shown, as they can hold passwords or tokens. Nothing is run, checked or
changed.

**Slack for Jira Data Center** tools (Atlassian), all read-only for now:

| Toolset | Tools |
|---|---|
| `slack_issues`: Slack for Jira Data Center: the Slack messages that mention an issue, in the channels Slack shows you, an issue's dedicated Slack channel, and the Slack workspaces linked to Jira | `slack_getIssueMentions`, `slack_getIssueChannel`, `slack_listWorkspaces` |

`slack_getIssueMentions` reads the Slack messages that mention an issue, newest first, with each one's workspace and
channel, its author by Slack display name, when it was posted and its text, with Slack's markup turned into plain text.
The app reads each message's channel from Slack with your own linked Slack account, so you see only the messages in
channels Slack shows you, and none until you link your Slack account in Jira. `slack_getIssueChannel` reads the Slack
channel dedicated to an issue, giving a private channel's name only when your Slack account can open it, and names the
linked workspaces where you haven't linked your account. `slack_listWorkspaces` lists the linked workspaces with any
error connecting to them. Both issue tools read only issues you may browse. Slack ids, user names, avatars, email
addresses and phone numbers in messages are left out, and nothing is posted or changed.

**Enterprise Mail Handler for Jira (JEMH)** tools (The Plugin People), all read-only for now:

| Toolset | Tools |
|---|---|
| `jemh_mail`: Enterprise Mail Handler for Jira (JEMH): whether mail is coming in and going out, its mail profiles, and what it did with each mail a project received, without senders, subjects or content | `jemh_getStatus`, `jemh_listProfiles`, `jemh_listIncomingMail` |

`jemh_getStatus` checks that JEMH is handling mail: when it last received and sent one, the last error doing either,
and whether Jira can send mail at all. `jemh_listProfiles` lists the mail profiles by id, name and description. JEMH
answers both to system administrators and the Jira administrators it allows, so only Jira administrators are offered
them. `jemh_listIncomingMail` reads what JEMH did with each mail a project received, newest first: when it arrived, its
state and outcome, the issues it created, commented on or updated, and any error. JEMH answers it to its own
administrators and the project's administrators, while its audit of incoming mail is on, and the tool names only the
issues you may browse. Senders, recipients, subjects and the mail itself are never given, mail addresses in text are
replaced, and nothing is delivered, reprocessed or changed.

**Automated Release Notes & Reports for Jira** tools (Amoeboids), all read-only for now:

| Toolset | Tools |
|---|---|
| `releasenotes_rules`: Automated Release Notes & Reports for Jira: a project's release note rules and what triggers them, their templates, and the log of what each rule built and sent, without recipients or credentials | `releasenotes_listRules`, `releasenotes_getRule`, `releasenotes_listTemplates`, `releasenotes_getTemplate`, `releasenotes_listExecutions` |

`releasenotes_listRules` lists a project's rules: whether each is on, what triggers it (a release, a schedule, a sprint
and so on), the kinds of its actions, and when it last ran and was changed. `releasenotes_getRule` reads one rule's
schedule, whom it runs as, and each action with its template, the people, groups and roles an email goes to (people and
outside addresses counted, not named), and the Confluence space or Slack, Teams or Zendesk connection it publishes to,
by name. `releasenotes_listTemplates` and `releasenotes_getTemplate` read the project's own templates and the global and
cross-project ones it can use, the body as text. `releasenotes_listExecutions` reads what each run built, sent or
failed to send, newest first, and names a highlighted issue only when you may browse it. The app answers people who
may browse the project and hold its "Manage Automated release notes and reports" project permission or Administer
Projects there, in projects it is turned on for. Mail addresses, endpoints, tokens, webhook URLs and channel ids are
never given, and nothing is built, sent or run.

**Project Configurator for Jira** tools (Appfire), all read-only for now:

| Toolset | Tools |
|---|---|
| `projectconfigurator_history`: Project Configurator for Jira: the history of the configuration exports and imports run, and the export and import settings saved for reuse | `projectconfigurator_listHistory`, `projectconfigurator_listExportSettings`, `projectconfigurator_listImportSettings` |

`projectconfigurator_listHistory` reads the exports and imports Project Configurator ran, newest first, a page at a
time: what each was, when it ran (server time), its result, who ran it, by display name, and the kinds of files it kept,
such as a summary or an import trace. `projectconfigurator_listExportSettings` lists the export settings saved for reuse:
the projects each exports, its scope, file name and how it treats custom fields, attachments, users, groups, filters,
dashboards and boards; a project Jira doesn't list for you is counted, not named. `projectconfigurator_listImportSettings`
lists the import settings: mode, whether it only simulates, and its other options. The app answers system administrators
only, so the tools are offered to no one else. Files' paths on the server, the folder attachments are imported from and
usernames are never given, and nothing is exported, imported or simulated.

**Capacity Tracker** tools (Inprowiser Engineering), all read-only for now:

| Toolset | Tools |
|---|---|
| `capacitytracker_capacity`: Capacity Tracker: the work each person on a board has left in its active and future sprints or versions against the time they have, the multi-project reports saved, and the capacity templates | `capacitytracker_getBoardCapacity`, `capacitytracker_listMultiProjectReports`, `capacitytracker_listTemplates`, `capacitytracker_getTemplate` |

`capacitytracker_getBoardCapacity` reads a board's capacity report: for each active and future sprint, or version on a
Kanban board, each person by display name with the capacity they have left, the hours and story points assigned to them
that remain, their working days left and their remaining issues, plus the team's working days and days off. It answers
only for a board Jira shows you; people Jira doesn't show you and issues its search doesn't find for you are counted,
not named. `capacitytracker_listMultiProjectReports` lists the multi-project reports saved, with the boards each covers;
a board Jira doesn't show you is counted, and a project you may not browse isn't named.
`capacitytracker_listTemplates` and `capacitytracker_getTemplate` read the capacity templates, with each person's role
and capacity per day, for Jira administrators only, as they set the capacity of people from across Jira. Usernames, user
keys, avatars, time zones and a person's own days off are never given, nothing is saved, and API keys are never read.

**QAlity Plus - Test Management for Jira** tools (SolDevelo), all read-only for now:

| Toolset | Tools |
|---|---|
| `qality_tests`: QAlity Plus - Test Management for Jira: a project's test cycles with their test cases, results and testers, its test case folders, a test case's steps and the history of its executions with step results and linked bugs | `qality_listTestCycles`, `qality_getTestCycle`, `qality_listFolders`, `qality_getTestSteps`, `qality_listExecutions` |

`qality_listTestCycles` lists a project's test cycles, newest first, with each cycle's version, due date, whether it is
closed, its description and how many of its test cases are in each execution status. `qality_getTestCycle` reads a
cycle's test cases in order, each with its status, its tester by display name and the issues linked to its execution,
such as bugs reported, for a cycle in a project you may browse. `qality_listFolders` lists a project's test case
folders, or one folder's subfolders and test cases. `qality_getTestSteps` reads a test case's steps, with their test
data and expected results, and `qality_listExecutions` the history of its executions, with each step's status and
comment; a test case is a Jira issue, and is read only when Jira shows it to you. Test cases and linked issues Jira's
search doesn't find for you are counted, not named, and an execution in a cycle of a project you may not browse is
counted, not shown. User keys and mail addresses are never given, attachments are counted, never downloaded, and
nothing is executed, created or changed.

**IT Assets, License - Asset Management for Jira** tools (DevSamurai), all read-only for now:

| Toolset | Tools |
|---|---|
| `assetit_inventory`: IT Assets, License - Asset Management for Jira: hardware assets with who or what has each, their history and linked issues, software licences with their seats and expiry, and the stock of accessories, components and consumables | `assetit_listAssets`, `assetit_getAsset`, `assetit_listLicenses`, `assetit_getLicense`, `assetit_listStock` |

`assetit_listAssets` lists the hardware assets the app keeps (AssetIT), with each one's tag, serial number, model,
status, location and who or what it is checked out to, optionally by name, tag or serial number or only those checked
out. `assetit_getAsset` reads one with its child assets, the licence seats checked out to it, its linked issues and its
latest history. `assetit_listLicenses` lists software licences with their seats in use and free and their expiry, and
`assetit_getLicense` reads who holds a licence's seats. `assetit_listStock` lists accessories, components or
consumables with how many are free and which are at or below their minimum. The app answers only people in its own
permission groups and keeps to the inventories theirs cover; someone it lets see only their own assets is given an
asset read by id only when it is checked out to them. Linked issues Jira's search doesn't find for you are counted, not
named, and people are named by display name. Licence keys, who a licence is licensed to, purchase details, suppliers,
notes and custom fields are never given, and nothing is checked out, checked in or changed.

**TFS4JIRA Azure DevOps integration** tools (Spartez, now Appfire), all read-only for now:

| Toolset | Tools |
|---|---|
| `tfs4jira_checkins`: TFS4JIRA Azure DevOps integration: the Azure DevOps and Team Foundation Server check-ins (TFVC changesets and Git commits) linked to an issue or a project, with their files, and whether the TFS4JIRA Synchronizer is set up | `tfs4jira_getIssueCheckins`, `tfs4jira_listProjectCheckins`, `tfs4jira_getSynchronizerSetup` |

`tfs4jira_getIssueCheckins` lists the check-ins TFS4JIRA's Synchronizer links to an issue: those whose comment names it
and those of the work items synced with it, each once, newest first, optionally with its sub-tasks' check-ins too. Each
gives its changeset number or commit hash, author, date, comment, link, TFVC check-in notes, and the files it changed.
`tfs4jira_listProjectCheckins` lists a project's newest check-ins, each only when its comment names an issue of the
project that Jira's search finds for you; the rest are counted. The app answers only people with the View Development
Tools permission in the project. Issues a check-in names are given with their summary only when Jira's search finds
them for you. `tfs4jira_getSynchronizerSetup`, for Jira administrators only, says whether the Synchronizer's address is
set, whether the check-ins panel is turned off, and which projects show it. Mail addresses are replaced, links never
carry credentials, the Synchronizer's address and key are never given, and nothing is synced, rescanned or changed.

**Portfolio Roadmaps, Kanban & Timeline Structure for Jira** tools (DevSamurai), all read-only for now:

| Toolset | Tools |
|---|---|
| `portfolioroadmaps_roadmaps`: Portfolio Roadmaps, Kanban & Timeline Structure for Jira: roadmaps with their projects, lanes, containers and milestones, the issues on their timeline with their dates, and their releases of Jira versions | `portfolioroadmaps_listRoadmaps`, `portfolioroadmaps_getRoadmap`, `portfolioroadmaps_listRoadmapIssues`, `portfolioroadmaps_listRoadmapReleases` |

`portfolioroadmaps_listRoadmaps` lists the roadmaps you may see, last changed first, optionally only yours, only those
shared with you, those covering a project, or those whose title contains some text. Each gives its title, description,
dates, owner by display name, the projects it covers that you may browse (the others are counted), how many people or
groups it is shared with, and which views it has on. `portfolioroadmaps_getRoadmap` adds its lanes with their
containers, and its milestones. `portfolioroadmaps_listRoadmapIssues` lists the issues on its timeline in lane order
with their dates, lane, container and progress, and `portfolioroadmaps_listRoadmapReleases` its releases, each a group
of Jira versions read from Jira as you. The app shows a roadmap to its owner, the people and groups it is shared with,
Jira administrators, and everyone once it is public; a lane of a project you may not browse is left out and counted, an
issue is named only when Jira's search finds it for you, and a version only when Jira shows it to you. Who a roadmap is
shared with is never named. When it lists a roadmap's bars, the app removes those of issues deleted from Jira, as its
own roadmap page does; nothing else is changed.

**Easy Agile Roadmaps for Jira** tools (Easy Agile), all read-only for now:

| Toolset | Tools |
|---|---|
| `easyagileroadmaps_roadmaps`: Easy Agile Roadmaps for Jira: a board's roadmap with its themes and markers, the issues scheduled on it with their dates and themes, and an issue's dates on every roadmap it is on | `easyagileroadmaps_getRoadmap`, `easyagileroadmaps_listScheduledIssues`, `easyagileroadmaps_getIssueSchedule` |

The app draws a roadmap on each Jira Software board and keeps it in the board's and its issues' own properties.
`easyagileroadmaps_getRoadmap` reads a board's roadmap: its themes by name, its date markers with their dates, and its
version markers with the version's name, dates and whether it is released, each read from Jira as you.
`easyagileroadmaps_listScheduledIssues` lists the issues of the board's filter that have bars on it, 50 at a time, each
by key and summary with the start and end dates and theme of its bars on this board, and
`easyagileroadmaps_getIssueSchedule` gives an issue's bars on every board's roadmap. Every tool reads a board only when
Jira Software shows it to you, an issue only when Jira's search finds it for you, and a version only when Jira shows it
to you; the rest are counted. Colours are left out, and nothing is scheduled, moved or saved.

**Planyway** tools (Planyway), all read-only for now:

| Toolset | Tools |
|---|---|
| `planyway_plans`: Planyway (Resource Capacity Planning, Advanced Roadmaps, Time Tracking): issues' planned dates and parts, epic and project milestones, and your timesheet approvals and those submitted to you | `planyway_listPlannedIssues`, `planyway_getIssuePlan`, `planyway_listProjectMilestones`, `planyway_listMyTimesheetApprovals`, `planyway_listTimesheetApprovalsToReview` |

Planyway plans issues on a calendar and timeline and keeps the plan in the issues' and projects' own properties.
`planyway_listPlannedIssues` lists a project's issues with planned dates, found with Jira's search as you, 25 at a time
and optionally only those overlapping a period, each with its planned start, end and days.
`planyway_getIssuePlan` reads an issue's planned dates, its parts (the pieces of the work planned for one person each)
with their dates and planned minutes, and an epic's milestones; `planyway_listProjectMilestones` lists a project's
milestones in date order. `planyway_listMyTimesheetApprovals` and `planyway_listTimesheetApprovalsToReview` list the
timesheet approvals you submitted and those submitted to you, with their period, status, approved time and comment.
Every tool reads a project or an issue only when Jira lets you browse it; people are named by display name only, and
one Jira doesn't show you is left unnamed. Rates, costs and people's settings are left out, and nothing is planned,
moved, submitted or approved.

**Exporter** tools (Exporter for Jira (Export issues to Excel & CSV)), all read-only for now:

| Toolset | Tools |
|---|---|
| `exporter_schedules`: Exporter for Jira (Export issues to Excel & CSV): scheduled exports, what each exports, when and to whom, and the log of their runs | `exporter_listScheduledExports`, `exporter_listScheduledExportRuns` |

Exporter exports the issues a search finds to Excel, CSV or PDF, at once or on a schedule, and mails the file.
`exporter_listScheduledExports` lists the scheduled exports the app gives you, your own or, for a Jira administrator,
everyone's, 20 at a time by name: each with the days it runs on and its time zone, the JQL or filter whose issues it
exports, the format, columns and extra content, and its owner and recipients by display name.
`exporter_listScheduledExportRuns` lists a scheduled export's last 20 runs, with when each ran, whether the file was
made and mailed, and what went wrong. People Jira doesn't show you are left unnamed and counted. Mail addresses, avatars
and the runs' file names are left out, and nothing is exported, run, changed or deleted.

**Versions Hierarchy** tools (Versions Hierarchy: Cross-Project Release Tree for Jira), all read-only for now:

| Toolset | Tools |
|---|---|
| `versionshierarchy_tree`: Versions Hierarchy: Cross-Project Release Tree for Jira: a project's tree of versions nested under versions and folders, and its folders | `versionshierarchy_getTree`, `versionshierarchy_listFolders` |

Versions Hierarchy nests a project's versions under other versions and under folders of its own, to bundle releases.
`versionshierarchy_getTree` reads a project's tree in the app's order, or just the branch under one version with the
path above it: each version with its name, description, dates and whether it is released or archived, as Jira gives
them to you, and each folder with its name and description. `versionshierarchy_listFolders` lists the project's
folders. Both read a project only when Jira lets you browse it. A version Jira doesn't show you is counted, with
everything under it, and nothing of it is given; at most 200 versions are read from Jira for one tree. Reading the
tree runs the app's own tidy-up, as opening its page does: items for versions deleted from Jira are removed, an item
whose parent is gone moves to the top, loops are broken and positions renumbered. Nothing else is added, moved or
removed.

## Settings

Every setting is an environment variable. Each comes from the first of these that has it: the environment, the dotenv
file named by `MCP_DC_CONFIG_FILE`, the file `setup` writes, then the OS
keychain.

**Connecting**

| Variable | Use |
|---|---|
| `JIRA_HOST` | Host name and optional port, without `https://`, e.g. `jira.example.com`. |
| `JIRA_API_BASE_PATH` | Full REST base URL, used instead of `JIRA_HOST`, e.g. `https://example.com/jira/rest`. |
| `JIRA_API_TOKEN` | Personal access token. |
| `JIRA_DEFAULT_PAGE_SIZE` | Page size for list tools. Default 25. |
| `MCP_DC_CONFIG_FILE` | Absolute path to a dotenv file with any of these settings, e.g. one file shared by several servers. |
| `MCP_DC_REQUEST_TIMEOUT_MS` | How long a request to Jira may take. Default 30000. |
| `MCP_DC_KEYCHAIN` | `off` keeps the token out of the OS keychain: `setup` saves it in the file instead, and the server doesn't look in the keychain. |

**Choosing tools**

| Variable | Use |
|---|---|
| `TOOLSETS` | Toolsets to list directly: names, `default`, or `all`, e.g. `default,jira_agile`. |
| `READ_ONLY_MODE` | `true` offers only tools that never change Jira. |
| `ENABLED_TOOLS` | An exact list of tool names. Replaces `TOOLSETS`, and turns the tool search and `jira_runCode` off. |
| `TOOL_GATEWAY` | `off` turns the tool search off: tools outside the selected toolsets are left out. |
| `CODE_EXECUTION` | `off` removes `jira_runCode`. |
| `PERMISSION_FILTER` | `off` lists tools without asking Jira for your permissions first. On by default, it hides the tools you lack the permission for, including the [app tools an app keeps for Jira administrators](#jira-apps). |
| `JIRA_PERMISSION_PROJECTS` | Project keys, e.g. `ACS,BPO`. Without it, a permission you hold in any project counts; with it, only these projects count. |
| `JIRA_APPS` | Which [Jira apps](#jira-apps) to offer. Unset or `auto` checks which are installed; a list such as `xray,zephyr,scriptrunner,drawio,bigpicture,tempo,jmwe,structure,timesheettracking,zephyressential,tempoplanner,gitintegration,inbox,assets,refined,timetosla,roadmaps,stagil,richfilters,gantt,jeti,wbsgantt,bigtemplate,biggantt,jsdextension,jwt,smartchecklist,issuetemplates,cmj,exalate,planningpoker,aiotests,teamrhythm,thescheduler,resourceplanning,backbone,calendarforjira,oboard,elementsconnect,defaultvalues,dynamicforms,elementscopysync,riskregister,timetracker,reportstimesheets,capture,eventcalendar,qmetry,easytemplates,silengine,rtm,cannedresponses,esu,storymap,easerequirements,agilepoker,powerscripts,slack,jemh,releasenotes,projectconfigurator,capacitytracker,qality,assetit,tfs4jira,portfolioroadmaps,easyagileroadmaps,planyway,exporter,versionshierarchy` offers those without checking; `off` offers none. |

**Turning on risky tools**

| Variable | Use |
|---|---|
| `JIRA_VERSION_DELETE_ENABLED` | `true` lists `jira_deleteVersion`. |
| `JIRA_SCRIPTRUNNER_CONSOLE_ENABLED` | `true` turns on `scriptrunner_runConsoleScript`, which runs Groovy on the Jira server. Also name `scriptrunner_console` in `TOOLSETS`. |
| `JIRA_SCRIPTRUNNER_BUILTIN_RUN_ENABLED` | `true` turns on `scriptrunner_runBuiltInScript`, with `scriptrunner_validateBuiltInScript` and `scriptrunner_previewBuiltInScript` to check a run first. Also name `scriptrunner_builtin_scripts` in `TOOLSETS`. |
| `JIRA_SCRIPTRUNNER_FILE_SAVE_ENABLED` | `true` turns on `scriptrunner_saveScriptFile`, which creates or replaces script files. Also name `scriptrunner_script_editor` in `TOOLSETS`. |
| `JIRA_SCRIPTRUNNER_BEHAVIOURS_EDIT_ENABLED` | `true` turns on the four tools that create, replace, switch on or off, and map behaviours. Also name `scriptrunner_behaviours` in `TOOLSETS`. |
| `JIRA_JMWE_SCHEDULED_ACTION_RUN_ENABLED` | `true` turns on `jmwe_runScheduledAction`, which starts a JMWE scheduled action outside its schedule. Also name `jmwe_actions` in `TOOLSETS`. |

**Files**

| Variable | Use |
|---|---|
| `JIRA_FILES` | `off` turns local files off: no uploads, no saved downloads, no `jira_requestFile`. See [Files](#files). |
| `JIRA_FILES_DIR` | Another folder, as a full path. Default `Jira files` in your Documents folder. |
| `JIRA_FILES_TYPES` | The types `jira_requestFile` may copy in from elsewhere. `default` is the list in [Files](#files); `default,json` adds `.json`; `pdf,png` allows only those. |
| `JIRA_FILES_ASK` | `page` always asks on the browser page, even when the chat could ask. `never` copies files in without asking (the type and size checks still apply); it's what **Always allow** saves. |
| `JIRA_ATTACHMENTS_MAX_UPLOAD_BYTES`, `JIRA_ATTACHMENTS_MAX_DOWNLOAD_BYTES` | Size limits. Default 100 MiB to send and 500 MiB to save. Jira's own limit applies too. |
| `JIRA_ATTACHMENTS_UPLOAD_ENABLED`, `JIRA_ATTACHMENTS_DOWNLOAD_ENABLED`, `JIRA_ATTACHMENTS_UPLOAD_ROOTS`, `JIRA_ATTACHMENTS_DOWNLOAD_ROOTS`, `JIRA_ATTACHMENTS_DIR` | The older settings. Once a direction's `_ENABLED` is set, it decides that direction, with its roots (separated like your OS `PATH`) and the files folder; `false` turns it off. `JIRA_ATTACHMENTS_DIR` is the files folder when `JIRA_FILES_DIR` isn't set. |

**Administration**

| Variable | Use |
|---|---|
| `JIRA_ADMIN_ACCESS_MINUTES` | The longest administrator session, and the default, in minutes. 1 to 480; default 10. See [Administration](#administration). |
| `JIRA_ADMIN_ACCESS_KEEPALIVE_MINUTES` | How often the session opens a small admin page to keep Jira's "Administrator Access" from lapsing while it lasts. 0 to 30; default 4; 0 lets Jira end it when idle. |
| `JIRA_ADMIN_ACCESS_OPEN_BROWSER` | `false` stops the server from opening the approval page in your browser; the agent gives you the link instead. Default `true`. |
| `JIRA_ADMIN_ALLOW_SCRIPTED_RULES` | `true` lets the workflow tools add rule types that run scripts, and import workflow XML with inline scripts. Default `false`. |

**Audit log**

| Variable | Use |
|---|---|
| `MCP_DC_AUDIT` | `1` writes one JSON line per tool call: the time, server, tool, outcome and duration, never the arguments or results. A tool run through the tool search or from `jira_runCode` is recorded too, with `"via"`. |
| `MCP_DC_AUDIT_FILE` | Where to write it. Default `~/.mcp-jira-dc/audit/mcp-jira-dc.jsonl` (mode 0600 on macOS and Linux). It rotates at 5 MB, keeping three old files. |

## What it guarantees

- **It never widens access.** Every request carries your token, so Jira decides what you can do. Hiding a tool trims
  what the agent sees; it never unlocks anything.
- **Writes stay visible.** Every tool tells your client whether it reads, changes or deletes, so the client can ask you
  first. `jira_runCode` can only call read tools, and never an elevated one.
- **Administrator access is a person's decision.** Elevated tools work only in a session a person approves with their
  password, on their own computer, and the agent never sees the password.
- **Deleting is always your decision.** Delete tools appear only in toolsets you turn on, never through the tool search
  or `jira_runCode`, and `jira_deleteVersion` also needs its own setting.
- **It never retries a call on its own.** If a request fails, the agent sees Jira's error and decides what to do.
- **It reads your files only with your OK.** Uploads come from your files folder only. A file from anywhere else gets
  there only when you click Allow for that file, in a question the server asks itself (your client's "always allow"
  doesn't answer it), and only when its type is on the list. A saved file never overwrites an existing one.

Issue text, comments and attachments are written by other people, so treat them as data, not instructions.
`jira_downloadAttachment` shows an image to the model only when asked to, with `returnContent: 'image'`.

## Related projects

- [mcp-confluence-dc](https://www.npmjs.com/package/mcp-confluence-dc) and
  [mcp-bitbucket-dc](https://www.npmjs.com/package/mcp-bitbucket-dc): the same approach for Confluence and Bitbucket
  Data Center.
- [sooperset/mcp-atlassian](https://github.com/sooperset/mcp-atlassian): a Python server for Jira and Confluence, Cloud
  and Data Center.
- [jira-dc-mcp](https://www.npmjs.com/package/jira-dc-mcp): another Jira Data Center server, with semantic search.

## Acknowledgments

mcp-jira-dc builds on two MIT-licensed projects: [b1ff/atlassian-dc-mcp](https://github.com/b1ff/atlassian-dc-mcp), and
[sooperset/mcp-atlassian](https://github.com/sooperset/mcp-atlassian), whose Data Center tools were adapted for this
server. Their copyright notices are in [LICENSE](LICENSE).

## License

MIT. Part of [Atlassian Data Center MCP](https://github.com/tekthar/atlassian-data-center-mcp), with
[mcp-confluence-dc](https://www.npmjs.com/package/mcp-confluence-dc) and
[mcp-bitbucket-dc](https://www.npmjs.com/package/mcp-bitbucket-dc).
