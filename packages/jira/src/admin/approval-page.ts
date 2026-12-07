import { escapeHtml, openLocalPage, pageShell, type LocalPage } from '@atlassian-dc-mcp/common';

/*
 * The one-time page where a person approves an administrator session with their Jira password. It is served on
 * 127.0.0.1 only, at a random path, and answers only requests whose Host and Origin are that address, so another
 * site can't post to it. The password goes from the page to this process and straight to `onPassword`; it is never
 * logged, stored or returned to the agent. The account can't be changed on the page: it is always the token's own.
 */

export interface ApprovalDetails {
  jiraUrl: string;
  account: string;
  purpose: string;
  minutes: number;
}

export interface ApprovalResult {
  ok: boolean;
  /** Shown to the person; may ask them to try again when `retry` is true. */
  message: string;
  retry?: boolean;
}

export type ApprovalPage = LocalPage;

const TITLE = 'Approve Jira administrator access';

function askPage(details: ApprovalDetails, code: string, path: string, error = ''): string {
  return `<h1>${TITLE}</h1>
<p>An agent asks for Jira's administrator access for up to ${details.minutes} minutes. Check that the code matches the one in the chat.</p>
<dl><dt>Code</dt><dd class="code">${code}</dd><dt>Jira</dt><dd>${escapeHtml(details.jiraUrl)}</dd><dt>Account</dt><dd>${escapeHtml(details.account)}</dd>
<dt>Purpose</dt><dd>${escapeHtml(details.purpose)}</dd></dl>
${error ? `<p class="error">${escapeHtml(error)}</p>` : ''}
<form method="post" action="${path}" autocomplete="off" style="display:block">
<label for="password">Your Jira password for ${escapeHtml(details.account)}</label>
<input id="password" name="password" type="password" required autofocus>
<button type="submit">Approve for ${details.minutes} minutes</button></form>
<p class="note">The password goes from this page to the MCP server on this computer, which uses it once to sign a Jira session in and pass Jira's "Administrator Access" check. It isn't shown to the agent, stored or logged. Close this page to refuse.</p>`;
}

/** Serves the approval page until `close` is called. `onPassword` runs once per submit, never in parallel. */
export async function openApprovalPage(details: ApprovalDetails, onPassword: (password: string) => Promise<ApprovalResult>): Promise<ApprovalPage> {
  const page = { path: '', code: '' };
  const local = await openLocalPage({
    kind: 'approve',
    title: TITLE,
    render: ({ path, code }) => askPage(details, code, path),
    onForm: async (form) => {
      let password = form.get('password') ?? '';
      const result = await onPassword(password);
      password = '';
      if (!result.ok && result.retry) return { html: pageShell(TITLE, askPage(details, page.code, page.path, result.message)) };
      return { done: true, html: pageShell(TITLE, `<h1>${result.ok ? 'Approved' : 'Not approved'}</h1><p>${escapeHtml(result.message)}</p><p>You can close this page.</p>`) };
    },
  });
  Object.assign(page, { path: new URL(local.url).pathname, code: local.code });
  return local;
}
