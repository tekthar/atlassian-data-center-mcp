# Security Policy

## Supported versions

The servers (`mcp-jira-dc`, `mcp-confluence-dc` and `mcp-bitbucket-dc`) are released together, with one version, and
are pre-1.0. Until 1.0, security fixes go into the next release only. There is no long-term support branch.

| Version | Supported |
|---|---|
| latest published `0.x` | ✅ |
| any older `0.x` | ❌ please upgrade |

## Reporting a vulnerability

**Please don't open a public issue for a security problem.** That tells attackers about it before users can upgrade.

Report it privately through
[GitHub private vulnerability reporting](https://github.com/tekthar/atlassian-data-center-mcp/security/advisories/new).
It keeps the report private, and lets us work on the fix with you and publish an advisory. If you can't use GitHub,
contact the maintainers through the [Tekthar organization page](https://github.com/tekthar) and we'll arrange a
private channel.

Please include:

- what the problem is and what an attacker could do with it;
- the server and its version: `npx -y mcp-jira-dc` runs the latest one unless your MCP client's config pins a
  version such as `mcp-jira-dc@0.47.1`. Add your Jira, Confluence or Bitbucket version if it matters;
- the settings involved (`TOOLSETS`, `READ_ONLY_MODE`, attachment folders and so on), with tokens and hostnames removed;
- the smallest steps or tool calls that show it;
- whether you have told anyone else.

## What to expect

- **Acknowledgement** within 72 hours.
- **Assessment** within 7 days: severity, affected versions and how we plan to fix it.
- **A fix**, depending on severity:
  - critical (a sandbox escape, a token sent where it shouldn't go, files written outside the allowed folders):
    within 14 days;
  - high (a tool doing more than it declares, a setting that can be bypassed): within 30 days;
  - medium and low: in the next regular release.
- **Credit**, if you'd like it, in the release notes and the advisory.

## What counts as a vulnerability

The servers act with the user's own token, so the question is whether a server does more than the user and their
settings allow. In scope:

- **Escaping the code sandbox**: code run by `jira_runCode` or `confluence_runCode` reaching the network, files,
  processes or environment of the machine; calling a tool that changes data; or stopping the server instead of only
  its own run.
- **Tools that do more than they declare**: a tool marked read-only that changes data; the tool search or the code
  sandbox offering a destructive tool; or a way around `READ_ONLY_MODE`, `ENABLED_TOOLS`, `TOOLSETS`, the opt-in
  settings such as `JIRA_VERSION_DELETE_ENABLED` and `JIRA_SCRIPTRUNNER_CONSOLE_ENABLED`, or Bitbucket's merge and
  decline allowlists.
- **Files**: reading or writing outside the files folder and the configured attachment folders (for example through
  `..` or a symbolic link), or a saved attachment overwriting an existing file; `jira_requestFile` or
  `confluence_requestFile` reading a file without the person's Allow for that file (or their Allow until restart or
  Always allow, or `<PRODUCT>_FILES_ASK=never`), reading a type that isn't on the
  allowed list, or reading a file other than the one the question named; and the question's page answering a request
  from another site.
- **Administrator sessions**: an elevated Jira tool opening an admin page other than the ones the server names (for
  example users and groups, apps, the script console or system settings); the password typed on the approval page
  reaching the agent, logs or disk; a session for an account other than the token's; the approval page answering a
  request from another site; or a delete tool removing an item that something still uses after the tool said it would
  refuse.
- **Credentials**: a token written to logs, error messages or tool results; sent to a host other than the configured
  one; or stored where other users of the machine can read it.
- **Dependencies**: a vulnerability in a dependency that can be exploited through these servers.

Out of scope:

- Anything the token's owner is already allowed to do in Jira, Confluence or Bitbucket. Hiding tools trims what the
  agent sees; the products' own permissions are the access control.
- What's inside a file a person allowed, or put in the files folder themselves: the server checks a file's type and
  size, not its contents.
- Bugs in Jira, Confluence, Bitbucket or their apps. Please report those to Atlassian or the app's vendor.
- Bugs in MCP clients or in the MCP SDK. Please report those to their projects.
- Prompt injection in itself: issues, pages, comments and files are written by other people, and any agent that reads
  them can be misled. It is in scope when one of these servers makes it worse, for example by running a write without
  the client being told it is a write.
- Attacks that need code execution on the user's machine already.

## Coordinated disclosure

We follow a 90-day disclosure window. Once a fix is released, the advisory is published. If you need longer to
coordinate a fix downstream, say so in your report.
