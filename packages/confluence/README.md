# mcp-confluence-dc: MCP server for Confluence Data Center and Confluence Server

**Connect Claude, Cursor and any other MCP client to your self-hosted Confluence Data Center or Confluence Server, signed in as you.**

The server runs on your machine. Your MCP client starts it and talks to it over stdio; it calls Confluence's REST API
with your personal access token, lists the everyday page tools, and keeps 17 more one search away, plus the tools of
the draw.io and Gliffy diagram apps, Comala Document Management, ScriptRunner for Confluence, Questions for
Confluence, Scroll Content Manager, Viewtracker, Elements Spreadsheet, Handy Macros for Confluence, ConfiForms for
Confluence, Open API Documentation for Confluence, Easy Dropdown Menu, Requirement Yogi for Confluence and Excel-like
Tables for Confluence when they're installed, so an agent can read and explain your diagrams, where each page stands in
its approval workflow, the scripts that automate your Confluence, the questions your teams asked and answered, the
versions of your documentation and who has read them, how much your pages are read, the spreadsheets and tables on your
pages, the statuses set on them, the options chosen in their dropdown menus, the entries of the forms on them, the API
descriptions they show and the requirements written on them, and keep those descriptions in step with your API.
Confluence's own permissions decide what you can do: the server can hide tools, never unlock them.

```bash
npx -y mcp-confluence-dc setup                          # saves your Confluence address and token
claude mcp add confluence -- npx -y mcp-confluence-dc   # connects Claude Code
```

> Not affiliated with or endorsed by Atlassian. Confluence is a trademark of Atlassian.

## Why run it on your machine?

| | A hosted MCP connector | **mcp-confluence-dc** |
|---|---|---|
| Works with Confluence Data Center and Server | depends on the service | **yes** |
| Reaches a Confluence behind your firewall or VPN | only if Confluence is exposed to the service | **yes**: wherever your machine can reach |
| Where your token lives | with the service | **on your machine**: your OS keychain, or a file only your user can read |
| Who decides which tools the agent sees | the service | **you**, with a few settings |
| Something to host, approve or pay for | the service | **nothing**: `npx` runs it |

[Atlassian's official MCP server](https://github.com/atlassian/atlassian-mcp-server) is a hosted server for Atlassian
Cloud.

## Install

You need Node.js 22.22.2 or later, Confluence Data Center or Confluence Server, and a personal access token. To create
one, open your profile picture in Confluence, then **Settings** > **Personal Access Tokens** > **Create token**.

**1. Save your address and token.** `setup` asks for them, checks them with one request to Confluence, and saves them:

```bash
npx -y mcp-confluence-dc setup
```

The token goes to your OS keychain: the macOS Keychain, Windows Credential Manager, or on Linux the desktop
keyring (GNOME Keyring or KWallet). Everything else goes to `~/.mcp-confluence-dc/settings.env`
(`%USERPROFILE%\.mcp-confluence-dc\settings.env` on Windows), which only your user can read. Without a keychain, such as
on a Linux server, the token goes in that file too.

Coming from 0.49 or earlier? The server copies the settings and token those versions saved
(`~/.atlassian-dc-mcp/confluence.env`, keychain service `atlassian-dc-mcp`) the first time it starts, so
there is nothing to redo. The old ones are left as they are.

**2. Connect your client.** `install` registers the server with Claude Code or Claude Desktop for you:

```bash
npx -y mcp-confluence-dc install --claude-code      # runs claude mcp add
npx -y mcp-confluence-dc install --claude-desktop   # edits Claude Desktop's config, after backing it up
```

Cursor, VS Code and other clients with an `mcpServers` file:

```json
{
  "mcpServers": {
    "mcp-confluence-dc": { "command": "npx", "args": ["-y", "mcp-confluence-dc"] }
  }
}
```

To skip `setup`, put the settings in that entry instead:
`"env": { "CONFLUENCE_HOST": "confluence.example.com", "CONFLUENCE_API_TOKEN": "<personal access token>" }`.

## Commands

| Command | Does |
|---|---|
| `npx -y mcp-confluence-dc` | Serves Confluence over stdio. This is what your MCP client runs. |
| `npx -y mcp-confluence-dc setup` | Asks for your address and token, checks them against Confluence, and saves them. |
| `setup --non-interactive --host <host> --token <token>` | The same from flags, for scripts and CI. Exits non-zero if the token doesn't work. Values you leave out come from your existing settings. |
| `setup --help` | Lists every option. |
| `npx -y mcp-confluence-dc install --claude-code [--scope user\|project\|local]` | Registers the server with Claude Code by running `claude mcp add`. |
| `npx -y mcp-confluence-dc install --claude-desktop` | Adds the server to Claude Desktop's configuration, after backing it up. |
| `npx -y mcp-confluence-dc doctor` | Checks Node.js, where each setting comes from, the keychain, signing in, and the tools your client will see, and says how to fix what's wrong. The token is masked. |

## What the agent sees

The tool list holds the everyday tools for pages, spaces and attachments, plus four more:

| Tool | What it's for |
|---|---|
| `confluence_searchTools` | Finds any other tool by keyword, such as "page history" or "labels", and returns its description and input schema. Its own description names every toolset it can reach. |
| `confluence_runReadTool` | Runs a found tool that only reads Confluence. |
| `confluence_runWriteTool` | Runs a found tool that changes Confluence. Your client can ask you first, as for any write. |
| `confluence_runCode` | Runs a short JavaScript snippet that combines several read calls and returns only the answer. |

A tool that's switched off still turns up in the search, marked `"available": false`, with the reason and numbered
steps to turn it on: which line to add to which file, then restart your AI app. The agent passes the steps on.

For a question that takes many calls, `confluence_runCode` keeps the intermediate results out of the context:

```js
const found = await tools.confluence_searchContent({ cql: 'space = OPS and label = runbook', limit: 50 });
console.log(`found ${found.results.length} runbooks`);
return found.results.map((result) => result.title);
```

The snippet runs in QuickJS, a JavaScript engine compiled to WebAssembly, in its own worker thread. It sees only
`tools`, `callTool` and `console`: no network, files, processes or timers. It can call read tools only, and stops after
30 seconds or 50 tool calls (4 at a time), at 64 MB of memory, or with a result over 100,000 characters. If it crashes
the engine, only that run fails.

## Files

The server keeps one folder for files: **Confluence files** in your Documents folder (on Windows, the one Explorer
shows, even when OneDrive has moved it). It creates the folder on first use, and `setup` and `doctor` print where it
is. No setting is needed.

- **Attaching a file from anywhere.** Ask for it by its path. The agent calls `confluence_requestFile`, and the server
  asks you itself: in the chat when your client can show the question, otherwise on a page it opens in your browser.
  On **Allow**, it copies the file into the folder, and the agent attaches it with `confluence_uploadAttachment`. The
  copy is removed once it's attached; the original is never touched. With no path, the page has a **Choose file**
  button.
- **Not asked every time.** The question also offers **Allow until restart** (no more questions until your AI app
  restarts) and **Always allow** (saves `CONFLUENCE_FILES_ASK=never` in your settings file; delete that line to be
  asked again). The checks below still apply to every file. Without a question, the agent could send any document
  it's led to, for example by a page someone else wrote; use them where you trust what the agent reads.
- **Files you put in the folder yourself** can be attached without a question. `confluence_listFiles` lists the folder.
- **Saving attachments.** `confluence_downloadAttachment` with `save: true` saves into the folder, under the page id. A
  name that's taken gets " (2)"; nothing is overwritten.

Before it asks you, the server checks the file. From outside the folder it reads only documents, images, videos,
audio, logs and zip files; config and secret files such as `.json`, `.env`, `.yaml`, `.pem` and `id_rsa` are refused,
with the steps to allow a type (`CONFLUENCE_FILES_TYPES=default,json` adds `.json`). It also refuses folders, links and
files over 100 MB. The [Jira server's Files section](../jira/README.md#files) lists the types.

## Toolsets

**On** toolsets are listed directly. **Gateway** toolsets are reached through `confluence_searchTools`.

| Toolset | Default | Tools |
|---|---|---|
| `confluence_pages`: search, read, create and update pages | on | `confluence_getContent`, `confluence_searchContent`, `confluence_createContent`, `confluence_updateContent` |
| `confluence_spaces`: search spaces | on | `confluence_searchSpace` |
| `confluence_attachments`: download and upload page attachments, through your [files folder](#files) | on | `confluence_downloadAttachment`, `confluence_uploadAttachment`, `confluence_requestFile`, `confluence_listFiles` |
| `confluence_page_tree`: child pages and a space's page hierarchy | gateway | `confluence_getPageChildren`, `confluence_getSpacePageTree` |
| `confluence_page_admin`: move, copy and delete (trash) pages | gateway | `confluence_deletePage` (destructive), `confluence_movePage`, `confluence_copyPage` |
| `confluence_history`: past page versions and a diff of two versions | gateway | `confluence_getPageHistory`, `confluence_getPageDiff` |
| `confluence_labels`: read and add content labels | gateway | `confluence_getLabels`, `confluence_addLabel` |
| `confluence_restrictions`: read and set page view and edit restrictions | gateway | `confluence_getPageRestrictions`, `confluence_setPageRestrictions` |
| `confluence_comments`: read, add and reply to page and inline comments | gateway | `confluence_getComments`, `confluence_getInlineComments`, `confluence_addComment`, `confluence_replyToComment`, `confluence_addInlineComment` |
| `confluence_attachment_management`: list attachment details and delete attachments | gateway | `confluence_getAttachments`, `confluence_deleteAttachment` (destructive) |
| `confluence_users`: search users by name or username | gateway | `confluence_searchUser` |

The tool search never offers a destructive tool. To use one, turn on its toolset with `TOOLSETS`. Page bodies are read
and written in Confluence storage format (XHTML).

## Supported apps

The server also works with Confluence apps from the Atlassian Marketplace. An app's tools are offered only when the app
is installed. At startup the server makes one request per app to check, and leaves out the apps that aren't there.
Their toolsets are off by default, so their tools are reached through `confluence_searchTools` and cost nothing until
used.

| App | Versions | Status |
|---|---|---|
| draw.io, diagrams | 16 | Beta, read-only |
| Gliffy, diagrams | 13 | Beta, read-only |
| Comala Document Management, page workflows, approvals and read confirmations | 10 | Beta, read-only |
| ScriptRunner for Confluence, scripting and automation | 10 | Beta, read-only |
| Questions for Confluence, questions and answers | 9 | Beta, read-only |
| Scroll Content Manager, document versions, variants, translations and read requests | 4 | Beta, read-only |
| Viewtracker, page and space analytics | 11 | Beta, read-only |
| Elements Spreadsheet, spreadsheets on pages | 5 | Beta, read-only |
| Handy Macros for Confluence, page statuses and Handy Status values | 6 | Beta, read-only |
| ConfiForms for Confluence, forms on pages and their entries | 3 | Beta, read-only |
| Open API Documentation for Confluence, OpenAPI descriptions on pages | 5 | Beta |
| Easy Dropdown Menu, dropdown and status menus on pages and their option sets | 8 | Beta, read-only |
| Requirement Yogi for Confluence, requirements on pages, their links, dependencies and baselines | 4 | Beta, read-only |
| Excel-like Tables for Confluence, spreadsheet tables on pages | 2 | Beta, read-only |
| Comala Publishing, draft and public spaces, and what the next publish would change | 5 | Beta, read-only |

**draw.io** tools, in the `drawio_diagrams` toolset:

| Tool | What it's for |
|---|---|
| `drawio_searchDiagrams` | Finds diagrams by name, space or who changed them last, with the page each is on. |
| `drawio_listPageDiagrams` | Lists the diagrams a page shows, including ones embedded from other pages. |
| `drawio_getDiagram` | Reads a diagram. By default it returns each of its pages as the shapes it holds and the connections between them, by label; `format: "xml"` returns draw.io's XML instead. |

Creating and editing diagrams isn't offered yet: draw.io saves need a preview image that this server can't render.

**Gliffy** tools, in the `gliffy_diagrams` toolset:

| Tool | What it's for |
|---|---|
| `gliffy_searchDiagrams` | Finds diagrams by name, space or creator, with the page each is on and who changed it last. |
| `gliffy_listPageDiagrams` | Lists the diagrams a page shows, including ones from other pages. |
| `gliffy_getDiagram` | Reads a diagram by its id, or by page and name. By default it returns the shapes it holds and the connections between them, by label; `format: "json"` returns Gliffy's own document instead. |
| `gliffy_getDiagramHistory` | Lists a diagram's versions, with who saved each and when. |

**Comala Document Management** tools, in the `comala_workflows` toolset:

| Tool | What it's for |
|---|---|
| `comala_searchDocuments` | Finds pages by workflow state, workflow, space, who must approve them, or more CQL, with each page's state, approvals, last approved version and read confirmations. |
| `comala_getDocumentStatus` | Reads a page's workflow: its state and due date, each approval with every approver's vote and comment, its tasks and parameters, what you may do next, and the workflow's states and transitions. |
| `comala_getDocumentActivity` | Reads who did what in a page's workflow, or in every page of a space (space administrators), and when: state changes, approvals, rejections, assignments and tasks. |
| `comala_getReadConfirmations` | Lists who must confirm they read a page, who has and when, and the due date. |
| `comala_getSpaceWorkflows` | Lists a space's workflows with their states, approvals, approvers and transitions (space administrators). |

Approving, rejecting, changing state and confirming a read aren't offered yet.

**ScriptRunner for Confluence** tools:

| Toolset | Tools |
|---|---|
| `scriptrunner_script_editor`: the script roots and their files | `scriptrunner_listScriptFiles`, `scriptrunner_getScriptFile` |
| `scriptrunner_builtin_scripts`: what each built-in script does and the parameters it asks for, including those space administrators may run | `scriptrunner_listBuiltInScripts`, `scriptrunner_getBuiltInScriptParams` |
| `scriptrunner_features`: event listeners, scheduled jobs, REST endpoints, UI fragments, script macros and CQL functions | `scriptrunner_getListeners`, `scriptrunner_getScheduledJobs`, `scriptrunner_getRestEndpoints`, `scriptrunner_getFragments`, `scriptrunner_getScriptMacros`, `scriptrunner_getCqlFunctions` |

ScriptRunner decides who may use these: mostly Confluence administrators, or the users its own script edit settings
allow; `scriptrunner_listBuiltInScripts` with `forSpaceAdmins` lists the built-in scripts space administrators may run.
Running scripts and saving files aren't offered yet.

**Questions for Confluence** tools, in the `questions_qa` toolset:

| Tool | What it's for |
|---|---|
| `questions_listQuestions` | Lists recent, popular or unanswered questions, yours, those in topics you watch, or those someone answered, in a space or topic, with who asked, the answer count and whether one was accepted. |
| `questions_searchQuestions` | Finds questions whose text or answers match some words, optionally in one space. |
| `questions_getQuestion` | Reads a question in full: its text, topics, votes and comments, and every answer with its votes, comments and whether it was accepted. |
| `questions_getAnswers` | Pages through a question's answers, or lists the answers one person wrote with the question each answers. |
| `questions_getTopics` | Lists the topics questions are filed under, with how many each has and the latest one, or finds a topic by its name. |
| `questions_getTopic` | Reads a topic's description, question and answer counts, and who watches it. |
| `questions_getExperts` | Ranks the people with the most reputation over all time, recent weeks or one topic, with the leader's answer counts and the topics they answer most. |

Questions decides who may use these: users with its "use Questions" permission, who can see the question's space.
People's email addresses and phone numbers are left out. Asking, answering, voting and accepting answers aren't
offered yet.

**Scroll Content Manager** tools, in the `scrollcontent_documents` toolset:

| Tool | What it's for |
|---|---|
| `scrollcontent_getDocuments` | Lists a space's documents with their summary, owners, workflow and approvers, and the versions, variants, languages and attributes each is kept in, with which version each was based on and which is the working version. |
| `scrollcontent_getPageStatus` | Reads a page's workflow state, such as Draft, Under review or Approved, who must approve it, and its Scroll page id, which stays the same across a document's versions. |
| `scrollcontent_getReadRequests` | Lists a space's read requests: who asked whom to read which document, the deadline, who confirmed and when, and which named readers haven't yet. |
| `scrollcontent_getReadConfirmations` | Pages through one read request's confirmations, with who confirmed, when and their message. |

Scroll Content Manager shows a space's documents and read requests to those who may see the space, and a page's state
to those who may see the page. People are named by display name and username; email addresses are never read. The
page trees of each version and language, and creating, publishing and translating versions, setting workflow states
and sending read requests, aren't offered yet.

**Viewtracker** tools, in the `viewtracker_analytics` toolset:

| Tool | What it's for |
|---|---|
| `viewtracker_getPageAnalytics` | Counts a page's views and unique viewers, edits and contributors, comments, likes and watches in a period, with when it was first viewed and the average time spent on it when time tracking is on. |
| `viewtracker_getSpaceStatus` | Reads a space's pages, attachments and attachment storage now, and its user accounts, pages and attachments, and how many were active, in a period. |
| `viewtracker_getSpaceTopPages` | Lists a space's ten busiest pages in a period, by the people active on them or the attachments or storage added. |
| `viewtracker_getSpaceTimeline` | Reads how a space's pages, active users, attachments or storage changed, one point per day, week, month or year. |

Viewtracker shows a page's analytics to those who may see the page, and a space's report to the groups its
administrators chose for space reports and to the space's analytics administrators. Before asking Viewtracker about a
page, the tools check with Confluence that you may see it, and busiest pages you may not see are left out and counted.
Periods default to the last 90 days. The tools give counts only: who viewed a page, the people lists, instance-wide
reports, exports and Viewtracker's settings aren't offered.

**Elements Spreadsheet** tools, in the `elementsspreadsheet_sheets` toolset:

| Tool | What it's for |
|---|---|
| `elementsspreadsheet_findPages` | Finds the pages and blog posts that show a spreadsheet, newest change first, in a space or by title. |
| `elementsspreadsheet_listPageSpreadsheets` | Lists a page's spreadsheets in page order: the file each is kept in, whether it is kept on another page, which sheets the page shows, and why one can't be read. |
| `elementsspreadsheet_getSpreadsheet` | Reads one sheet a page of rows at a time, as the page shows it with formulas worked out as of the last save, or as stored cells by reference such as B3 with formulas as written, and lists the workbook's sheets. |

Elements Spreadsheet shows a spreadsheet to those who may see the page its file is attached to. The tools check with
Confluence that you may see the page, and the page the file is kept on when the macro was copied from another page,
before asking the app, and read only the files a page's own macros name. Spreadsheets in page templates aren't read.
Mentions are given as display names, and comments are counted, not read. Saving, importing and exporting spreadsheets
aren't offered.

**Handy Macros for Confluence** tools, in the `handymacros_statuses` toolset:

| Tool | What it's for |
|---|---|
| `handymacros_findPages` | Finds the pages and blog posts by their Handy page status, by a Handy Status value on them, or both, newest change first, in a space if named. |
| `handymacros_getPageStatuses` | Reads a page's Handy page status and the value of each Handy Status macro on it, in page order, with the status set each comes from. |
| `handymacros_getStatusHistory` | Reads how a page's Handy page status, or one of its Handy Status macros, changed: from what to what, by whom and when. |
| `handymacros_listStatusSets` | Lists the status sets your Handy Status macros can use, with their statuses, the global ones and your own, and a space's when named. |

Handy Macros shows a page's statuses to those who may see the page. The tools check with Confluence that you may see
the page before asking the app, and read only the Handy Status macros the page's own storage holds. A space's status
sets are listed only when Confluence shows you the space. People are given by display name. Reading a page's status
history for the first time since an upgrade can make Handy Macros copy the older history it kept on the page into its
own tables. Setting statuses, the other Handy macros and reminders aren't offered.

**ConfiForms for Confluence** tools, in the `confiforms_forms` toolset:

| Tool | What it's for |
|---|---|
| `confiforms_findPages` | Finds the pages and blog posts that define a ConfiForms form, newest change first, in a space or by title if named. |
| `confiforms_listPageForms` | Lists the forms a page defines, with the settings that decide who reads which entries: whether people see only their own, whether others than the form's admins may read entries, and whether the form is locked. |
| `confiforms_getFormFields` | Reads a form's fields as the form shows them to you, with their labels, types and options, and which fields the entry tools leave out and why. |
| `confiforms_searchEntries` | Searches a form's entries as the form shows them to you, filtered by `field:value` terms and sorted when asked: each entry's id, creation, creator and owners by display name, and its field values. |
| `confiforms_getEntry` | Reads one entry of a form by the id `confiforms_searchEntries` gives. |

ConfiForms applies a form's own rules for you: its form admins see every entry, others read entries only when the form
allows it, and only their own when the form says so, and a field whose view restrictions leave you out is missing. The
tools check with Confluence that you may see the page before asking the app, and read only the forms the page itself
defines. When a form shows people only their own entries, the tools also keep only yours, even if you are a form admin,
and count the others without naming them. Filters and sorts take only the fields the tools read. People are given by
display name, and another page by its title only when you may see it. Passwords, files, IP addresses, fields that look
like email addresses, and references into Jira, Assets or forms on pages you may not see are left out. Reading a form
whose entries are still in ConfiForms' older storage moves them into its current one, as viewing the page does. Saving,
changing and deleting entries aren't offered.

**Open API Documentation for Confluence** tools, in the `openapidocs_specs` toolset:

| Tool | What it's for |
|---|---|
| `openapidocs_findPages` | Finds the pages and blog posts that show an OpenAPI or Swagger description with the `open-api` macro, newest change first, in a space or by title if named. |
| `openapidocs_listPageSpecs` | Lists the descriptions a page shows, in page order: each one's title, version and number of operations when it is written into the page, or only the host of the URL a reader's browser fetches it from. |
| `openapidocs_getSpec` | Reads a description written into a page: its title, version, description, servers' hosts, tags, security schemes by name and type, and schema names, and its operations, by tag or path when asked, a page at a time. |
| `openapidocs_getOperation` | Reads one operation by its path and method: its parameters, request body, responses with their media and schema types, and the security schemes it asks for. |
| `openapidocs_getSchema` | Reads one named schema: its type, what it extends, and its properties with their types, whether they are required and their allowed values. |

In the `openapidocs_edit` toolset, off by default and left out in read-only mode:

| Tool | What it's for |
|---|---|
| `openapidocs_updateSpec` | Replaces the description a page's macro holds, by its place on the page, with a new one in JSON or YAML, saving the page's next version with an optional version message, and only at the version you read when you give it. |

The app keeps no descriptions of its own: each is written into an `open-api` macro's body on the page, or fetched by
the reader's browser from a URL the macro names. The tools read the page through Confluence as you, so a page you may
not see is refused, and read only the descriptions the page's own macros hold, by their place on the page. They never
fetch a URL: for a description fetched from one, they give only its host, and they never read the user name, password
or tokens a macro keeps to fetch it. Servers are given by host, and examples, contact details, security scheme URLs
and defaults that could be a sample token are left out. Descriptions are read whether written in JSON or YAML.

Replacing a description, for example from a scheduled job that keeps a page in step with its API, saves the page's
next version through Confluence as you, so only those who may edit the page can. Only the text of that one macro's
body changes: the rest of the page, the macro's settings and the credentials it keeps stay byte for byte. The new
description must read as an OpenAPI or Swagger description first, and a macro that shows a description from a URL is
refused, as readers would still see the URL's.

**Easy Dropdown Menu** tools, in the `easydropdown_menus` toolset:

| Tool | What it's for |
|---|---|
| `easydropdown_findPages` | Finds the pages where an option is chosen in a dropdown menu, a status menu is set to an option, or both, by the option's exact name, newest change first, in a space if named. |
| `easydropdown_listSets` | Lists the option sets the menus choose from, kept for everyone, and those kept for a space when one is named, each by id, name, kind (dropdown or status) and whom it is kept for. |
| `easydropdown_getSet` | Reads a set's options in the order its menus offer them, with each status option's colour. |
| `easydropdown_getSetHistory` | Reads a set's history: each option added, renamed, recoloured, deleted or restored, by whom (display name) and when, in the server's time zone. |

The app answers for any space key it is given, so the tools ask Confluence first whether you may see the space, read a
set kept for a space only with that space, and read a set's history only once the app lists the set for the space or
for everyone. Pages are found by Confluence's own search, as you. People who changed a set are named by display name
only. The pages that use a set, which the app lists by title without checking who may see them, aren't read, and
choosing options and changing sets aren't offered.

**Requirement Yogi for Confluence** tools, in the `requirementyogi_requirements` toolset:

| Tool | What it's for |
|---|---|
| `requirementyogi_searchRequirements` | Searches a space's requirements with the app's own syntax (for example `key ~ 'REQ-%'`, `@Category = 'Security'` or `jira = 'PROJ-12'`), now or as frozen in a baseline, each by key, status, description, properties and the page it is defined on. |
| `requirementyogi_getRequirement` | Reads a requirement by space and key, now or in a baseline: its status, description, properties and page, the pages that refer to it, the keys of the Jira issues linked to it, and the requirements it depends on and that depend on it. |
| `requirementyogi_listBaselines` | Lists a space's baselines, newest first, up to 100: each by number, name, status, how many requirements and pages it froze, when, and the page it was frozen from. |

The app checks that you may view a requirement's space, but not a page's own restrictions, so the tools ask Confluence
first whether you may see the space, and name a requirement, a page that refers to it, a dependency or a baseline's
page only when Confluence's search finds its page for you; the rest are counted. Jira issues are given by key and
relationship only, as Confluence can't check them, without the summary and status the app keeps. Descriptions and
property values are given as plain text. Test results, history, traceability reports and the app's writes aren't
offered.

**Excel-like Tables for Confluence** tools, in the `excelliketables_tables` toolset:

| Tool | What it's for |
|---|---|
| `excelliketables_findPages` | Finds the pages and blog posts that show a table or a read-only copy of one, newest change first, in a space or by title. |
| `excelliketables_listPageTables` | Lists a page's tables in page order: each one's title, whether it is a read-only copy, and its saved file's version, size, and when and by whom it was last saved, or why one can't be read. |
| `excelliketables_getTable` | Reads one sheet of a table as of its last save, a page of rows at a time: the cells that hold something by reference such as B3, formulas beside the values they last worked out to, links, merged ranges and hidden rows and columns, and lists the table's sheets. |

The app keeps each table as a file attached to the page that shows it, and its title in a property of that page. The
tools read the page, the file and the property through Confluence's own APIs as you, so they show a table only on a
page you may see, and read only the files a page's own macros name, on that page. Tables in page templates, which the
app keeps in its own storage, aren't read. Who last saved a table is given by display name only. Pictures, charts,
styles and the text of comments are left out, and comments are counted. Editing, importing and exporting tables aren't
offered.

**Comala Publishing** tools, in the `comalapublishing_spaces` toolset:

| Tool | What it's for |
|---|---|
| `comalapublishing_getSpacePublishing` | Reads whether a space is a draft space and, for those who may publish it, its public space, when it was last published as a whole, its sync label, the content properties it copies, and which publishing options are on and off. |
| `comalapublishing_getPagePublishing` | Reads whether a page is a draft or a published copy, whether the two are in sync or it was never published, the id and space of the other one, and for a draft whether you may publish it. |
| `comalapublishing_listDraftChanges` | Lists the draft space's pages and blog posts the next publish would copy or change, checked in title order up to 200 at a time: each with its id, version and what changed, with who made the last change and when. |
| `comalapublishing_listPublicSpaceChanges` | Lists the public space's pages that are out of sync with the draft space, or that the next publish would delete. |

The app checks that you may view the space or page asked about, but names the other side of a page's link and a draft
space's public space without checking, and its reports name pages by title only. So the tools ask Confluence first
whether you may see each space and page, leave out a link to one you may not, read a report only when you may see both
spaces, and count the pages Confluence's search doesn't find for you without naming them. The reports and a space's
settings need permission to publish it: space administrator of the draft space and its public space, or Confluence
administrator. People are named by display name only. Publishing pages and spaces and changing settings aren't offered.

The Jira server, `mcp-jira-dc`, has tools for Xray, Zephyr, ScriptRunner, BigPicture, Tempo Timesheets, JMWE, Structure, Timesheet Tracking, Zephyr Essential, Tempo Capacity Planner, Git Integration, Jira Service Management and draw.io.
[Supported apps](https://github.com/tekthar/atlassian-data-center-mcp/blob/main/docs/supported-apps.md) lists every
app with the versions its tools were built from.

## Settings

Every setting is an environment variable. Each comes from the first of these that has it: the environment, the dotenv
file named by `MCP_DC_CONFIG_FILE`, the file `setup` writes, then the OS
keychain.

**Connecting**

| Variable | Use |
|---|---|
| `CONFLUENCE_HOST` | Host name and optional port, without `https://`, e.g. `confluence.example.com`. |
| `CONFLUENCE_API_BASE_PATH` | Full REST API URL, used instead of `CONFLUENCE_HOST`, e.g. `https://example.com/wiki/rest/api`. |
| `CONFLUENCE_API_TOKEN` | Personal access token. |
| `CONFLUENCE_DEFAULT_PAGE_SIZE` | Page size for search and list tools. Default 25. |
| `MCP_DC_CONFIG_FILE` | Absolute path to a dotenv file with any of these settings, e.g. one file shared by several servers. |
| `MCP_DC_REQUEST_TIMEOUT_MS` | How long a request to Confluence may take. Default 30000. |
| `MCP_DC_KEYCHAIN` | `off` keeps the token out of the OS keychain: `setup` saves it in the file instead, and the server doesn't look in the keychain. |

**Choosing tools**

| Variable | Use |
|---|---|
| `TOOLSETS` | Toolsets to list directly: names, `default`, or `all`, e.g. `default,confluence_page_tree`. |
| `READ_ONLY_MODE` | `true` offers only tools that never change Confluence. |
| `ENABLED_TOOLS` | An exact list of tool names. Replaces `TOOLSETS`, and turns the tool search and `confluence_runCode` off. |
| `TOOL_GATEWAY` | `off` turns the tool search off: tools outside the selected toolsets are left out. |
| `CODE_EXECUTION` | `off` removes `confluence_runCode`. |
| `CONFLUENCE_APPS` | Which [apps](#supported-apps) to offer. Unset or `auto` checks which are installed; a list such as `drawio,gliffy,comala,scriptrunner,questions,scrollcontent,viewtracker,elementsspreadsheet,handymacros,confiforms,openapidocs,easydropdown,requirementyogi,excelliketables,comalapublishing` offers those without checking; `off` offers none. |

**Files**

| Variable | Use |
|---|---|
| `CONFLUENCE_FILES` | `off` turns local files off: no uploads, no saved downloads, no `confluence_requestFile`. See [Files](#files). |
| `CONFLUENCE_FILES_DIR` | Another folder, as a full path. Default `Confluence files` in your Documents folder. |
| `CONFLUENCE_FILES_TYPES` | The types `confluence_requestFile` may copy in from elsewhere. `default` is the standard list; `default,json` adds `.json`; `pdf,png` allows only those. |
| `CONFLUENCE_FILES_ASK` | `page` always asks on the browser page, even when the chat could ask. `never` copies files in without asking (the type and size checks still apply); it's what **Always allow** saves. |
| `CONFLUENCE_ATTACHMENTS_MAX_UPLOAD_BYTES`, `CONFLUENCE_ATTACHMENTS_MAX_DOWNLOAD_BYTES` | Size limits. Default 100 MiB to send and 500 MiB to save. |
| `CONFLUENCE_ATTACHMENTS_UPLOAD_ENABLED`, `CONFLUENCE_ATTACHMENTS_DOWNLOAD_ENABLED`, `CONFLUENCE_ATTACHMENTS_UPLOAD_ROOTS`, `CONFLUENCE_ATTACHMENTS_DOWNLOAD_ROOTS`, `CONFLUENCE_ATTACHMENTS_DIR` | The older settings. Once a direction's `_ENABLED` is set, it decides that direction, with its roots (separated like your OS `PATH`) and the files folder; `false` turns it off. `CONFLUENCE_ATTACHMENTS_DIR` is the files folder when `CONFLUENCE_FILES_DIR` isn't set. |

**Audit log**

| Variable | Use |
|---|---|
| `MCP_DC_AUDIT` | `1` writes one JSON line per tool call: the time, server, tool, outcome and duration, never the arguments or results. A tool run through the tool search or from `confluence_runCode` is recorded too, with `"via"`. |
| `MCP_DC_AUDIT_FILE` | Where to write it. Default `~/.mcp-confluence-dc/audit/mcp-confluence-dc.jsonl` (mode 0600 on macOS and Linux). It rotates at 5 MB, keeping three old files. |

## What it guarantees

- **It never widens access.** Every request carries your token, so Confluence decides what you can do. Hiding a tool
  trims what the agent sees; it never unlocks anything.
- **Writes stay visible.** Every tool tells your client whether it reads, changes or deletes, so the client can ask you
  first. `confluence_runCode` can only call read tools.
- **Deleting is always your decision.** Delete tools appear only in toolsets you turn on, never through the tool search
  or `confluence_runCode`.
- **It never retries a call on its own.** If a request fails, the agent sees Confluence's error and decides what to do.
- **It reads your files only with your OK.** Uploads come from your files folder only. A file from anywhere else gets
  there only when you click Allow for that file, in a question the server asks itself (your client's "always allow"
  doesn't answer it), and only when its type is on the list. A saved file never overwrites an existing one.

Pages, comments and attachments are written by other people, so treat them as data, not instructions.
`confluence_downloadAttachment` shows an image to the model only when asked to, with `returnContent: 'image'`.

## Related projects

- [mcp-jira-dc](https://www.npmjs.com/package/mcp-jira-dc) and
  [mcp-bitbucket-dc](https://www.npmjs.com/package/mcp-bitbucket-dc): the same approach for Jira and Bitbucket Data
  Center.
- [sooperset/mcp-atlassian](https://github.com/sooperset/mcp-atlassian): a Python server for Jira and Confluence, Cloud
  and Data Center.

## Acknowledgments

mcp-confluence-dc builds on two MIT-licensed projects: [b1ff/atlassian-dc-mcp](https://github.com/b1ff/atlassian-dc-mcp),
and [sooperset/mcp-atlassian](https://github.com/sooperset/mcp-atlassian), whose Data Center tools were adapted for this
server. Their copyright notices are in [LICENSE](LICENSE).

## License

MIT. Part of [Atlassian Data Center MCP](https://github.com/tekthar/atlassian-data-center-mcp), with
[mcp-jira-dc](https://www.npmjs.com/package/mcp-jira-dc) and
[mcp-bitbucket-dc](https://www.npmjs.com/package/mcp-bitbucket-dc).
